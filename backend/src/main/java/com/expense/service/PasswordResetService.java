package com.expense.service;

import com.expense.model.PasswordResetToken;
import com.expense.model.User;
import com.expense.repository.PasswordResetTokenRepository;
import com.expense.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
@Slf4j
public class PasswordResetService {

    private final UserRepository              userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService                emailService;
    private final PasswordEncoder             passwordEncoder;

    @Value("${app.frontend.url:http://localhost:5175}")
    private String frontendUrl;

    private static final int EXPIRY_MINUTES = 30;
    private static final SecureRandom RNG   = new SecureRandom();

    @Transactional
    public void requestReset(String email) {
        // Always return success to prevent user enumeration
        userRepository.findByEmail(email).ifPresent(user -> {
            tokenRepository.invalidateAllForUser(user);

            byte[] bytes = new byte[32];
            RNG.nextBytes(bytes);
            String token = HexFormat.of().formatHex(bytes);

            tokenRepository.save(PasswordResetToken.builder()
                    .user(user)
                    .token(token)
                    .expiresAt(LocalDateTime.now().plusMinutes(EXPIRY_MINUTES))
                    .build());

            emailService.sendPasswordResetEmail(user.getEmail(), user.getName(),
                    frontendUrl + "/reset-password?token=" + token, EXPIRY_MINUTES);
        });
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken prt = tokenRepository.findByTokenAndUsedFalse(token)
                .orElseThrow(() -> new RuntimeException("Invalid or expired reset link."));

        if (prt.getExpiresAt().isBefore(LocalDateTime.now())) {
            prt.setUsed(true);
            tokenRepository.save(prt);
            throw new RuntimeException("Reset link has expired. Please request a new one.");
        }

        User user = prt.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        prt.setUsed(true);
        tokenRepository.save(prt);
        log.info("Password reset successful for {}", user.getEmail());
    }
}
