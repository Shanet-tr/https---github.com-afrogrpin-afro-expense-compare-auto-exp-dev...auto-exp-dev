package com.expense.repository;

import com.expense.model.OtpVerification;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {

    Optional<OtpVerification> findTopByUserAndPurposeAndVerifiedFalseOrderByCreatedAtDesc(
            User user, OtpVerification.OtpPurpose purpose);

    List<OtpVerification> findAllByUserAndPurposeAndVerifiedFalse(
            User user, OtpVerification.OtpPurpose purpose);
}
