package com.expense.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "advance_payments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class AdvancePayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @JsonIgnoreProperties({"expenses", "advancePayments", "password", "hibernateLazyInitializer", "handler"})
    private User employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id")
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @JsonIgnore
    private User admin;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    private String note;

    /** Company base currency (amount field is always in this currency). */
    @Column(length = 10)
    private String companyCurrency;

    /** Employee's preferred currency. */
    @Column(length = 10)
    private String employeeCurrency;

    /** Amount converted to employee's currency (what they physically receive). */
    @Column(precision = 12, scale = 2)
    private BigDecimal employeeAmount;

    /** Exchange rate: 1 companyCurrency = exchangeRate employeeCurrency. */
    @Column(precision = 18, scale = 6)
    private BigDecimal exchangeRate;

    /** Transaction / reference number (bank ref, cheque no., UPI ID, etc.) */
    private String referenceNumber;

    /** Payment mode used to disburse this advance. */
    @Enumerated(EnumType.STRING)
    private PaymentMode paymentMode;

    /** S3 key for disbursement proof (bank receipt, transfer screenshot). */
    private String attachmentUrl;
    private String attachmentKey;

    /** S3 key for employee acknowledgment / received proof. */
    private String receivedProofUrl;
    private String receivedProofKey;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Type type = Type.CREDIT;

    /** Acknowledgement workflow — only relevant for CREDIT type advances. */
    @Enumerated(EnumType.STRING)
    private AcknowledgementStatus acknowledgementStatus;

    private String ackProofUrl;
    private String ackProofKey;
    private String ackNote;
    private String ackRejectionReason;
    private LocalDateTime ackSubmittedAt;
    private LocalDateTime ackReviewedAt;

    public enum AcknowledgementStatus {
        PENDING_ACK,   // waiting for employee to acknowledge receipt
        SUBMITTED,     // employee submitted proof, pending admin review
        APPROVED,      // admin approved — balance has been credited
        REJECTED       // admin rejected — employee must re-submit
    }

    public enum PaymentMode {
        CASH, BANK_TRANSFER, CHEQUE, UPI, SALARY_CREDIT, OTHER
    }

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum Type {
        CREDIT,
        DEBIT,
        OVERSPEND,
        SETTLEMENT
    }
}
