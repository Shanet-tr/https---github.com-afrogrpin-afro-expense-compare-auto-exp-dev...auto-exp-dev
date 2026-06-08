package com.expense.controller;

import com.expense.dto.EmployeeBalanceSummary;
import com.expense.dto.SettlementRequest;
import com.expense.dto.SettlementResponse;
import com.expense.service.SettlementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/settlements")
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN')")
@RequiredArgsConstructor
public class SettlementController {

    private final SettlementService settlementService;

    /** All employees' balance summaries (for overview table). */
    @GetMapping("/balances")
    public ResponseEntity<List<EmployeeBalanceSummary>> getAllBalances() {
        return ResponseEntity.ok(settlementService.getAllBalanceSummaries());
    }

    /** Balance summary for one employee. */
    @GetMapping("/balance/{employeeId}")
    public ResponseEntity<EmployeeBalanceSummary> getBalance(@PathVariable Long employeeId) {
        return ResponseEntity.ok(settlementService.getBalanceSummary(employeeId));
    }

    /** All settlements (admin list view). */
    @GetMapping
    public ResponseEntity<List<SettlementResponse>> getAll() {
        return ResponseEntity.ok(settlementService.getAllSettlements());
    }

    /** Settlements for a specific employee. */
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<SettlementResponse>> getByEmployee(@PathVariable Long employeeId) {
        return ResponseEntity.ok(settlementService.getSettlementsByEmployee(employeeId));
    }

    /** Get single settlement (for receipt). */
    @GetMapping("/{id}")
    public ResponseEntity<SettlementResponse> getOne(@PathVariable Long id) {
        return ResponseEntity.ok(settlementService.getSettlement(id));
    }

    /** Create a new settlement (starts as PENDING). */
    @PostMapping
    public ResponseEntity<SettlementResponse> create(
            @Valid @RequestBody SettlementRequest request,
            @AuthenticationPrincipal UserDetails admin) {
        return ResponseEntity.ok(settlementService.createSettlement(request, admin.getUsername()));
    }

    /** Approve a pending settlement. */
    @PatchMapping("/{id}/approve")
    public ResponseEntity<SettlementResponse> approve(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetails admin) {
        String note = body != null ? body.get("reviewNote") : null;
        return ResponseEntity.ok(settlementService.approveSettlement(id, note, admin.getUsername()));
    }

    /** Reject a pending settlement. */
    @PatchMapping("/{id}/reject")
    public ResponseEntity<SettlementResponse> reject(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetails admin) {
        String note = body != null ? body.get("reviewNote") : null;
        return ResponseEntity.ok(settlementService.rejectSettlement(id, note, admin.getUsername()));
    }
}
