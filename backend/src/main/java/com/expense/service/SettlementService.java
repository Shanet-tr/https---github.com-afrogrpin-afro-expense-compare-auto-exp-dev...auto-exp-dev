package com.expense.service;

import com.expense.dto.EmployeeBalanceSummary;
import com.expense.dto.SettlementRequest;
import com.expense.dto.SettlementResponse;
import com.expense.model.AdvancePayment;
import com.expense.model.CompanySettings;
import com.expense.model.Settlement;
import com.expense.model.User;
import com.expense.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SettlementService {

    private final SettlementRepository         settlementRepository;
    private final UserRepository               userRepository;
    private final AdvancePaymentRepository     advancePaymentRepository;
    private final ExpenseRepository            expenseRepository;
    private final CompanySettingsRepository    companySettingsRepository;
    private final SimpMessagingTemplate        messagingTemplate;
    private final OcrService                   ocrService;

    @Value("${app.company.currency:INR}")
    private String defaultCurrency;

    // ── Balance summary ──────────────────────────────────────────────────────

    public EmployeeBalanceSummary getBalanceSummary(Long employeeId) {
        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        BigDecimal advanceGiven     = nullSafe(advancePaymentRepository.sumCreditByEmployee(employee));
        BigDecimal approvedExpenses = nullSafe(expenseRepository.sumApprovedAmountByEmployee(employee));
        BigDecimal returnedAmount   = settlementRepository.sumApprovedByEmployeeAndType(employee, Settlement.Type.EMPLOYEE_RETURN);
        BigDecimal reimbursedAmount = settlementRepository.sumApprovedByEmployeeAndType(employee, Settlement.Type.COMPANY_REIMBURSEMENT);

        // balance = advanceGiven - approvedExpenses - returnedAmount + reimbursedAmount
        BigDecimal balance = advanceGiven
                .subtract(approvedExpenses)
                .subtract(returnedAmount)
                .add(reimbursedAmount)
                .setScale(2, RoundingMode.HALF_UP);

        // Sum of pending (not yet approved) settlements for this employee
        BigDecimal pendingSettlement = settlementRepository
                .findByEmployeeOrderByCreatedAtDesc(employee).stream()
                .filter(s -> s.getStatus() == Settlement.Status.PENDING)
                .map(Settlement::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return EmployeeBalanceSummary.builder()
                .employeeId(employee.getId())
                .employeeName(employee.getName())
                .employeeEmail(employee.getEmail())
                .department(employee.getDepartment())
                .currency(currentCurrency())
                .advanceGiven(advanceGiven)
                .approvedExpenses(approvedExpenses)
                .returnedAmount(returnedAmount)
                .reimbursedAmount(reimbursedAmount)
                .balance(balance)
                .pendingSettlementAmount(pendingSettlement)
                .build();
    }

    public List<EmployeeBalanceSummary> getAllBalanceSummaries() {
        return userRepository.findByRole(User.Role.EMPLOYEE).stream()
                .map(e -> getBalanceSummary(e.getId()))
                .collect(Collectors.toList());
    }

    // ── Create settlement ────────────────────────────────────────────────────

    @Transactional
    public SettlementResponse createSettlement(SettlementRequest req, String adminEmail) {
        User admin    = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("Admin not found"));
        User employee = userRepository.findById(req.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        EmployeeBalanceSummary summary = getBalanceSummary(req.getEmployeeId());
        BigDecimal balance = summary.getBalance();

        // Validate type matches balance direction
        if (balance.compareTo(BigDecimal.ZERO) > 0 && req.getType() != Settlement.Type.EMPLOYEE_RETURN) {
            throw new RuntimeException("Balance is positive — settlement type must be EMPLOYEE_RETURN");
        }
        if (balance.compareTo(BigDecimal.ZERO) < 0 && req.getType() != Settlement.Type.COMPANY_REIMBURSEMENT) {
            throw new RuntimeException("Balance is negative — settlement type must be COMPANY_REIMBURSEMENT");
        }
        if (balance.compareTo(BigDecimal.ZERO) == 0) {
            throw new RuntimeException("Employee balance is already fully settled");
        }

        // Amount must not exceed the outstanding balance
        BigDecimal absBalance = balance.abs();
        if (req.getAmount().compareTo(absBalance) > 0) {
            throw new RuntimeException(
                    String.format("Settlement amount %.2f exceeds outstanding balance %.2f",
                            req.getAmount(), absBalance));
        }

        Settlement settlement = Settlement.builder()
                .employee(employee)
                .createdBy(admin)
                .type(req.getType())
                .amount(req.getAmount())
                .currency(currentCurrency())
                .paymentMode(req.getPaymentMode())
                .transactionReference(req.getTransactionReference())
                .settlementDate(req.getSettlementDate())
                .notes(req.getNotes())
                .attachmentUrl(req.getAttachmentUrl())
                .attachmentKey(req.getAttachmentKey())
                .status(Settlement.Status.PENDING)
                .build();

        Settlement saved = settlementRepository.save(settlement);
        log.info("Settlement #{} created by {} for employee {} (type={}, amount={})",
                saved.getId(), admin.getEmail(), employee.getEmail(), req.getType(), req.getAmount());

        // Notify employee
        messagingTemplate.convertAndSendToUser(employee.getEmail(), "/queue/settlement",
                Map.of("event", "CREATED", "type", req.getType().name(),
                        "amount", req.getAmount(), "status", "PENDING"));

        return toResponse(saved);
    }

    // ── Approve settlement ───────────────────────────────────────────────────

    @Transactional
    public SettlementResponse approveSettlement(Long id, String reviewNote, String adminEmail) {
        Settlement settlement = settlementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Settlement not found"));
        if (settlement.getStatus() != Settlement.Status.PENDING) {
            throw new RuntimeException("Only PENDING settlements can be approved");
        }

        User admin    = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("Admin not found"));
        User employee = settlement.getEmployee();

        settlement.setStatus(Settlement.Status.APPROVED);
        settlement.setReviewedBy(admin);
        settlement.setReviewedAt(LocalDateTime.now());
        settlement.setReviewNote(reviewNote);
        settlementRepository.save(settlement);

        // Update employee balance and create audit advance-payment record
        BigDecimal amount = settlement.getAmount();
        if (settlement.getType() == Settlement.Type.EMPLOYEE_RETURN) {
            // Employee returned cash → reduce their advance balance
            BigDecimal newBal = nullSafe(employee.getAdvanceBalance()).subtract(amount);
            employee.setAdvanceBalance(newBal);
            advancePaymentRepository.save(AdvancePayment.builder()
                    .employee(employee).admin(admin).amount(amount)
                    .note("Settlement #" + id + " — Employee return approved")
                    .type(AdvancePayment.Type.SETTLEMENT).build());
        } else {
            // Company reimburses employee → credit their balance
            BigDecimal newBal = nullSafe(employee.getAdvanceBalance()).add(amount);
            employee.setAdvanceBalance(newBal);
            advancePaymentRepository.save(AdvancePayment.builder()
                    .employee(employee).admin(admin).amount(amount)
                    .note("Settlement #" + id + " — Company reimbursement approved")
                    .type(AdvancePayment.Type.CREDIT).build());
        }
        userRepository.save(employee);

        log.info("Settlement #{} APPROVED by {}", id, admin.getEmail());
        messagingTemplate.convertAndSendToUser(employee.getEmail(), "/queue/settlement",
                Map.of("event", "APPROVED", "settlementId", id,
                        "type", settlement.getType().name(), "amount", amount));

        return toResponse(settlement);
    }

    // ── Reject settlement ────────────────────────────────────────────────────

    @Transactional
    public SettlementResponse rejectSettlement(Long id, String reviewNote, String adminEmail) {
        Settlement settlement = settlementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Settlement not found"));
        if (settlement.getStatus() != Settlement.Status.PENDING) {
            throw new RuntimeException("Only PENDING settlements can be rejected");
        }

        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        settlement.setStatus(Settlement.Status.REJECTED);
        settlement.setReviewedBy(admin);
        settlement.setReviewedAt(LocalDateTime.now());
        settlement.setReviewNote(reviewNote);
        settlementRepository.save(settlement);

        log.info("Settlement #{} REJECTED by {}", id, admin.getEmail());
        messagingTemplate.convertAndSendToUser(settlement.getEmployee().getEmail(), "/queue/settlement",
                Map.of("event", "REJECTED", "settlementId", id, "reviewNote", reviewNote != null ? reviewNote : ""));

        return toResponse(settlement);
    }

    // ── Queries ──────────────────────────────────────────────────────────────

    public List<SettlementResponse> getAllSettlements() {
        return settlementRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<SettlementResponse> getSettlementsByEmployee(Long employeeId) {
        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        return settlementRepository.findByEmployeeOrderByCreatedAtDesc(employee)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public SettlementResponse getSettlement(Long id) {
        return toResponse(settlementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Settlement not found")));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /** Build response with a presigned attachmentUrl so private S3 objects are viewable. */
    private SettlementResponse toResponse(Settlement s) {
        SettlementResponse r = SettlementResponse.from(s);
        String key = s.getAttachmentKey() != null ? s.getAttachmentKey() : s.getAttachmentUrl();
        r.setAttachmentUrl(ocrService.presignUrl(key));
        r.setAttachmentDownloadUrl(ocrService.presignDownloadUrl(key, "settlement-proof-" + s.getId()));
        return r;
    }

    private String currentCurrency() {
        return companySettingsRepository.findById(1L)
                .map(CompanySettings::getBaseCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse(defaultCurrency);
    }

    private static BigDecimal nullSafe(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }
}
