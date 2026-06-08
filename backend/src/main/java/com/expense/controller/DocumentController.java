package com.expense.controller;

import com.expense.model.Document;
import com.expense.model.User;
import com.expense.repository.DocumentRepository;
import com.expense.repository.UserRepository;
import com.expense.service.OcrService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final OcrService ocrService;

    @PostMapping("/documents/upload")
    public ResponseEntity<?> upload(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam(value = "note", required = false) String note,
            @AuthenticationPrincipal UserDetails principal) throws IOException {

        User uploader = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        for (MultipartFile file : files) {
            String key = "documents/" + UUID.randomUUID() + "_" + file.getOriginalFilename();
            ocrService.uploadToS3(file, key);
            Document doc = Document.builder()
                    .uploader(uploader)
                    .fileName(file.getOriginalFilename())
                    .fileKey(key)
                    .fileType(file.getContentType())
                    .note(note)
                    .build();
            documentRepository.save(doc);
        }
        return ResponseEntity.ok(Map.of("message", "Uploaded"));
    }

    @GetMapping("/documents/my")
    public ResponseEntity<List<Map<String, Object>>> getMyDocuments(
            @AuthenticationPrincipal UserDetails principal) {

        User user = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Map<String, Object>> result = documentRepository
                .findByUploaderOrderByUploadedAtDesc(user)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/admin/documents")
    public ResponseEntity<List<Map<String, Object>>> getAllDocuments() {
        List<Map<String, Object>> result = documentRepository
                .findAllByOrderByUploadedAtDesc()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/documents/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal) {

        Document doc = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        User user = userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isOwner = doc.getUploader().getId().equals(user.getId());
        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isOwner && !isAdmin) {
            return ResponseEntity.status(403).build();
        }
        documentRepository.delete(doc);
        return ResponseEntity.ok().build();
    }

    private Map<String, Object> toResponse(Document doc) {
        Map<String, Object> m = new HashMap<>();
        m.put("id",           doc.getId());
        m.put("fileName",     doc.getFileName());
        m.put("fileType",     doc.getFileType());
        m.put("note",         doc.getNote());
        m.put("uploadedAt",   doc.getUploadedAt() != null ? doc.getUploadedAt().toString() : null);
        m.put("uploaderName", doc.getUploader().getName());
        m.put("uploaderRole", doc.getUploader().getRole() != null ? doc.getUploader().getRole().name() : "EMPLOYEE");
        m.put("fileUrl",         ocrService.presignUrl(doc.getFileKey()));
        m.put("fileDownloadUrl", ocrService.presignDownloadUrl(doc.getFileKey(), doc.getFileName()));
        return m;
    }
}
