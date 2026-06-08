package com.expense.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "settlements")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Settlement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @ToString.Exclude @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    @ToString.Exclude @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    @ToString.Exclude @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User reviewedBy;

    /** EMPLOYEE_RETURN: employee returns excess advance to company.
     *  COMPANY_REIMBURSEMENT: company pays employee who spent beyond advance. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type type;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    /** Company currency at time of settlement (ISO 4217). */
    @Column(length = 10)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMode paymentMode;

    private String transactionReference;

    @Column(nullable = false)
    private LocalDate settlementDate;

    @Column(length = 1000)
    private String notes;

    private String attachmentUrl;
    private String attachmentKey;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.PENDING;

    /** Admin note when approving or rejecting. */
    private String reviewNote;

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime reviewedAt;

    public enum Type {
        EMPLOYEE_RETURN,       // employee has excess advance → returns it to company
        COMPANY_REIMBURSEMENT  // company owes employee → company pays employee back
    }

    public enum PaymentMode {
        CASH, BANK_TRANSFER, CHEQUE, UPI, SALARY_DEDUCTION
    }

    public enum Status {
        PENDING, APPROVED, REJECTED
    }
}
