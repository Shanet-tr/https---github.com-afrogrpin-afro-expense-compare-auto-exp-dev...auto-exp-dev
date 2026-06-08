package com.expense.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.SdkBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.textract.TextractClient;
import java.time.Duration;
import software.amazon.awssdk.services.textract.model.*;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class OcrService {

    private final TextractClient textractClient;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${aws.s3.bucket}")
    private String bucket;

    public Map<String, Object> extractInvoiceData(MultipartFile file) throws IOException {
        byte[] bytes = file.getBytes();

        AnalyzeDocumentRequest request = AnalyzeDocumentRequest.builder()
                .document(Document.builder()
                        .bytes(SdkBytes.fromByteArray(bytes))
                        .build())
                .featureTypes(FeatureType.FORMS, FeatureType.TABLES)
                .build();

        try {
            AnalyzeDocumentResponse response = textractClient.analyzeDocument(request);
            return parseTextractResponse(response);
        } catch (Exception ex) {
            log.warn("Textract unavailable ({}): invoice will be uploaded without OCR extraction",
                    ex.getMessage());
            return new HashMap<>();
        }
    }

    public String uploadToS3(MultipartFile file, String key) throws IOException {
        PutObjectRequest putRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(file.getContentType())
                .build();
        s3Client.putObject(putRequest, RequestBody.fromBytes(file.getBytes()));
        // Return the S3 key (not a URL) — callers use presignUrl() to get a viewable link
        return key;
    }

    /**
     * Generate a pre-signed GET URL for a private S3 object, valid for 60 minutes.
     * Returns null if key is blank so callers can handle missing files gracefully.
     */
    public String presignUrl(String key) {
        return presignUrl(key, false);
    }

    /**
     * Same as presignUrl but adds ResponseContentDisposition=attachment so the browser
     * downloads the file directly rather than rendering it in a new tab.
     */
    public String presignDownloadUrl(String key, String filename) {
        if (key == null || key.isBlank()) return null;
        String s3Key = key.startsWith("https://") ? key.substring(key.indexOf('/', 8) + 1) : key;
        String disposition = filename != null ? "attachment; filename=\"" + filename + "\"" : "attachment";
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(60))
                .getObjectRequest(GetObjectRequest.builder()
                        .bucket(bucket)
                        .key(s3Key)
                        .responseContentDisposition(disposition)
                        .build())
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    private String presignUrl(String key, boolean forceInline) {
        if (key == null || key.isBlank()) return null;
        String s3Key = key.startsWith("https://") ? key.substring(key.indexOf('/', 8) + 1) : key;
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(60))
                .getObjectRequest(GetObjectRequest.builder()
                        .bucket(bucket)
                        .key(s3Key)
                        .build())
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    private Map<String, Object> parseTextractResponse(AnalyzeDocumentResponse response) {
        Map<String, Object> result = new HashMap<>();
        StringBuilder fullText = new StringBuilder();

        // Build key-value map from FORM feature
        Map<String, String> keyValues = new HashMap<>();
        Map<String, Block> blockMap = new HashMap<>();
        List<Block> keyBlocks = new ArrayList<>();

        for (Block block : response.blocks()) {
            blockMap.put(block.id(), block);
            if (block.blockType() == BlockType.KEY_VALUE_SET && block.entityTypes().contains(EntityType.KEY)) {
                keyBlocks.add(block);
            }
            if (block.blockType() == BlockType.LINE && block.text() != null) {
                fullText.append(block.text()).append("\n");
            }
        }

        for (Block keyBlock : keyBlocks) {
            String key = getTextFromBlock(keyBlock, blockMap);
            String value = getValueFromKey(keyBlock, blockMap);
            if (key != null && value != null) {
                keyValues.put(key.toLowerCase().trim(), value.trim());
            }
        }

        String text = fullText.toString();

        // Extract vendor name
        result.put("vendorName", extractVendorName(keyValues, text));
        result.put("invoiceNumber", extractInvoiceNumber(keyValues, text));
        result.put("invoiceDate", extractDate(keyValues, text));
        result.put("totalAmount", extractAmount(keyValues, text));
        result.put("taxAmount", extractTax(keyValues, text));
        result.put("rawText", text);

        return result;
    }

    private String getTextFromBlock(Block block, Map<String, Block> blockMap) {
        StringBuilder text = new StringBuilder();
        if (block.relationships() != null) {
            for (Relationship rel : block.relationships()) {
                if (rel.type() == RelationshipType.CHILD) {
                    for (String id : rel.ids()) {
                        Block child = blockMap.get(id);
                        if (child != null && child.blockType() == BlockType.WORD) {
                            text.append(child.text()).append(" ");
                        }
                    }
                }
            }
        }
        return text.toString().trim();
    }

    private String getValueFromKey(Block keyBlock, Map<String, Block> blockMap) {
        if (keyBlock.relationships() == null) return null;
        for (Relationship rel : keyBlock.relationships()) {
            if (rel.type() == RelationshipType.VALUE) {
                for (String id : rel.ids()) {
                    Block valueBlock = blockMap.get(id);
                    if (valueBlock != null) {
                        return getTextFromBlock(valueBlock, blockMap);
                    }
                }
            }
        }
        return null;
    }

    private String extractVendorName(Map<String, String> kvp, String text) {
        for (String key : kvp.keySet()) {
            if (key.contains("vendor") || key.contains("from") || key.contains("supplier") || key.contains("company")) {
                return kvp.get(key);
            }
        }
        String[] lines = text.split("\n");
        return lines.length > 0 ? lines[0].trim() : null;
    }

    private String extractInvoiceNumber(Map<String, String> kvp, String text) {
        for (String key : kvp.keySet()) {
            if (key.contains("invoice") && (key.contains("no") || key.contains("number") || key.contains("#"))) {
                return kvp.get(key);
            }
        }
        Pattern p = Pattern.compile("(?i)invoice\\s*#?\\s*:?\\s*([A-Z0-9-]+)");
        Matcher m = p.matcher(text);
        return m.find() ? m.group(1) : null;
    }

    private LocalDate extractDate(Map<String, String> kvp, String text) {
        for (String key : kvp.keySet()) {
            if (key.contains("date")) {
                try {
                    return parseDate(kvp.get(key));
                } catch (Exception ignored) {}
            }
        }
        Pattern p = Pattern.compile("\\b(\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}|\\d{4}-\\d{2}-\\d{2})\\b");
        Matcher m = p.matcher(text);
        if (m.find()) {
            try { return parseDate(m.group(1)); } catch (Exception ignored) {}
        }
        return null;
    }

    private LocalDate parseDate(String dateStr) {
        String[] formats = {"yyyy-MM-dd", "MM/dd/yyyy", "dd/MM/yyyy", "MM-dd-yyyy", "dd-MM-yyyy"};
        for (String fmt : formats) {
            try { return LocalDate.parse(dateStr.trim(), DateTimeFormatter.ofPattern(fmt)); } catch (Exception ignored) {}
        }
        throw new RuntimeException("Cannot parse date: " + dateStr);
    }

    private BigDecimal extractAmount(Map<String, String> kvp, String text) {
        for (String key : kvp.keySet()) {
            if (key.contains("total") || key.contains("amount due") || key.contains("grand total")) {
                try { return parseMoney(kvp.get(key)); } catch (Exception ignored) {}
            }
        }
        Pattern p = Pattern.compile("(?i)total\\s*:?\\s*\\$?([\\d,]+\\.?\\d*)");
        Matcher m = p.matcher(text);
        if (m.find()) {
            try { return parseMoney(m.group(1)); } catch (Exception ignored) {}
        }
        return null;
    }

    private BigDecimal extractTax(Map<String, String> kvp, String text) {
        for (String key : kvp.keySet()) {
            if (key.contains("tax") || key.contains("gst") || key.contains("vat")) {
                try { return parseMoney(kvp.get(key)); } catch (Exception ignored) {}
            }
        }
        return null;
    }

    private BigDecimal parseMoney(String value) {
        return new BigDecimal(value.replaceAll("[^\\d.]", ""));
    }
}
