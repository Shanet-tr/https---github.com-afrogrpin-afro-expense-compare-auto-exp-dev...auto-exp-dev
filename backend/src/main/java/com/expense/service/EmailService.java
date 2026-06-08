package com.expense.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Async
    public void sendOtpEmail(String toEmail, String userName, String otp, int expiryMinutes) {
        try {
            var message = new SimpleMailMessage();
            message.setFrom("ExpenseFlow <" + fromEmail + ">");
            message.setTo(toEmail);
            message.setSubject("Your ExpenseFlow Login Code: " + otp);
            message.setText(buildPlainText(userName, otp, expiryMinutes));
            mailSender.send(message);
            log.info("OTP email sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send OTP email to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Failed to send OTP email. Please try again.");
        }
    }

    @Async
    public void sendPasswordResetEmail(String toEmail, String userName, String resetUrl, int expiryMinutes) {
        try {
            var message = new SimpleMailMessage();
            message.setFrom("ExpenseFlow <" + fromEmail + ">");
            message.setTo(toEmail);
            message.setSubject("Reset Your ExpenseFlow Password");
            message.setText("""
                    Hello %s,

                    We received a request to reset your ExpenseFlow password.
                    Click the link below to set a new password (valid for %d minutes):

                      %s

                    If you did not request this, you can safely ignore this email.
                    Your password will remain unchanged.

                    — ExpenseFlow Security Team
                    """.formatted(userName, expiryMinutes, resetUrl));
            mailSender.send(message);
            log.info("Password reset email sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send password reset email to {}: {}", toEmail, e.getMessage());
        }
    }

    private String buildPlainText(String name, String otp, int minutes) {
        return """
                Hello %s,

                Your ExpenseFlow login verification code is:

                  %s

                This code expires in %d minutes.
                Do not share this code with anyone.

                If you did not request this login, you can safely ignore this email.
                Your account remains secure.

                — ExpenseFlow Security Team
                """.formatted(name, otp, minutes);
    }
}
