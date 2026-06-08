package com.expense.repository;

import com.expense.model.AdvanceRequest;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AdvanceRequestRepository extends JpaRepository<AdvanceRequest, Long> {
    List<AdvanceRequest> findAllByOrderByCreatedAtDesc();
    List<AdvanceRequest> findByEmployeeOrderByCreatedAtDesc(User employee);
}
