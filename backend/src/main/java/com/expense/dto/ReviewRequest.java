package com.expense.dto;

import com.expense.model.Expense;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReviewRequest {
    @NotNull private Expense.Status status;
    private String comment;
}
