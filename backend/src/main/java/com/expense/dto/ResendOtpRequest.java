package com.expense.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ResendOtpRequest {

    @NotBlank(message = "Temporary token is required")
    private String temporaryToken;
}
