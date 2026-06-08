package com.expense.service;

import com.expense.dto.AdvancePaymentRequest;
import com.expense.model.CompanySettings;
import com.expense.repository.CompanySettingsRepository;
import org.springframework.beans.factory.annotation.Value;
import com.expense.model.AdvancePayment;
import com.expense.model.User;
import com.expense.repository.AdvancePaymentRepository;
import com.expense.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdvancePaymentService {

    private final AdvancePaymentRepository  advancePaymentRepository;
    private final UserRepository            userRepository;
    private final SimpMessagingTemplate     messagingTemplate;
    private final CurrencyService           currencyService;
    private final CompanySettingsRepository companySettingsRepository;

    @Value("${app.company.currency:INR}")
    private String defaultCompanyCurrency;

    private String currentCompanyCurrency() {
        return companySettingsRepository.findById(1L)
                .map(CompanySettings::getBaseCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse(defaultCompanyCurrency);
    }

    @Transactional
    public AdvancePayment addAdvance(AdvancePaymentRequest request, String adminEmail) {
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("Admin not found"));
        User employee = userRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        String compCurrency = currentCompanyCurrency();
        String empCurrency  = employee.getCurrency() != null ? employee.getCurrency() : compCurrency;

        // Use admin-supplied rate if provided, otherwise fetch live rate
        java.math.BigDecimal rate = request.getExchangeRate() != null
                ? request.getExchangeRate()
                : currencyService.getExchangeRate(compCurrency, empCurrency);

        // employeeAmount = what the employee physically receives in their currency
        java.math.BigDecimal empAmount = request.getAmount()
                .multiply(rate)
                .setScale(2, java.math.RoundingMode.HALF_UP);

        AdvancePayment payment = AdvancePayment.builder()
                .employee(employee)
                .admin(admin)
                .amount(request.getAmount())        // always in company currency
                .companyCurrency(compCurrency)
                .employeeCurrency(empCurrency)
                .employeeAmount(empAmount)
                .exchangeRate(rate)
                .note(request.getNote())
                .referenceNumber(request.getReferenceNumber())
                .paymentMode(request.getPaymentMode())
                .attachmentKey(request.getAttachmentKey())
                .attachmentUrl(request.getAttachmentUrl())
                .receivedProofKey(request.getReceivedProofKey())
                .receivedProofUrl(request.getReceivedProofUrl())
                .type(AdvancePayment.Type.CREDIT)
                .acknowledgementStatus(AdvancePayment.AcknowledgementStatus.PENDING_ACK)
                .build();

        advancePaymentRepository.save(payment);

        // Balance is NOT updated here — it will be credited only after
        // employee acknowledges receipt and admin approves the acknowledgement.

        // Notify employee to submit acknowledgement proof
        messagingTemplate.convertAndSendToUser(
                employee.getEmail(),
                "/queue/advance-update",
                Map.of("type",             "PENDING_ACK",
                       "advanceId",        payment.getId(),
                       "amount",           request.getAmount(),
                       "employeeAmount",   empAmount,
                       "employeeCurrency", empCurrency,
                       "companyCurrency",  compCurrency,
                       "exchangeRate",     rate,
                       "note",             request.getNote() != null ? request.getNote() : ""));

        return payment;
    }

    public List<AdvancePayment> getEmployeeAdvances(String employeeEmail) {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return advancePaymentRepository.findByEmployeeOrderByCreatedAtDesc(employee);
    }

    public List<User> getAllEmployees() {
        return userRepository.findByRole(User.Role.EMPLOYEE);
    }
}
