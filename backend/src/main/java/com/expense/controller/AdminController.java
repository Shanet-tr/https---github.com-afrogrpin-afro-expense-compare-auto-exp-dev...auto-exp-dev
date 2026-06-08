package com.expense.controller;

import com.expense.dto.*;
import com.expense.model.AdvancePayment;
import com.expense.model.AdvanceRequest;
import com.expense.model.Expense;
import com.expense.model.Settlement;
import com.expense.model.User;
import com.expense.repository.AdvancePaymentRepository;
import com.expense.repository.AdvanceRequestRepository;
import com.expense.repository.ExpenseRepository;
import com.expense.repository.SettlementRepository;
import com.expense.repository.UserRepository;
import com.expense.service.AdvancePaymentService;
import com.expense.service.ExpenseService;
import com.expense.service.OcrService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final ExpenseService            expenseService;
    private final AdvancePaymentService     advancePaymentService;
    private final AdvancePaymentRepository  advancePaymentRepository;
    private final AdvanceRequestRepository  advanceRequestRepository;
    private final ExpenseRepository         expenseRepository;
    private final UserRepository            userRepository;
    private final SettlementRepository      settlementRepository;
    private final OcrService               ocrService;
    private final SimpMessagingTemplate     messagingTemplate;

    @GetMapping("/expenses")
    public ResponseEntity<List<ExpenseResponse>> getAllExpenses(
            @RequestParam(required = false) Expense.Status status,
            @RequestParam(required = false) String event) {
        return ResponseEntity.ok(expenseService.getAllExpenses(status, event));
    }

    @GetMapping("/expenses/events")
    public ResponseEntity<List<String>> getAllEvents() {
        return ResponseEntity.ok(expenseService.getAllEventNames());
    }

    @DeleteMapping("/events/{name}")
    public ResponseEntity<Void> deleteEvent(@PathVariable String name) {
        // Just returns ok — events are derived from expenses, no separate table
        // To "delete" an event we clear it from all PENDING expenses with that name
        expenseService.clearEventName(name);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/expenses/{id}/review")
    public ResponseEntity<ExpenseResponse> reviewExpense(
            @PathVariable Long id,
            @Valid @RequestBody ReviewRequest request,
            @AuthenticationPrincipal UserDetails admin) {
        return ResponseEntity.ok(expenseService.reviewExpense(id, request, admin.getUsername()));
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStats> getStats() {
        return ResponseEntity.ok(expenseService.getAdminStats());
    }

    @GetMapping("/stats/trend")
    public ResponseEntity<List<Map<String, Object>>> getTrend() {
        return ResponseEntity.ok(expenseService.getExpenseTrend());
    }

    @PostMapping("/advance")
    public ResponseEntity<AdvancePayment> addAdvance(
            @Valid @RequestBody AdvancePaymentRequest request,
            @AuthenticationPrincipal UserDetails admin) {
        return ResponseEntity.ok(advancePaymentService.addAdvance(request, admin.getUsername()));
    }

    @GetMapping("/advance/requests")
    public ResponseEntity<List<Map<String, Object>>> getAdvanceRequests() {
        List<AdvanceRequest> requests = advanceRequestRepository.findAllByOrderByCreatedAtDesc();
        List<Map<String, Object>> result = requests.stream().map(r -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id",               r.getId());
            m.put("employeeName",     r.getEmployee().getName());
            m.put("employeeId",       r.getEmployee().getId());
            m.put("amount",           r.getAmount());
            m.put("requestedCurrency",r.getRequestedCurrency());
            m.put("companyCurrency",  r.getCompanyCurrency());
            m.put("exchangeRate",     r.getExchangeRate());
            m.put("convertedAmount",  r.getConvertedAmount());
            m.put("reason",           r.getReason());
            m.put("status",           r.getStatus().name());
            m.put("createdAt",        r.getCreatedAt().toString());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @PatchMapping("/advance/requests/{id}")
    public ResponseEntity<?> reviewAdvanceRequest(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails admin) {
        AdvanceRequest req = advanceRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        AdvanceRequest.Status status = AdvanceRequest.Status.valueOf(body.get("status"));
        req.setStatus(status);
        if (body.containsKey("comment")) req.setComment(body.get("comment"));
        advanceRequestRepository.save(req);

        if (status == AdvanceRequest.Status.APPROVED) {
            userRepository.findByEmail(admin.getUsername())
                    .orElseThrow(() -> new RuntimeException("Admin not found"));
            // Credit the company-currency amount; if no conversion stored, use raw amount
            java.math.BigDecimal creditAmount = req.getConvertedAmount() != null
                    ? req.getConvertedAmount() : req.getAmount();
            AdvancePaymentRequest apr = new AdvancePaymentRequest();
            apr.setEmployeeId(req.getEmployee().getId());
            apr.setAmount(creditAmount);
            apr.setNote("Advance request #" + req.getId() + " approved: " + req.getReason());
            apr.setExchangeRate(req.getExchangeRate());
            advancePaymentService.addAdvance(apr, admin.getUsername());
        }

        messagingTemplate.convertAndSendToUser(
                req.getEmployee().getEmail(),
                "/queue/advance-update",
                Map.of("status", status.name(), "amount", req.getAmount(), "reason", req.getReason()));

        return ResponseEntity.ok(Map.of("status", status.name()));
    }

    /** Admin: list all employee-submitted acknowledgements awaiting review. */
    @GetMapping("/advance/acknowledgements")
    public ResponseEntity<List<Map<String, Object>>> getPendingAcknowledgements() {
        List<Map<String, Object>> result = advancePaymentRepository.findAllSubmittedAcknowledgements()
                .stream().map(ap -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("id",               ap.getId());
                    m.put("employeeId",       ap.getEmployee().getId());
                    m.put("employeeName",     ap.getEmployee().getName());
                    m.put("amount",           ap.getAmount());
                    m.put("companyCurrency",  ap.getCompanyCurrency());
                    m.put("employeeCurrency", ap.getEmployeeCurrency());
                    m.put("employeeAmount",   ap.getEmployeeAmount());
                    m.put("exchangeRate",     ap.getExchangeRate());
                    m.put("paymentMode",      ap.getPaymentMode() != null ? ap.getPaymentMode().name() : null);
                    m.put("referenceNumber",  ap.getReferenceNumber());
                    m.put("attachmentUrl",    ap.getAttachmentUrl());
                    m.put("note",             ap.getNote());
                    m.put("ackProofUrl",      ap.getAckProofUrl());
                    m.put("ackNote",          ap.getAckNote());
                    m.put("ackSubmittedAt",   ap.getAckSubmittedAt() != null ? ap.getAckSubmittedAt().toString() : null);
                    m.put("createdAt",        ap.getCreatedAt() != null ? ap.getCreatedAt().toString() : null);
                    return m;
                }).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    /** Admin: approve or reject an employee's acknowledgement. */
    @PatchMapping("/advance/{id}/acknowledge-review")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> reviewAcknowledgement(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails admin) {

        AdvancePayment ap = advancePaymentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Advance not found"));

        if (ap.getAcknowledgementStatus() != com.expense.model.AdvancePayment.AcknowledgementStatus.SUBMITTED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Acknowledgement is not in SUBMITTED state"));
        }

        String decision = body.get("status"); // APPROVED or REJECTED
        String reason   = body.getOrDefault("reason", "");

        com.expense.model.AdvancePayment.AcknowledgementStatus newStatus =
                com.expense.model.AdvancePayment.AcknowledgementStatus.valueOf(decision);
        ap.setAcknowledgementStatus(newStatus);
        ap.setAckRejectionReason(reason);
        ap.setAckReviewedAt(java.time.LocalDateTime.now());
        advancePaymentRepository.save(ap);

        User employee = ap.getEmployee();

        if (newStatus == com.expense.model.AdvancePayment.AcknowledgementStatus.APPROVED) {
            // Now credit the balance
            employee.setAdvanceBalance(employee.getAdvanceBalance().add(ap.getAmount()));
            userRepository.save(employee);

            messagingTemplate.convertAndSendToUser(
                    employee.getEmail(),
                    "/queue/advance-update",
                    Map.of("type",             "ACK_APPROVED",
                           "advanceId",        ap.getId(),
                           "amount",           ap.getAmount(),
                           "balance",          employee.getAdvanceBalance(),
                           "companyCurrency",  ap.getCompanyCurrency() != null ? ap.getCompanyCurrency() : ""));
        } else {
            messagingTemplate.convertAndSendToUser(
                    employee.getEmail(),
                    "/queue/advance-update",
                    Map.of("type",    "ACK_REJECTED",
                           "advanceId", ap.getId(),
                           "amount",  ap.getAmount(),
                           "reason",  reason));
        }

        return ResponseEntity.ok(Map.of("status", decision));
    }

    @GetMapping("/employees")
    public ResponseEntity<List<User>> getEmployees() {
        List<User> employees = advancePaymentService.getAllEmployees();
        return ResponseEntity.ok(employees);
    }

    @PutMapping("/employees/{id}/currency")
    public ResponseEntity<?> setEmployeeCurrency(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return userRepository.findById(id).map(emp -> {
            String currency = body.get("currency");
            if (currency != null && !currency.isBlank()) emp.setCurrency(currency);
            return ResponseEntity.ok(userRepository.save(emp));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/employees/{id}")
    public ResponseEntity<User> updateEmployee(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return userRepository.findById(id).map(emp -> {
            if (body.containsKey("name") && !body.get("name").isBlank())
                emp.setName(body.get("name"));
            if (body.containsKey("phone"))
                emp.setPhone(body.get("phone"));
            if (body.containsKey("department"))
                emp.setDepartment(body.get("department"));
            if (body.containsKey("employeeCode"))
                emp.setEmployeeCode(body.get("employeeCode"));
            return ResponseEntity.ok(userRepository.save(emp));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/employees/{id}/advances")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getEmployeeAdvanceHistory(@PathVariable Long id) {
        User emp = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found"));

        List<Map<String, Object>> entries = new java.util.ArrayList<>();

        // 1. Advance payment ledger (CREDIT / DEBIT / OVERSPEND / SETTLEMENT)
        for (AdvancePayment ap : advancePaymentRepository.findByEmployeeOrderByCreatedAtDesc(emp)) {
            Map<String, Object> m = new HashMap<>();
            m.put("id",              "ap-" + ap.getId());
            m.put("type",            ap.getType().name());
            m.put("amount",          ap.getAmount());
            m.put("companyCurrency", ap.getCompanyCurrency());
            m.put("employeeCurrency",ap.getEmployeeCurrency());
            m.put("employeeAmount",  ap.getEmployeeAmount());
            m.put("exchangeRate",    ap.getExchangeRate());
            m.put("note",            ap.getNote());
            m.put("referenceNumber", ap.getReferenceNumber());
            m.put("paymentMode",     ap.getPaymentMode() != null ? ap.getPaymentMode().name() : null);
            String apAttachKey = ap.getAttachmentKey() != null ? ap.getAttachmentKey() : ap.getAttachmentUrl();
            String apRecvKey   = ap.getReceivedProofKey() != null ? ap.getReceivedProofKey() : ap.getReceivedProofUrl();
            m.put("attachmentUrl",          ocrService.presignUrl(apAttachKey));
            m.put("attachmentDownloadUrl",  ocrService.presignDownloadUrl(apAttachKey, "payment-proof-" + ap.getId()));
            m.put("receivedProofUrl",       ocrService.presignUrl(apRecvKey));
            m.put("receivedProofDownloadUrl", ocrService.presignDownloadUrl(apRecvKey, "received-proof-" + ap.getId()));
            m.put("createdAt",       ap.getCreatedAt() != null ? ap.getCreatedAt().toString() : null);
            m.put("source",          "ADVANCE");
            entries.add(m);
        }

        // 2. Approved expenses (the debit side from the expense list)
        for (com.expense.model.Expense exp : expenseRepository.findByEmployeeOrderByCreatedAtDesc(emp)) {
            if (exp.getStatus() != com.expense.model.Expense.Status.APPROVED) continue;
            Map<String, Object> m = new HashMap<>();
            m.put("id",        "exp-" + exp.getId());
            m.put("type",      "EXPENSE");
            m.put("amount",    exp.getAmount());
            m.put("note",      exp.getTitle() + (exp.getCategory() != null ? " (" + exp.getCategory() + ")" : ""));
            m.put("createdAt", exp.getCreatedAt() != null ? exp.getCreatedAt().toString() : null);
            m.put("source",    "EXPENSE");
            entries.add(m);
        }

        // 3. Settlement records (all statuses so employee can see full picture)
        for (com.expense.model.Settlement s : settlementRepository.findByEmployeeOrderByCreatedAtDesc(emp)) {
            Map<String, Object> m = new HashMap<>();
            m.put("id",                  "st-" + s.getId());
            m.put("type",                "SETTLEMENT_" + s.getType().name());  // SETTLEMENT_EMPLOYEE_RETURN | SETTLEMENT_COMPANY_REIMBURSEMENT
            m.put("settlementStatus",    s.getStatus().name());
            m.put("amount",              s.getAmount());
            m.put("currency",            s.getCurrency());
            m.put("paymentMode",         s.getPaymentMode() != null ? s.getPaymentMode().name() : null);
            m.put("transactionReference",s.getTransactionReference());
            m.put("note",                s.getNotes());
            m.put("reviewNote",          s.getReviewNote());
            m.put("settlementDate",      s.getSettlementDate() != null ? s.getSettlementDate().toString() : null);
            m.put("createdAt",           s.getCreatedAt() != null ? s.getCreatedAt().toString() : null);
            m.put("source",              "SETTLEMENT");
            entries.add(m);
        }

        // Sort all entries by createdAt descending
        entries.sort((a, b) -> {
            String da = (String) a.get("createdAt");
            String db = (String) b.get("createdAt");
            if (da == null && db == null) return 0;
            if (da == null) return 1;
            if (db == null) return -1;
            return db.compareTo(da);
        });

        return ResponseEntity.ok(entries);
    }

    @GetMapping("/employees/balance-report")
    public ResponseEntity<List<EmployeeBalanceReport>> getEmployeeBalanceReport() {
        List<User> employees = advancePaymentService.getAllEmployees();
        List<EmployeeBalanceReport> report = employees.stream().map(emp -> {
            BigDecimal paid    = n(advancePaymentRepository.sumTotalAdvancePaidByEmployee(emp));
            BigDecimal spent   = n(expenseRepository.sumApprovedAmountByEmployee(emp));
            BigDecimal returned     = settlementRepository.sumApprovedByEmployeeAndType(emp, Settlement.Type.EMPLOYEE_RETURN);
            BigDecimal reimbursed   = settlementRepository.sumApprovedByEmployeeAndType(emp, Settlement.Type.COMPANY_REIMBURSEMENT);

            // netBalance = advanceGiven − approvedExpenses − returnedAmount + reimbursedAmount
            BigDecimal netBalance = paid.subtract(spent).subtract(returned).add(reimbursed);

            // outstandingDebt: only when employee owes company (netBalance > 0)
            BigDecimal debt = netBalance.compareTo(BigDecimal.ZERO) > 0 ? netBalance : BigDecimal.ZERO;

            return new EmployeeBalanceReport(
                    emp.getId(), emp.getName(), emp.getEmail(), emp.getDepartment(),
                    emp.getPhone(), emp.isActive(),
                    paid, spent,
                    emp.getAdvanceBalance() != null ? emp.getAdvanceBalance() : BigDecimal.ZERO,
                    debt,
                    returned, reimbursed, netBalance
            );
        }).collect(Collectors.toList());
        return ResponseEntity.ok(report);
    }

    private static BigDecimal n(BigDecimal v) { return v != null ? v : BigDecimal.ZERO; }

    @PostMapping("/advance/settle-debt")
    public ResponseEntity<?> settleEmployeeDebt(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserDetails admin) {
        Long employeeId = Long.valueOf(body.get("employeeId").toString());
        String note = body.containsKey("note") && body.get("note") != null ? body.get("note").toString() : "Debt written off by admin";

        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        User adminUser = userRepository.findByEmail(admin.getUsername())
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        java.math.BigDecimal debt = employee.getOutstandingDebt();
        if (debt == null || debt.compareTo(java.math.BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "No outstanding debt to settle"));
        }

        advancePaymentRepository.save(AdvancePayment.builder()
                .employee(employee)
                .admin(adminUser)
                .amount(debt)
                .note(note)
                .type(AdvancePayment.Type.SETTLEMENT)
                .build());

        employee.setOutstandingDebt(java.math.BigDecimal.ZERO);
        userRepository.save(employee);

        messagingTemplate.convertAndSendToUser(
                employee.getEmail(),
                "/queue/advance-update",
                Map.of("type", "DEBT_SETTLED", "amount", debt, "note", note));

        return ResponseEntity.ok(Map.of("message", "Debt settled successfully", "settledAmount", debt));
    }

    @PostMapping("/advance/settle")
    public ResponseEntity<?> settleEmployeeBalance(
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal UserDetails admin) {
        Long employeeId = Long.valueOf(body.get("employeeId").toString());
        String note = body.containsKey("note") && body.get("note") != null ? body.get("note").toString() : "Balance settled by admin";

        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found"));
        User adminUser = userRepository.findByEmail(admin.getUsername())
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        java.math.BigDecimal balance = employee.getAdvanceBalance();
        if (balance == null || balance.compareTo(java.math.BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "No balance to settle"));
        }

        advancePaymentRepository.save(AdvancePayment.builder()
                .employee(employee)
                .admin(adminUser)
                .amount(balance)
                .note(note)
                .type(AdvancePayment.Type.SETTLEMENT)
                .build());

        employee.setAdvanceBalance(java.math.BigDecimal.ZERO);
        userRepository.save(employee);

        messagingTemplate.convertAndSendToUser(
                employee.getEmail(),
                "/queue/advance-update",
                Map.of("type", "SETTLEMENT", "amount", balance, "note", note, "balance", java.math.BigDecimal.ZERO));

        return ResponseEntity.ok(Map.of("message", "Balance settled successfully", "settledAmount", balance));
    }

    @PatchMapping("/employees/{id}/status")
    public ResponseEntity<?> toggleEmployeeStatus(@PathVariable Long id) {
        return userRepository.findById(id).map(emp -> {
            emp.setActive(!emp.isActive());
            userRepository.save(emp);
            return ResponseEntity.ok(Map.of("active", emp.isActive(), "message",
                    emp.getName() + " is now " + (emp.isActive() ? "active" : "inactive")));
        }).orElse(ResponseEntity.notFound().build());
    }
}
