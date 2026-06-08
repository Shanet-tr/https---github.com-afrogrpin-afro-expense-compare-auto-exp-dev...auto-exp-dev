package com.expense.dto;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Map;

@Data
@Builder
public class DashboardStats {
    private long totalExpenses;
    private long pendingExpenses;
    private long approvedExpenses;
    private long rejectedExpenses;
    private BigDecimal totalApprovedAmount;
    private BigDecimal totalPendingAmount;
    private BigDecimal totalAdvancePaid;
    private Map<String, BigDecimal> amountByCategory;
    // Employee-specific fields
    private BigDecimal advanceBalance;
    private BigDecimal approvedAmount;
    private BigDecimal pendingAmount;
}
