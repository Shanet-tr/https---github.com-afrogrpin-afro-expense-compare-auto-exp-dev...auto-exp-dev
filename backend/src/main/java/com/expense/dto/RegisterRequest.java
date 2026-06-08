package com.expense.dto;

import com.expense.model.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    @Pattern(regexp = "^[a-zA-Z\\s'\\-]+$", message = "Name can only contain letters, spaces, hyphens, and apostrophes")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 255, message = "Email is too long")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 128, message = "Password must be between 8 and 128 characters")
    @Pattern(
        regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z\\d]).+$",
        message = "Password must include uppercase, lowercase, number, and at least one special character"
    )
    private String password;

    // Stored as full number with country code, e.g. +919876543210
    @Pattern(
        regexp = "^(\\+\\d{1,4}\\d{6,14})?$",
        message = "Phone must be in international format with country code, e.g. +919876543210"
    )
    private String phone;

    @Size(max = 100, message = "Department name is too long")
    private String department;

    private User.Role role = User.Role.EMPLOYEE;
}
