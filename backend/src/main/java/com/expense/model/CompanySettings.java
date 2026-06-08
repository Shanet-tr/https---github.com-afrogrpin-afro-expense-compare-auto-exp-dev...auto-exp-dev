package com.expense.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "company_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompanySettings {

    @Id
    private Long id; // always 1 — singleton row

    @Column(nullable = false)
    @Builder.Default
    private String baseCurrency = "INR";

    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
