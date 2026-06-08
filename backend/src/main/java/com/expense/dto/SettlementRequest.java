package com.expense.dto;

import com.expense.model.Settlement;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class SettlementRequest {
    @NotNull
    private Long employeeId;

    @NotNull
    private Settlement.Type type;

    @NotNull @Positive
    private BigDecimal amount;

    @NotNull
    private Settlement.PaymentMode paymentMode;

    private String transactionReference;

    @NotNull
    private LocalDate settlementDate;

    private String notes;

    private String attachmentUrl;
    private String attachmentKey;
}
