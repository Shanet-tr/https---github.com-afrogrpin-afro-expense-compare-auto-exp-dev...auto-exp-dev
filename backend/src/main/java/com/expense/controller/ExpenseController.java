package com.expense.controller;

import com.expense.dto.*;
import com.expense.model.Expense;
import com.expense.service.ExpenseService;
import com.expense.service.OcrService;
import com.expense.repository.UserRepository;
import com.expense.model.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;
    private final OcrService ocrService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<ExpenseResponse> createExpense(
            @Valid @RequestBody ExpenseRequest request,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(expenseService.createExpense(request, user.getUsername()));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ExpenseResponse> uploadInvoice(
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "data", required = false) @Valid ExpenseRequest request,
            @AuthenticationPrincipal UserDetails user) throws IOException {
        ExpenseRequest req = request != null ? request : new ExpenseRequest();
        return ResponseEntity.ok(expenseService.uploadInvoiceAndCreate(file, req, user.getUsername()));
    }

    @GetMapping("/my")
    public ResponseEntity<List<ExpenseResponse>> getMyExpenses(
            @RequestParam(required = false) String event,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(expenseService.getMyExpenses(user.getUsername(), event));
    }

    @GetMapping("/my/stats")
    public ResponseEntity<DashboardStats> getMyStats(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(expenseService.getEmployeeStats(user.getUsername()));
    }

    @GetMapping("/events")
    public ResponseEntity<List<String>> getMyEvents(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(expenseService.getMyEventNames(user.getUsername()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ExpenseResponse> updateExpense(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseRequest request,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(expenseService.updateExpense(id, request, user.getUsername()));
    }

    @PostMapping(value = "/upload-attachment", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadAttachment(
            @RequestPart("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) throws IOException {
        User employee = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        String key = "attachments/" + employee.getId() + "/" + UUID.randomUUID() + "_" + file.getOriginalFilename();
        String url = ocrService.uploadToS3(file, key);
        return ResponseEntity.ok(Map.of("url", url, "key", key));
    }

    @PostMapping(value = "/{id}/respond-hold", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ExpenseResponse> respondToHold(
            @PathVariable Long id,
            @RequestParam(value = "response", required = false) String response,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserDetails user) throws IOException {
        String attachmentKey = null;
        if (file != null && !file.isEmpty()) {
            User employee = userRepository.findByEmail(user.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));
            attachmentKey = "hold-responses/" + employee.getId() + "/" + UUID.randomUUID() + "_" + file.getOriginalFilename();
            ocrService.uploadToS3(file, attachmentKey);
        }
        return ResponseEntity.ok(expenseService.respondToHold(id, response, attachmentKey, user.getUsername()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails user) {
        expenseService.deleteExpense(id, user.getUsername());
        return ResponseEntity.noContent().build();
    }
}
