package com.expense.dto;

import com.expense.model.Expense;
import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class ExpenseResponse {
    private Long id;
    private Long employeeId;
    private String employeeName;
    private String title;
    private String description;

    // ── Amounts ────────────────────────────────────────────────
    /** Converted amount in companyCurrency (used for all finance logic). */
    private BigDecimal amount;

    /** Amount as entered by the employee in their chosen currency. */
    private BigDecimal originalAmount;

    /** Currency the employee chose (e.g. "USD"). */
    private String originalCurrency;

    /** Snapshot exchange rate at submission: 1 originalCurrency = exchangeRate companyCurrency. */
    private BigDecimal exchangeRate;

    /** amount expressed in companyCurrency (same as {@code amount}; explicit for clarity). */
    private BigDecimal convertedAmount;

    /** Company reporting currency (e.g. "INR"). */
    private String companyCurrency;
    // ──────────────────────────────────────────────────────────

    private String category;
    private LocalDate expenseDate;
    private Expense.Status status;
    private String invoiceUrl;
    private String invoiceDownloadUrl;
    private String attachmentDownloadUrl;
    private String vendorName;
    private String invoiceNumber;
    private LocalDate invoiceDate;
    private BigDecimal taxAmount;
    private String adminComment;
    private String holdComment;
    private String employeeResponse;
    private String responseAttachmentUrl;
    private String responseAttachmentDownloadUrl;
    private String eventName;
    private String attachmentUrl;
    private LocalDateTime createdAt;
    private LocalDateTime reviewedAt;

    /** Date/time when the FX conversion snapshot was taken (= submission time). */
    private LocalDateTime conversionDate;

    public static ExpenseResponse from(Expense e) {
        return ExpenseResponse.builder()
                .id(e.getId())
                .employeeId(e.getEmployee().getId())
                .employeeName(e.getEmployee().getName())
                .title(e.getTitle())
                .description(e.getDescription())
                .amount(e.getAmount())
                .originalAmount(e.getOriginalAmount())
                .originalCurrency(e.getOriginalCurrency())
                .exchangeRate(e.getExchangeRate())
                .convertedAmount(e.getConvertedAmount())
                .companyCurrency(e.getCompanyCurrency())
                .category(e.getCategory())
                .expenseDate(e.getExpenseDate())
                .status(e.getStatus())
                .invoiceUrl(e.getInvoiceUrl())
                .vendorName(e.getVendorName())
                .invoiceNumber(e.getInvoiceNumber())
                .invoiceDate(e.getInvoiceDate())
                .taxAmount(e.getTaxAmount())
                .adminComment(e.getAdminComment())
                .holdComment(e.getHoldComment())
                .employeeResponse(e.getEmployeeResponse())
                .eventName(e.getEventName())
                .attachmentUrl(e.getAttachmentUrl())
                .createdAt(e.getCreatedAt())
                .reviewedAt(e.getReviewedAt())
                .conversionDate(e.getOriginalCurrency() != null ? e.getCreatedAt() : null)
                .build();
    }

    /**
     * Build a response with recalculated currency fields.
     * Used when the company base currency has changed since submission.
     */
    public static ExpenseResponse fromWithCurrency(Expense e,
                                                    String currentCompanyCurrency,
                                                    BigDecimal currentRate,
                                                    BigDecimal currentConverted) {
        ExpenseResponse r = from(e);
        r.setCompanyCurrency(currentCompanyCurrency);
        r.setExchangeRate(currentRate);
        r.setConvertedAmount(currentConverted);
        r.setAmount(currentConverted);
        return r;
    }
}
