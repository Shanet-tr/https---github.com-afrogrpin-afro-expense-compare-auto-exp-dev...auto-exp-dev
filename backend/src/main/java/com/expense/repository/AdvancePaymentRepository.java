package com.expense.repository;

import com.expense.model.AdvancePayment;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.util.List;

@Repository
public interface AdvancePaymentRepository extends JpaRepository<AdvancePayment, Long> {

    @Query("SELECT ap FROM AdvancePayment ap JOIN FETCH ap.employee WHERE ap.employee = :employee ORDER BY ap.createdAt DESC")
    List<AdvancePayment> findByEmployeeOrderByCreatedAtDesc(@Param("employee") User employee);

    @Query("SELECT SUM(ap.amount) FROM AdvancePayment ap WHERE ap.employee = :employee AND ap.type = 'CREDIT'")
    BigDecimal sumCreditByEmployee(@Param("employee") User employee);

    @Query("SELECT SUM(ap.amount) FROM AdvancePayment ap WHERE ap.employee = :employee AND ap.type = 'DEBIT'")
    BigDecimal sumDebitByEmployee(@Param("employee") User employee);

    @Query("SELECT SUM(ap.amount) FROM AdvancePayment ap WHERE ap.type = 'CREDIT'")
    BigDecimal sumAllCredits();

    @Query("SELECT SUM(ap.amount) FROM AdvancePayment ap WHERE ap.employee = :employee AND ap.type = 'CREDIT'")
    BigDecimal sumTotalAdvancePaidByEmployee(@Param("employee") User employee);

    @Query("SELECT SUM(ap.amount) FROM AdvancePayment ap WHERE ap.employee = :employee AND ap.type = 'DEBIT'")
    BigDecimal sumTotalSpentByEmployee(@Param("employee") User employee);

    @Query("SELECT ap FROM AdvancePayment ap JOIN FETCH ap.employee WHERE ap.employee = :employee AND ap.type = 'CREDIT' AND ap.acknowledgementStatus IN ('PENDING_ACK', 'REJECTED') ORDER BY ap.createdAt DESC")
    List<AdvancePayment> findPendingAckByEmployee(@Param("employee") User employee);

    @Query("SELECT ap FROM AdvancePayment ap JOIN FETCH ap.employee WHERE ap.type = 'CREDIT' AND ap.acknowledgementStatus = 'SUBMITTED' ORDER BY ap.ackSubmittedAt DESC")
    List<AdvancePayment> findAllSubmittedAcknowledgements();
}
