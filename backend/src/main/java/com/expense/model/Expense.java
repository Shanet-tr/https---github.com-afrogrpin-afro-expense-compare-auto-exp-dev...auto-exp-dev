package com.expense.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "expenses")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User employee;

    @Column(nullable = false)
    private String title;

    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    private String category;

    @Column(nullable = false)
    private LocalDate expenseDate;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.PENDING;

    private String invoiceUrl;
    private String invoiceKey;

    // OCR extracted fields
    private String vendorName;
    private String invoiceNumber;
    private LocalDate invoiceDate;
    private BigDecimal taxAmount;

    private String attachmentUrl;
    private String attachmentKey;

    // ── Multi-currency fields (populated on submission; never mutated after) ──
    /** Amount as entered by the employee, in their chosen currency. */
    @Column(precision = 12, scale = 2)
    private BigDecimal originalAmount;

    /** ISO 4217 currency code chosen by the employee (e.g. "USD"). */
    @Column(length = 10)
    private String originalCurrency;

    /** Exchange rate snapshot: 1 originalCurrency = exchangeRate companyCurrency. */
    @Column(precision = 18, scale = 6)
    private BigDecimal exchangeRate;

    /** originalAmount converted to companyCurrency at submission time. */
    @Column(precision = 12, scale = 2)
    private BigDecimal convertedAmount;

    /** Company's reporting currency (e.g. "INR"). */
    @Column(length = 10)
    private String companyCurrency;
    // ─────────────────────────────────────────────────────────────────────────

    private String adminComment;

    /** Admin's message when placing expense on HOLD (e.g. "Please attach receipt"). */
    private String holdComment;

    /** Employee's response text after admin puts expense on HOLD. */
    private String employeeResponse;

    /** S3 key for the extra document the employee uploads in response to a HOLD. */
    private String responseAttachmentKey;

    private String eventName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User reviewedBy;

    private LocalDateTime reviewedAt;

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt;

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum Status {
        PENDING, APPROVED, REJECTED, HOLD
    }

    public enum Category {
        TRAVEL, MEALS, ACCOMMODATION, OFFICE_SUPPLIES, UTILITIES,
        ENTERTAINMENT, MEDICAL, TRAINING, EQUIPMENT, OTHER
    }
}
