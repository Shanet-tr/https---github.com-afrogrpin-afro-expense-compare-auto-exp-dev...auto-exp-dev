package com.expense.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeBalanceSummary {
    private Long   employeeId;
    private String employeeName;
    private String employeeEmail;
    private String department;
    private String currency;

    /** Total advance credited to this employee. */
    private BigDecimal advanceGiven;

    /** Total approved expense amounts (already spent). */
    private BigDecimal approvedExpenses;

    /** Sum of all APPROVED EMPLOYEE_RETURN settlements. */
    private BigDecimal returnedAmount;

    /** Sum of all APPROVED COMPANY_REIMBURSEMENT settlements. */
    private BigDecimal reimbursedAmount;

    /**
     * balance = advanceGiven - approvedExpenses - returnedAmount + reimbursedAmount
     *  > 0 → employee holds company money (needs to return)
     *  < 0 → company owes employee (needs to reimburse)
     *  = 0 → fully settled
     */
    private BigDecimal balance;

    /** Pending settlement amount (awaiting approval). */
    private BigDecimal pendingSettlementAmount;
}
