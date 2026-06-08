package com.expense.controller;

import com.expense.model.ExpenseCategory;
import com.expense.repository.ExpenseCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class ExpenseCategoryController {

    private final ExpenseCategoryRepository categoryRepository;

    /** Anyone authenticated can list categories. */
    @GetMapping("/api/expense-categories")
    public ResponseEntity<List<ExpenseCategory>> getAll() {
        return ResponseEntity.ok(categoryRepository.findAll());
    }

    /** Admin: create a new category. */
    @PostMapping("/api/admin/expense-categories")
    public ResponseEntity<?> create(@RequestBody Map<String, String> body) {
        String name = body.getOrDefault("name", "").trim();
        if (name.isBlank()) return ResponseEntity.badRequest().body(Map.of("message", "Name is required"));
        if (categoryRepository.existsByNameIgnoreCase(name))
            return ResponseEntity.badRequest().body(Map.of("message", "Category already exists"));
        ExpenseCategory cat = ExpenseCategory.builder().name(name).build();
        return ResponseEntity.ok(categoryRepository.save(cat));
    }

    /** Admin: delete a category. */
    @DeleteMapping("/api/admin/expense-categories/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        categoryRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
