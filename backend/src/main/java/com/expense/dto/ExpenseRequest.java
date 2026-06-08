package com.expense.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ExpenseRequest {
    @NotBlank private String title;
    private String description;

    /** The amount as entered by the employee, expressed in {@code originalCurrency}. */
    @NotNull @Positive private BigDecimal amount;

    /**
     * ISO 4217 currency code that the employee used when entering the amount.
     * Defaults to company currency on the backend when omitted.
     */
    private String originalCurrency;

    private String category;
    @NotNull private LocalDate expenseDate;
    private String eventName;
    private String attachmentUrl;
    private String attachmentKey;
}
