package com.expense.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "advance_requests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class AdvanceRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private User employee;

    /** Amount as entered by employee, in their preferred currency. */
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    /** ISO 4217 code of the employee's currency (e.g. "USD"). */
    @Column(length = 10)
    private String requestedCurrency;

    /** Company base currency at time of request (e.g. "INR"). */
    @Column(length = 10)
    private String companyCurrency;

    /** Exchange rate snapshot: 1 requestedCurrency = exchangeRate companyCurrency. */
    @Column(precision = 18, scale = 6)
    private BigDecimal exchangeRate;

    /** amount converted to companyCurrency (used for balance credit on approval). */
    @Column(precision = 12, scale = 2)
    private BigDecimal convertedAmount;

    @Column(nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.PENDING;

    private String comment;

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum Status {
        PENDING, APPROVED, REJECTED
    }
}
