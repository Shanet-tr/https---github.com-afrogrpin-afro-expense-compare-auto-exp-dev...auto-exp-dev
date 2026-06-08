package com.expense.service;

import com.expense.model.OtpAuditLog;
import com.expense.model.OtpVerification;
import com.expense.model.OtpVerification.OtpPurpose;
import com.expense.model.User;
import com.expense.repository.OtpAuditLogRepository;
import com.expense.repository.OtpVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class OtpService {

    @Value("${otp.expiry-minutes:5}")
    private int expiryMinutes;

    @Value("${otp.max-attempts:3}")
    private int maxAttempts;

    @Value("${otp.resend-cooldown-seconds:60}")
    private int resendCooldownSeconds;

    private final OtpVerificationRepository otpRepo;
    private final OtpAuditLogRepository     auditRepo;
    private final PasswordEncoder           passwordEncoder;
    private final EmailService              emailService;

    private static final SecureRandom RANDOM = new SecureRandom();

    // ── Public API ────────────────────────────────────────────────────

    /**
     * Invalidates previous OTPs, generates a new one, persists its hash,
     * and dispatches an email asynchronously.
     */
    public void generateAndSendOtp(User user) {
        invalidateExistingOtps(user);

        String rawOtp  = String.format("%06d", RANDOM.nextInt(1_000_000));
        String hashedOtp = passwordEncoder.encode(rawOtp);

        OtpVerification otp = OtpVerification.builder()
                .user(user)
                .otpHash(hashedOtp)
                .purpose(OtpPurpose.LOGIN)
                .expiresAt(LocalDateTime.now().plusMinutes(expiryMinutes))
                .build();
        otpRepo.save(otp);

        // async — does not block the HTTP response
        emailService.sendOtpEmail(user.getEmail(), user.getName(), rawOtp, expiryMinutes);

        audit(user, "OTP_SENT", "OTP dispatched to " + maskEmail(user.getEmail()));
        log.info("OTP generated for user {}", user.getEmail());
    }

    /**
     * Validates the raw OTP against the hashed record.
     * Throws RuntimeException on failure so GlobalExceptionHandler returns 400.
     */
    public void verifyOtp(User user, String rawOtp) {
        OtpVerification record = otpRepo
                .findTopByUserAndPurposeAndVerifiedFalseOrderByCreatedAtDesc(user, OtpPurpose.LOGIN)
                .orElseThrow(() -> new RuntimeException(
                        "No active OTP found. Please request a new one."));

        // Expired?
        if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
            audit(user, "OTP_EXPIRED", "OTP expired before verification");
            throw new RuntimeException("OTP has expired. Please request a new code.");
        }

        // Too many attempts?
        if (record.getAttempts() >= maxAttempts) {
            audit(user, "OTP_BLOCKED", "Max attempts reached");
            throw new RuntimeException(
                    "Too many failed attempts. Please request a new OTP.");
        }

        // Wrong OTP?
        if (!passwordEncoder.matches(rawOtp, record.getOtpHash())) {
            record.setAttempts(record.getAttempts() + 1);
            otpRepo.save(record);
            int remaining = maxAttempts - record.getAttempts();
            audit(user, "OTP_FAILED",
                    "Invalid OTP — " + remaining + " attempt(s) remaining");
            String msg = remaining > 0
                    ? "Invalid OTP. " + remaining + " attempt(s) remaining."
                    : "Invalid OTP. No attempts remaining. Please request a new code.";
            throw new RuntimeException(msg);
        }

        // Success
        record.setVerified(true);
        otpRepo.save(record);
        audit(user, "OTP_VERIFIED", "OTP verified successfully");
        log.info("OTP verified for user {}", user.getEmail());
    }

    /**
     * Re-sends an OTP after enforcing the 60-second cooldown.
     * Invalidates the previous record and issues a fresh code.
     */
    public void resendOtp(User user) {
        otpRepo.findTopByUserAndPurposeAndVerifiedFalseOrderByCreatedAtDesc(user, OtpPurpose.LOGIN)
                .ifPresent(existing -> {
                    LocalDateTime cooldownEnds = existing.getLastSentAt()
                            .plusSeconds(resendCooldownSeconds);
                    if (LocalDateTime.now().isBefore(cooldownEnds)) {
                        long secondsLeft = Duration.between(LocalDateTime.now(), cooldownEnds).getSeconds();
                        throw new RuntimeException(
                                "Please wait " + secondsLeft + " second(s) before requesting a new OTP.");
                    }
                });

        generateAndSendOtp(user);
        audit(user, "OTP_RESENT", "OTP resent to " + maskEmail(user.getEmail()));
    }

    // ── Private helpers ───────────────────────────────────────────────

    private void invalidateExistingOtps(User user) {
        List<OtpVerification> active = otpRepo
                .findAllByUserAndPurposeAndVerifiedFalse(user, OtpPurpose.LOGIN);
        active.forEach(v -> v.setVerified(true));
        if (!active.isEmpty()) otpRepo.saveAll(active);
    }

    private void audit(User user, String event, String details) {
        auditRepo.save(OtpAuditLog.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .event(event)
                .details(details)
                .build());
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 2) return "***" + email.substring(at);
        return email.substring(0, 2) + "***" + email.substring(at);
    }
}
