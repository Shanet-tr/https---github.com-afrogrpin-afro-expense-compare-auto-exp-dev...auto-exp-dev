package com.expense.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginInitResponse {
    private boolean requires2fa;
    private String temporaryToken;
    private String maskedEmail;
    private String message;
}
