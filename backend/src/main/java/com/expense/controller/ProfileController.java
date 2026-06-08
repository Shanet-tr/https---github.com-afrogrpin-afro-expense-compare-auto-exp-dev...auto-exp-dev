package com.expense.controller;

import com.expense.model.User;
import com.expense.repository.UserRepository;
import com.expense.service.OcrService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OcrService ocrService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(toProfileMap(user));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> updateProfile(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (body.containsKey("name") && !body.get("name").isBlank())
            user.setName(body.get("name"));
        if (body.containsKey("phone"))
            user.setPhone(body.get("phone"));
        if (body.containsKey("department"))
            user.setDepartment(body.get("department"));
        // employeeCode is set by admin, not self-editable
        return ResponseEntity.ok(toProfileMap(userRepository.save(user)));
    }

    /** Save profile picture S3 key and return presigned URL. */
    @PutMapping("/picture")
    public ResponseEntity<Map<String, Object>> updatePicture(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (body.containsKey("key")) user.setProfilePictureKey(body.get("key"));
        if (body.containsKey("url")) user.setProfilePictureUrl(body.get("url"));
        return ResponseEntity.ok(toProfileMap(userRepository.save(user)));
    }

    /** Build the profile response map, replacing stored S3 key with a presigned URL. */
    private Map<String, Object> toProfileMap(User user) {
        Map<String, Object> m = new HashMap<>();
        m.put("id",           user.getId());
        m.put("name",         user.getName());
        m.put("email",        user.getEmail());
        m.put("phone",        user.getPhone());
        m.put("department",   user.getDepartment());
        m.put("role",         user.getRole().name());
        m.put("currency",     user.getCurrency());
        m.put("active",       user.isActive());
        m.put("employeeCode", user.getEmployeeCode());
        m.put("advanceBalance", user.getAdvanceBalance());
        String picKey = user.getProfilePictureKey() != null
                ? user.getProfilePictureKey() : user.getProfilePictureUrl();
        m.put("profilePictureUrl", ocrService.presignUrl(picKey));
        return m;
    }

    @PutMapping("/currency")
    public ResponseEntity<?> updateCurrency(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        String currency = body.get("currency");
        if (currency != null && !currency.isBlank()) {
            user.setCurrency(currency);
            userRepository.save(user);
        }
        return ResponseEntity.ok(Map.of("currency", user.getCurrency()));
    }

    @PutMapping("/password")
    public ResponseEntity<?> changePassword(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        String current = body.get("currentPassword");
        String newPass = body.get("newPassword");
        if (!passwordEncoder.matches(current, user.getPassword()))
            return ResponseEntity.badRequest().body(Map.of("message", "Current password is incorrect"));
        if (newPass == null || newPass.length() < 8)
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 8 characters"));
        user.setPassword(passwordEncoder.encode(newPass));
        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }
}
