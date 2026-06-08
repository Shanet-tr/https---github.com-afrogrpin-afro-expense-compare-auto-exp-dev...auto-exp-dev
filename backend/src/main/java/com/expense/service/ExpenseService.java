package com.expense.service;

import com.expense.dto.*;
import com.expense.model.AdvancePayment;
import com.expense.model.Expense;
import com.expense.model.User;
import com.expense.model.CompanySettings;
import com.expense.repository.AdvancePaymentRepository;
import com.expense.repository.CompanySettingsRepository;
import com.expense.repository.ExpenseRepository;
import com.expense.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository         expenseRepository;
    private final UserRepository            userRepository;
    private final AdvancePaymentRepository  advancePaymentRepository;
    private final OcrService               ocrService;
    private final SimpMessagingTemplate    messagingTemplate;
    private final CurrencyService          currencyService;
    private final CompanySettingsRepository companySettingsRepository;

    @Value("${app.company.currency:INR}")
    private String defaultCompanyCurrency;

    private static final long SETTINGS_ID = 1L;

    // ── Create ────────────────────────────────────────────────────────────

    @Transactional
    public ExpenseResponse createExpense(ExpenseRequest request, String employeeEmail) {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        CurrencySnapshot snap = resolveAndConvert(request.getAmount(), request.getOriginalCurrency());

        Expense expense = Expense.builder()
                .employee(employee)
                .title(request.getTitle())
                .description(request.getDescription())
                .amount(snap.convertedAmount)
                .originalAmount(snap.originalAmount)
                .originalCurrency(snap.originalCurrency)
                .exchangeRate(snap.exchangeRate)
                .convertedAmount(snap.convertedAmount)
                .companyCurrency(snap.companyCurrency)
                .category(request.getCategory())
                .expenseDate(request.getExpenseDate())
                .eventName(request.getEventName())
                .attachmentUrl(request.getAttachmentUrl())
                .attachmentKey(request.getAttachmentKey())
                .build();

        Expense saved = expenseRepository.save(expense);
        ExpenseResponse response = ExpenseResponse.from(saved);
        messagingTemplate.convertAndSend("/topic/expenses/new", response);
        return response;
    }

    @Transactional
    public ExpenseResponse uploadInvoiceAndCreate(MultipartFile file, ExpenseRequest request,
                                                   String employeeEmail) throws IOException {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Map<String, Object> ocrData = ocrService.extractInvoiceData(file);
        String key        = "invoices/" + employee.getId() + "/" + UUID.randomUUID() + "_" + file.getOriginalFilename();
        String invoiceUrl = ocrService.uploadToS3(file, key);

        BigDecimal rawAmount = request.getAmount() != null
                ? request.getAmount()
                : (BigDecimal) ocrData.get("totalAmount");

        CurrencySnapshot snap = resolveAndConvert(rawAmount, request.getOriginalCurrency());

        Expense expense = Expense.builder()
                .employee(employee)
                .title(request.getTitle() != null ? request.getTitle()
                        : (String) ocrData.getOrDefault("vendorName", "Invoice"))
                .description(request.getDescription())
                .amount(snap.convertedAmount)
                .originalAmount(snap.originalAmount)
                .originalCurrency(snap.originalCurrency)
                .exchangeRate(snap.exchangeRate)
                .convertedAmount(snap.convertedAmount)
                .companyCurrency(snap.companyCurrency)
                .category(request.getCategory() != null && !request.getCategory().isBlank() ? request.getCategory() : "OTHER")
                .expenseDate(request.getExpenseDate() != null ? request.getExpenseDate()
                        : ocrData.get("invoiceDate") != null ? (LocalDate) ocrData.get("invoiceDate") : LocalDate.now())
                .invoiceUrl(invoiceUrl)
                .invoiceKey(key)
                .vendorName((String) ocrData.get("vendorName"))
                .invoiceNumber((String) ocrData.get("invoiceNumber"))
                .invoiceDate((LocalDate) ocrData.get("invoiceDate"))
                .taxAmount((BigDecimal) ocrData.get("taxAmount"))
                .attachmentUrl(request.getAttachmentUrl())
                .attachmentKey(request.getAttachmentKey())
                .eventName(request.getEventName())
                .build();

        Expense saved = expenseRepository.save(expense);
        ExpenseResponse response = ExpenseResponse.from(saved);
        messagingTemplate.convertAndSend("/topic/expenses/new", response);
        return response;
    }

    // ── Read ──────────────────────────────────────────────────────────────

    public List<ExpenseResponse> getMyExpenses(String employeeEmail, String eventName) {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        List<Expense> expenses = (eventName != null && !eventName.isEmpty())
                ? expenseRepository.findByEmployeeAndEventNameOrderByCreatedAtDesc(employee, eventName)
                : expenseRepository.findByEmployeeOrderByCreatedAtDesc(employee);
        return expenses.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<String> getMyEventNames(String employeeEmail) {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return expenseRepository.findDistinctEventNamesByEmployee(employee);
    }

    public List<String> getAllEventNames() {
        return expenseRepository.findAllDistinctEventNames();
    }

    public List<ExpenseResponse> getAllExpenses(Expense.Status status, String eventName) {
        if (status != null || (eventName != null && !eventName.isEmpty())) {
            return expenseRepository.findByStatusAndEvent(status, eventName)
                    .stream().map(this::toResponse).collect(Collectors.toList());
        }
        return expenseRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<ExpenseResponse> getAllExpenses() {
        return expenseRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<ExpenseResponse> getExpensesByStatus(Expense.Status status) {
        return expenseRepository.findByStatusOrderByCreatedAtDesc(status)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    // ── Update (employee edits pending expense) ───────────────────────────

    @Transactional
    public ExpenseResponse updateExpense(Long id, ExpenseRequest request, String employeeEmail) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (!expense.getEmployee().getEmail().equals(employeeEmail))
            throw new RuntimeException("Not authorized");
        if (expense.getStatus() != Expense.Status.PENDING)
            throw new RuntimeException("Only pending expenses can be edited");

        expense.setTitle(request.getTitle());
        expense.setDescription(request.getDescription());
        expense.setCategory(request.getCategory());
        expense.setExpenseDate(request.getExpenseDate());
        if (request.getEventName() != null) expense.setEventName(request.getEventName());

        // Recalculate currency using live rate
        CurrencySnapshot snap = resolveAndConvert(request.getAmount(), request.getOriginalCurrency());
        expense.setAmount(snap.convertedAmount);
        expense.setOriginalAmount(snap.originalAmount);
        expense.setOriginalCurrency(snap.originalCurrency);
        expense.setExchangeRate(snap.exchangeRate);
        expense.setConvertedAmount(snap.convertedAmount);
        expense.setCompanyCurrency(snap.companyCurrency);

        return toResponse(expenseRepository.save(expense));
    }

    @Transactional
    public void deleteExpense(Long id, String employeeEmail) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (!expense.getEmployee().getEmail().equals(employeeEmail))
            throw new RuntimeException("Not authorized");
        if (expense.getStatus() != Expense.Status.PENDING)
            throw new RuntimeException("Only pending expenses can be deleted");
        expenseRepository.delete(expense);
    }

    // ── Review ────────────────────────────────────────────────────────────

    @Transactional
    public ExpenseResponse reviewExpense(Long expenseId, ReviewRequest request, String adminEmail) {
        Expense expense = expenseRepository.findById(expenseId)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        expense.setStatus(request.getStatus());
        if (request.getStatus() == Expense.Status.HOLD) {
            expense.setHoldComment(request.getComment());
        } else {
            expense.setAdminComment(request.getComment());
        }
        expense.setReviewedBy(admin);
        expense.setReviewedAt(LocalDateTime.now());

        // Deduct the converted amount (company currency) from advance balance
        if (request.getStatus() == Expense.Status.APPROVED) {
            User employee    = expense.getEmployee();
            BigDecimal bal   = employee.getAdvanceBalance() != null ? employee.getAdvanceBalance() : BigDecimal.ZERO;
            BigDecimal deduction = expense.getAmount(); // always in company currency
            BigDecimal newBal = bal.subtract(deduction);

            employee.setAdvanceBalance(newBal);
            advancePaymentRepository.save(AdvancePayment.builder()
                    .employee(employee)
                    .admin(admin)
                    .amount(deduction)
                    .note("Deducted for: " + expense.getTitle())
                    .type(AdvancePayment.Type.DEBIT)
                    .build());
            messagingTemplate.convertAndSendToUser(
                    employee.getEmail(), "/queue/advance-update",
                    Map.of("type", "DEBIT", "balance", newBal,
                           "amount", deduction, "note", "Deducted for: " + expense.getTitle()));
            userRepository.save(employee);
        }

        Expense saved = expenseRepository.save(expense);
        ExpenseResponse response = toResponse(saved);
        messagingTemplate.convertAndSendToUser(expense.getEmployee().getEmail(),
                "/queue/expense-update", response);
        messagingTemplate.convertAndSend("/topic/expenses/updated", response);
        return response;
    }

    public ExpenseResponse respondToHold(Long expenseId, String employeeResponse,
                                          String responseAttachmentKey, String employeeEmail) {
        Expense expense = expenseRepository.findById(expenseId)
                .orElseThrow(() -> new RuntimeException("Expense not found"));
        if (expense.getStatus() != Expense.Status.HOLD)
            throw new RuntimeException("Expense is not on hold");
        if (!expense.getEmployee().getEmail().equals(employeeEmail))
            throw new RuntimeException("Forbidden");

        expense.setEmployeeResponse(employeeResponse);
        if (responseAttachmentKey != null && !responseAttachmentKey.isBlank())
            expense.setResponseAttachmentKey(responseAttachmentKey);
        // Move back to PENDING so admin can review again
        expense.setStatus(Expense.Status.PENDING);

        Expense saved = expenseRepository.save(expense);
        ExpenseResponse response = toResponse(saved);
        messagingTemplate.convertAndSend("/topic/expenses/updated", response);
        return response;
    }

    // ── Stats ─────────────────────────────────────────────────────────────

    public DashboardStats getAdminStats() {
        List<Object[]> categoryAmounts = expenseRepository.sumByCategory();
        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        for (Object[] row : categoryAmounts) byCategory.put(row[0].toString(), (BigDecimal) row[1]);

        BigDecimal totalApproved  = expenseRepository.sumAmountByStatus(Expense.Status.APPROVED);
        BigDecimal totalPending   = expenseRepository.sumAmountByStatus(Expense.Status.PENDING);
        BigDecimal totalAdvancePaid = advancePaymentRepository.sumAllCredits();

        return DashboardStats.builder()
                .totalExpenses(expenseRepository.count())
                .pendingExpenses(expenseRepository.countByStatus(Expense.Status.PENDING))
                .approvedExpenses(expenseRepository.countByStatus(Expense.Status.APPROVED))
                .rejectedExpenses(expenseRepository.countByStatus(Expense.Status.REJECTED))
                .totalApprovedAmount(totalApproved != null ? totalApproved : BigDecimal.ZERO)
                .totalPendingAmount(totalPending != null ? totalPending : BigDecimal.ZERO)
                .totalAdvancePaid(totalAdvancePaid != null ? totalAdvancePaid : BigDecimal.ZERO)
                .amountByCategory(byCategory)
                .build();
    }

    public DashboardStats getEmployeeStats(String employeeEmail) {
        User employee = userRepository.findByEmail(employeeEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        BigDecimal approved = expenseRepository.sumApprovedAmountByEmployee(employee);
        BigDecimal pending  = expenseRepository.sumPendingAmountByEmployee(employee);
        return DashboardStats.builder()
                .advanceBalance(employee.getAdvanceBalance())
                .approvedAmount(approved != null ? approved : BigDecimal.ZERO)
                .pendingAmount(pending  != null ? pending  : BigDecimal.ZERO)
                .build();
    }

    public List<Map<String, Object>> getExpenseTrend() {
        java.time.LocalDate since = java.time.LocalDate.now().minusDays(29);
        List<Object[]> rows = expenseRepository.sumByDateSince(since);
        return rows.stream()
                .map(r -> Map.of("date", r[0].toString(), "amount", r[1]))
                .collect(Collectors.toList());
    }

    @Transactional
    public void clearEventName(String eventName) {
        List<Expense> expenses = expenseRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(e -> eventName.equals(e.getEventName()))
                .collect(Collectors.toList());
        expenses.forEach(e -> e.setEventName(null));
        expenseRepository.saveAll(expenses);
    }

    // ── Currency helpers ──────────────────────────────────────────────────

    private record CurrencySnapshot(
            BigDecimal originalAmount,
            String     originalCurrency,
            BigDecimal exchangeRate,
            BigDecimal convertedAmount,
            String     companyCurrency) {}

    private String getCompanyCurrency() {
        return companySettingsRepository.findById(SETTINGS_ID)
                .map(CompanySettings::getBaseCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse(defaultCompanyCurrency);
    }

    /**
     * Convert an expense to a response DTO, recalculating currency fields
     * against the current company base currency so that if the admin changed
     * the company currency after submission the displayed amounts stay correct.
     * Legacy expenses (no originalCurrency stored) are returned unchanged.
     */
    private ExpenseResponse toResponse(Expense e) {
        String current = getCompanyCurrency();

        ExpenseResponse response;

        // Legacy expense: no multi-currency data — return as-is
        if (e.getOriginalCurrency() == null || e.getOriginalAmount() == null) {
            response = ExpenseResponse.from(e);
        } else if (e.getOriginalCurrency().equalsIgnoreCase(current)) {
            // Same currency — no conversion needed
            response = ExpenseResponse.fromWithCurrency(e, current, BigDecimal.ONE,
                    e.getOriginalAmount().setScale(2, RoundingMode.HALF_UP));
        } else {
            // Recalculate using the current company currency and live rate
            BigDecimal rate      = currencyService.getExchangeRate(e.getOriginalCurrency(), current);
            BigDecimal converted = e.getOriginalAmount().multiply(rate).setScale(2, RoundingMode.HALF_UP);
            response = ExpenseResponse.fromWithCurrency(e, current, rate, converted);
        }

        // Replace stored S3 keys/URLs with pre-signed URLs (60-min expiry) so private
        // bucket objects are viewable by authenticated users without making them public.
        String invoiceKey = e.getInvoiceKey() != null ? e.getInvoiceKey() : e.getInvoiceUrl();
        String attachKey  = e.getAttachmentKey() != null ? e.getAttachmentKey() : e.getAttachmentUrl();
        response.setInvoiceUrl(ocrService.presignUrl(invoiceKey));
        response.setAttachmentUrl(ocrService.presignUrl(attachKey));
        response.setInvoiceDownloadUrl(ocrService.presignDownloadUrl(invoiceKey, "invoice-" + e.getId()));
        response.setAttachmentDownloadUrl(ocrService.presignDownloadUrl(attachKey, "attachment-" + e.getId()));
        response.setResponseAttachmentUrl(ocrService.presignUrl(e.getResponseAttachmentKey()));
        response.setResponseAttachmentDownloadUrl(ocrService.presignDownloadUrl(e.getResponseAttachmentKey(), "response-doc-" + e.getId()));

        return response;
    }

    private CurrencySnapshot resolveAndConvert(BigDecimal rawAmount, String requestedCurrency) {
        String compCurrency = getCompanyCurrency();
        String origCurrency = (requestedCurrency != null && !requestedCurrency.isBlank())
                ? requestedCurrency.toUpperCase()
                : compCurrency;

        BigDecimal rate      = currencyService.getExchangeRate(origCurrency, compCurrency);
        BigDecimal converted = rawAmount.multiply(rate).setScale(2, RoundingMode.HALF_UP);

        return new CurrencySnapshot(rawAmount, origCurrency, rate, converted, compCurrency);
    }
}
