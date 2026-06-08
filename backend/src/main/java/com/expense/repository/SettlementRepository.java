package com.expense.repository;

import com.expense.model.Settlement;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;

public interface SettlementRepository extends JpaRepository<Settlement, Long> {

    List<Settlement> findByEmployeeOrderByCreatedAtDesc(User employee);

    List<Settlement> findAllByOrderByCreatedAtDesc();

    @Query("SELECT COALESCE(SUM(s.amount), 0) FROM Settlement s " +
           "WHERE s.employee = :employee AND s.type = :type AND s.status = 'APPROVED'")
    BigDecimal sumApprovedByEmployeeAndType(
            @Param("employee") User employee,
            @Param("type") Settlement.Type type);
}
