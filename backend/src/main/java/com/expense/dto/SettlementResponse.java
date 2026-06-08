package com.expense.dto;

import com.expense.model.Settlement;
import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class SettlementResponse {
    private Long   id;
    private Long   employeeId;
    private String employeeName;
    private String employeeEmail;
    private String department;
    private String createdByName;
    private String reviewedByName;

    private Settlement.Type        type;
    private BigDecimal             amount;
    private String                 currency;
    private Settlement.PaymentMode paymentMode;
    private String                 transactionReference;
    private LocalDate              settlementDate;
    private String                 notes;
    private String                 attachmentUrl;
    private String                 attachmentDownloadUrl;
    private Settlement.Status      status;
    private String                 reviewNote;
    private LocalDateTime          createdAt;
    private LocalDateTime          reviewedAt;

    public static SettlementResponse from(Settlement s) {
        return SettlementResponse.builder()
                .id(s.getId())
                .employeeId(s.getEmployee().getId())
                .employeeName(s.getEmployee().getName())
                .employeeEmail(s.getEmployee().getEmail())
                .department(s.getEmployee().getDepartment())
                .createdByName(s.getCreatedBy() != null ? s.getCreatedBy().getName() : null)
                .reviewedByName(s.getReviewedBy() != null ? s.getReviewedBy().getName() : null)
                .type(s.getType())
                .amount(s.getAmount())
                .currency(s.getCurrency())
                .paymentMode(s.getPaymentMode())
                .transactionReference(s.getTransactionReference())
                .settlementDate(s.getSettlementDate())
                .notes(s.getNotes())
                .attachmentUrl(s.getAttachmentUrl())
                .status(s.getStatus())
                .reviewNote(s.getReviewNote())
                .createdAt(s.getCreatedAt())
                .reviewedAt(s.getReviewedAt())
                .build();
    }
}
