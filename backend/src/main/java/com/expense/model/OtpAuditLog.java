package com.expense.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "otp_audit_log",
       indexes = @Index(name = "idx_audit_user", columnList = "user_id"))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OtpAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String email;

    /**
     * OTP_SENT | OTP_RESENT | OTP_VERIFIED | OTP_FAILED | OTP_EXPIRED | OTP_BLOCKED
     */
    @Column(nullable = false, length = 30)
    private String event;

    @Column(length = 500)
    private String details;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
