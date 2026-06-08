package com.expense.repository;

import com.expense.model.Expense;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    @Query("SELECT e FROM Expense e JOIN FETCH e.employee WHERE e.employee = :employee ORDER BY e.createdAt DESC")
    List<Expense> findByEmployeeOrderByCreatedAtDesc(@Param("employee") User employee);

    @Query("SELECT e FROM Expense e JOIN FETCH e.employee WHERE e.status = :status ORDER BY e.createdAt DESC")
    List<Expense> findByStatusOrderByCreatedAtDesc(@Param("status") Expense.Status status);

    @Query("SELECT e FROM Expense e JOIN FETCH e.employee ORDER BY e.createdAt DESC")
    List<Expense> findAllByOrderByCreatedAtDesc();

    @Query("SELECT SUM(e.amount) FROM Expense e WHERE e.employee = :employee AND e.status = 'APPROVED'")
    BigDecimal sumApprovedAmountByEmployee(@Param("employee") User employee);

    @Query("SELECT SUM(e.amount) FROM Expense e WHERE e.employee = :employee AND e.status = 'PENDING'")
    BigDecimal sumPendingAmountByEmployee(@Param("employee") User employee);

    @Query("SELECT SUM(e.amount) FROM Expense e WHERE e.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") Expense.Status status);

    @Query("SELECT e FROM Expense e WHERE e.expenseDate BETWEEN :start AND :end ORDER BY e.createdAt DESC")
    List<Expense> findByDateRange(@Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT e FROM Expense e WHERE e.employee = :employee AND e.expenseDate BETWEEN :start AND :end")
    List<Expense> findByEmployeeAndDateRange(@Param("employee") User employee,
                                             @Param("start") LocalDate start,
                                             @Param("end") LocalDate end);

    @Query("SELECT e.category, SUM(e.amount) FROM Expense e WHERE e.status = 'APPROVED' GROUP BY e.category")
    List<Object[]> sumByCategory();

    @Query("SELECT COUNT(e) FROM Expense e WHERE e.status = :status")
    long countByStatus(@Param("status") Expense.Status status);

    @Query("SELECT e FROM Expense e JOIN FETCH e.employee WHERE e.employee = :employee AND e.eventName = :eventName ORDER BY e.createdAt DESC")
    List<Expense> findByEmployeeAndEventNameOrderByCreatedAtDesc(@Param("employee") User employee, @Param("eventName") String eventName);

    @Query("SELECT DISTINCT e.eventName FROM Expense e WHERE e.employee = :employee AND e.eventName IS NOT NULL AND e.eventName <> ''")
    List<String> findDistinctEventNamesByEmployee(@Param("employee") User employee);

    @Query("SELECT DISTINCT e.eventName FROM Expense e WHERE e.eventName IS NOT NULL AND e.eventName <> ''")
    List<String> findAllDistinctEventNames();

    @Query("SELECT e FROM Expense e JOIN FETCH e.employee WHERE (:status IS NULL OR e.status = :status) AND (:eventName IS NULL OR e.eventName = :eventName) ORDER BY e.createdAt DESC")
    List<Expense> findByStatusAndEvent(@Param("status") Expense.Status status, @Param("eventName") String eventName);

    @Query("SELECT CAST(e.expenseDate AS string), SUM(e.amount) FROM Expense e WHERE e.expenseDate >= :start GROUP BY e.expenseDate ORDER BY e.expenseDate")
    List<Object[]> sumByDateSince(@Param("start") java.time.LocalDate start);
}
