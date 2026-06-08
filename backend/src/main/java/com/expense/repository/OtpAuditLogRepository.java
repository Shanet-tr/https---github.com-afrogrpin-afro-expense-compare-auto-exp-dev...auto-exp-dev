package com.expense.repository;

import com.expense.model.OtpAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpAuditLogRepository extends JpaRepository<OtpAuditLog, Long> {}
