package com.expense.controller;

import com.expense.model.AdvancePayment;
import com.expense.model.AdvanceRequest;
import com.expense.model.CompanySettings;
import com.expense.model.Expense;
import com.expense.model.User;
import com.expense.repository.AdvancePaymentRepository;
import com.expense.repository.AdvanceRequestRepository;
import com.expense.repository.CompanySettingsRepository;
import com.expense.repository.ExpenseRepository;
import com.expense.repository.UserRepository;
import com.expense.service.AdvancePaymentService;
import com.expense.service.CurrencyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/advances")
@RequiredArgsConstructor
public class AdvanceController {

    private final AdvancePaymentService      advancePaymentService;
    private final AdvancePaymentRepository   advancePaymentRepository;
    private final AdvanceRequestRepository   advanceRequestRepository;
    private final ExpenseRepository          expenseRepository;
    private final UserRepository             userRepository;
    private final SimpMessagingTemplate      messagingTemplate;
    private final CurrencyService            currencyService;
    private final CompanySettingsRepository  companySettingsRepository;

    @org.springframework.beans.factory.annotation.Value("${app.company.currency:INR}")
    private String defaultCompanyCurrency;

    private String currentCompanyCurrency() {
        return companySettingsRepository.findById(1L)
                .map(CompanySettings::getBaseCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse(defaultCompanyCurrency);
    }

    /** Employee: full account statement (advance payments + approved expenses). */
    @GetMapping("/my")
    public ResponseEntity<List<Map<String, Object>>> getMyAdvances(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {

        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDate fromDate = from != null ? LocalDate.parse(from) : null;
        LocalDate toDate   = to   != null ? LocalDate.parse(to)   : null;

        List<Map<String, Object>> entries = new ArrayList<>();

        for (AdvancePayment ap : advancePaymentRepository.findByEmployeeOrderByCreatedAtDesc(employee)) {
            if (ap.getCreatedAt() == null) continue;
            LocalDate d = ap.getCreatedAt().toLocalDate();
            if (fromDate != null && d.isBefore(fromDate)) continue;
            if (toDate   != null && d.isAfter(toDate))    continue;
            Map<String, Object> m = new HashMap<>();
            m.put("id",              "ap-" + ap.getId());
            m.put("type",            ap.getType().name());
            m.put("amount",          ap.getAmount());
            m.put("companyCurrency", ap.getCompanyCurrency());
            m.put("employeeCurrency",ap.getEmployeeCurrency());
            m.put("employeeAmount",  ap.getEmployeeAmount());
            m.put("exchangeRate",    ap.getExchangeRate());
            m.put("paymentMode",     ap.getPaymentMode() != null ? ap.getPaymentMode().name() : null);
            m.put("referenceNumber", ap.getReferenceNumber());
            m.put("attachmentUrl",   ap.getAttachmentUrl());
            m.put("receivedProofUrl",ap.getReceivedProofUrl());
            m.put("note",                  ap.getNote());
            m.put("createdAt",             ap.getCreatedAt().toString());
            m.put("acknowledgementStatus", ap.getAcknowledgementStatus() != null ? ap.getAcknowledgementStatus().name() : null);
            m.put("source",          ap.getType() == com.expense.model.AdvancePayment.Type.SETTLEMENT ? "SETTLEMENT" : "ADVANCE");
            entries.add(m);
        }

        for (Expense exp : expenseRepository.findByEmployeeOrderByCreatedAtDesc(employee)) {
            if (exp.getCreatedAt() == null) continue;
            LocalDate d = exp.getCreatedAt().toLocalDate();
            if (fromDate != null && d.isBefore(fromDate)) continue;
            if (toDate   != null && d.isAfter(toDate))    continue;
            Map<String, Object> m = new HashMap<>();
            m.put("id",        "exp-" + exp.getId());
            m.put("type",      "EXPENSE");
            m.put("status",    exp.getStatus().name());
            m.put("amount",    exp.getAmount());
            m.put("category",  exp.getCategory());
            m.put("note",      exp.getTitle());
            m.put("adminComment", exp.getAdminComment());
            m.put("expenseDate",  exp.getExpenseDate() != null ? exp.getExpenseDate().toString() : null);
            m.put("createdAt", exp.getCreatedAt().toString());
            m.put("source",    "EXPENSE");
            entries.add(m);
        }

        entries.sort((a, b) -> {
            String da = (String) a.get("createdAt"), db = (String) b.get("createdAt");
            if (da == null && db == null) return 0;
            if (da == null) return 1;
            if (db == null) return -1;
            return db.compareTo(da);
        });

        return ResponseEntity.ok(entries);
    }

    /** Employee: see status of their own advance requests. */
    @GetMapping("/my/requests")
    public ResponseEntity<List<Map<String, Object>>> getMyRequests(
            @AuthenticationPrincipal UserDetails userDetails) {

        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Map<String, Object>> result = new ArrayList<>();
        for (AdvanceRequest req : advanceRequestRepository.findByEmployeeOrderByCreatedAtDesc(employee)) {
            Map<String, Object> m = new HashMap<>();
            m.put("id",               req.getId());
            m.put("amount",           req.getAmount());
            m.put("requestedCurrency",req.getRequestedCurrency());
            m.put("companyCurrency",  req.getCompanyCurrency());
            m.put("exchangeRate",     req.getExchangeRate());
            m.put("convertedAmount",  req.getConvertedAmount());
            m.put("reason",           req.getReason());
            m.put("status",           req.getStatus().name());
            m.put("comment",          req.getComment());
            m.put("createdAt",        req.getCreatedAt() != null ? req.getCreatedAt().toString() : null);
            result.add(m);
        }
        return ResponseEntity.ok(result);
    }

    /** Employee: list advances awaiting acknowledgement (PENDING_ACK or REJECTED). */
    @GetMapping("/pending-ack")
    public ResponseEntity<List<Map<String, Object>>> getPendingAck(
            @AuthenticationPrincipal UserDetails userDetails) {

        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Map<String, Object>> result = new ArrayList<>();
        for (AdvancePayment ap : advancePaymentRepository.findPendingAckByEmployee(employee)) {
            Map<String, Object> m = new HashMap<>();
            m.put("id",                    ap.getId());
            m.put("amount",                ap.getAmount());
            m.put("companyCurrency",       ap.getCompanyCurrency());
            m.put("employeeCurrency",      ap.getEmployeeCurrency());
            m.put("employeeAmount",        ap.getEmployeeAmount());
            m.put("exchangeRate",          ap.getExchangeRate());
            m.put("paymentMode",           ap.getPaymentMode() != null ? ap.getPaymentMode().name() : null);
            m.put("referenceNumber",       ap.getReferenceNumber());
            m.put("attachmentUrl",         ap.getAttachmentUrl());
            m.put("note",                  ap.getNote());
            m.put("acknowledgementStatus", ap.getAcknowledgementStatus().name());
            m.put("ackRejectionReason",    ap.getAckRejectionReason());
            m.put("createdAt",             ap.getCreatedAt() != null ? ap.getCreatedAt().toString() : null);
            result.add(m);
        }
        return ResponseEntity.ok(result);
    }

    /** Employee: submit acknowledgement proof for a received advance. */
    @PostMapping("/{id}/acknowledge")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> submitAcknowledgement(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {

        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        AdvancePayment ap = advancePaymentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Advance not found"));

        if (!ap.getEmployee().getId().equals(employee.getId()))
            return ResponseEntity.status(403).body(Map.of("message", "Access denied"));

        if (ap.getAcknowledgementStatus() != AdvancePayment.AcknowledgementStatus.PENDING_ACK
                && ap.getAcknowledgementStatus() != AdvancePayment.AcknowledgementStatus.REJECTED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Acknowledgement already submitted or approved"));
        }

        ap.setAckProofUrl(body.get("ackProofUrl"));
        ap.setAckProofKey(body.get("ackProofKey"));
        ap.setAckNote(body.get("ackNote"));
        ap.setAcknowledgementStatus(AdvancePayment.AcknowledgementStatus.SUBMITTED);
        ap.setAckSubmittedAt(java.time.LocalDateTime.now());
        advancePaymentRepository.save(ap);

        // Notify all admins
        messagingTemplate.convertAndSend("/topic/advance-ack/new",
                Map.of("type",           "ACK_SUBMITTED",
                       "advanceId",      ap.getId(),
                       "employeeName",   employee.getName(),
                       "amount",         ap.getAmount(),
                       "currency",       ap.getCompanyCurrency() != null ? ap.getCompanyCurrency() : "",
                       "note",           ap.getAckNote() != null ? ap.getAckNote() : ""));

        return ResponseEntity.ok(Map.of("message", "Acknowledgement submitted successfully"));
    }

    /** Employee: submit an advance request. Notifies admin in real time. */
    @PostMapping("/request")
    public ResponseEntity<?> requestAdvance(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserDetails userDetails) {

        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String reason     = body.get("reason").toString();
        // Employee's currency — use their profile preference, fallback to company currency
        String reqCurrency  = employee.getCurrency() != null ? employee.getCurrency() : currentCompanyCurrency();
        String compCurrency = currentCompanyCurrency();

        BigDecimal rate      = currencyService.getExchangeRate(reqCurrency, compCurrency);
        BigDecimal converted = amount.multiply(rate).setScale(2, java.math.RoundingMode.HALF_UP);

        AdvanceRequest req = AdvanceRequest.builder()
                .employee(employee)
                .amount(amount)
                .requestedCurrency(reqCurrency)
                .companyCurrency(compCurrency)
                .exchangeRate(rate)
                .convertedAmount(converted)
                .reason(reason)
                .build();
        advanceRequestRepository.save(req);

        // Real-time notification to all admins
        messagingTemplate.convertAndSend("/topic/advance-request/new",
                Map.of("employeeName",     employee.getName(),
                       "amount",           amount,
                       "currency",         reqCurrency,
                       "convertedAmount",  converted,
                       "companyCurrency",  compCurrency,
                       "reason",           reason));

        return ResponseEntity.ok(Map.of("message", "Advance request submitted successfully"));
    }
}
