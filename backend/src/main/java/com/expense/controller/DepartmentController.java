package com.expense.controller;

import com.expense.model.Department;
import com.expense.repository.DepartmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/departments")
@RequiredArgsConstructor
public class DepartmentController {

    private final DepartmentRepository departmentRepository;

    @Data
    static class DepartmentRequest {
        @NotBlank(message = "Department name is required")
        @Size(max = 100, message = "Name must be at most 100 characters")
        private String name;

        @Size(max = 255, message = "Description must be at most 255 characters")
        private String description;
    }

    @GetMapping
    public List<Department> getAll() {
        return departmentRepository.findAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> create(@Valid @RequestBody DepartmentRequest req) {
        if (departmentRepository.existsByNameIgnoreCase(req.getName())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Department '" + req.getName() + "' already exists"));
        }
        Department dept = new Department(req.getName().trim(),
                req.getDescription() != null ? req.getDescription().trim() : null);
        return ResponseEntity.ok(departmentRepository.save(dept));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody DepartmentRequest req) {
        return departmentRepository.findById(id).map(dept -> {
            if (!dept.getName().equalsIgnoreCase(req.getName())
                    && departmentRepository.existsByNameIgnoreCase(req.getName())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Department '" + req.getName() + "' already exists"));
            }
            dept.setName(req.getName().trim());
            dept.setDescription(req.getDescription() != null ? req.getDescription().trim() : null);
            return ResponseEntity.ok(departmentRepository.save(dept));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!departmentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        departmentRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
