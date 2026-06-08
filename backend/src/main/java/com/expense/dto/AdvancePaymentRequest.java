package com.expense.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class AdvancePaymentRequest {
    @NotNull private Long employeeId;
    @NotNull @Positive private BigDecimal amount;
    private String note;
    /** Optional admin-override exchange rate. If null, live rate is used. */
    private java.math.BigDecimal exchangeRate;
    private String referenceNumber;
    private com.expense.model.AdvancePayment.PaymentMode paymentMode;
    private String attachmentUrl;
    private String attachmentKey;
    private String receivedProofUrl;
    private String receivedProofKey;
}
