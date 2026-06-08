package com.expense.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class EmployeeBalanceReport {
    private Long employeeId;
    private String name;
    private String email;
    private String department;
    private String phone;
    private boolean active;
    private BigDecimal totalAdvancePaid;   // sum of all CREDIT advance payments
    private BigDecimal totalSpent;         // sum of approved expense amounts
    private BigDecimal cashInHand;         // current advanceBalance (running, can be negative)
    private BigDecimal outstandingDebt;    // amount employee owes company (positive only)

    // Settlement-formula fields
    private BigDecimal returnedAmount;     // approved EMPLOYEE_RETURN settlements
    private BigDecimal reimbursedAmount;   // approved COMPANY_REIMBURSEMENT settlements
    /**
     * netBalance = advanceGiven − approvedExpenses − returnedAmount + reimbursedAmount
     *  > 0 → employee holds company money (needs to return)
     *  < 0 → company owes employee (needs to reimburse)
     *  = 0 → settled
     */
    private BigDecimal netBalance;
}
