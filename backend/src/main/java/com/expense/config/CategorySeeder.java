package com.expense.config;

import com.expense.model.ExpenseCategory;
import com.expense.repository.ExpenseCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class CategorySeeder implements ApplicationRunner {

    private final ExpenseCategoryRepository categoryRepository;

    private static final List<String> DEFAULTS = List.of(
        "TRAVEL", "MEALS", "ACCOMMODATION", "OFFICE_SUPPLIES",
        "UTILITIES", "ENTERTAINMENT", "MEDICAL", "TRAINING", "EQUIPMENT", "OTHER"
    );

    @Override
    public void run(ApplicationArguments args) {
        for (String name : DEFAULTS) {
            if (!categoryRepository.existsByNameIgnoreCase(name)) {
                categoryRepository.save(ExpenseCategory.builder().name(name).build());
            }
        }
    }
}
