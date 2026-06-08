package com.expense.service;

import com.expense.dto.*;
import com.expense.model.User;
import com.expense.repository.UserRepository;
import com.expense.security.JwtUtils;
import com.expense.security.UserDetailsServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository          userRepository;
    private final PasswordEncoder         passwordEncoder;
    private final JwtUtils                jwtUtils;
    private final AuthenticationManager   authenticationManager;
    private final UserDetailsServiceImpl  userDetailsService;
    private final OtpService              otpService;

    // ── Register (no 2FA required for new accounts) ───────────────────

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }
        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .department(request.getDepartment())
                .role(request.getRole() != null ? request.getRole() : User.Role.EMPLOYEE)
                .build();
        userRepository.save(user);
        return buildAuthResponse(user);
    }

    // ── Step 1: password check → send OTP ────────────────────────────

    public LoginInitResponse login(AuthRequest request) {
        // Throws BadCredentialsException (→ 401) if credentials are wrong
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Generate OTP and email it (async)
        otpService.generateAndSendOtp(user);

        // Issue a short-lived token that identifies this pending 2FA session
        String tempToken = jwtUtils.generateTemporaryToken(user.getEmail());

        return LoginInitResponse.builder()
                .requires2fa(true)
                .temporaryToken(tempToken)
                .maskedEmail(maskEmail(user.getEmail()))
                .message("A 6-digit code has been sent to your registered email.")
                .build();
    }

    // ── Step 2: OTP verification → issue real JWT ─────────────────────

    public AuthResponse verifyOtp(OtpVerifyRequest request) {
        if (!jwtUtils.isTemporaryToken(request.getTemporaryToken())) {
            throw new RuntimeException("Session expired or invalid. Please log in again.");
        }

        String email = jwtUtils.extractUsername(request.getTemporaryToken());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        otpService.verifyOtp(user, request.getOtp());

        return buildAuthResponse(user);
    }

    // ── Resend OTP ────────────────────────────────────────────────────

    public Map<String, String> resendOtp(ResendOtpRequest request) {
        if (!jwtUtils.isTemporaryToken(request.getTemporaryToken())) {
            throw new RuntimeException("Session expired or invalid. Please log in again.");
        }

        String email = jwtUtils.extractUsername(request.getTemporaryToken());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        otpService.resendOtp(user);

        return Map.of("message", "OTP resent successfully to " + maskEmail(email));
    }

    // ── Private helpers ───────────────────────────────────────────────

    private AuthResponse buildAuthResponse(User user) {
        UserDetails principal = userDetailsService.loadUserByUsername(user.getEmail());
        return AuthResponse.builder()
                .accessToken(jwtUtils.generateToken(principal))
                .refreshToken(jwtUtils.generateRefreshToken(principal))
                .userId(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .advanceBalance(user.getAdvanceBalance())
                .currency(user.getCurrency())
                .build();
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 2) return "***" + email.substring(at);
        return email.substring(0, 2) + "***" + email.substring(at);
    }
}
