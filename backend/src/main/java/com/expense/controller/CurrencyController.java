package com.expense.controller;

import com.expense.model.CompanySettings;
import com.expense.repository.CompanySettingsRepository;
import com.expense.service.CurrencyService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/currency")
@RequiredArgsConstructor
public class CurrencyController {

    private final CurrencyService            currencyService;
    private final CompanySettingsRepository  settingsRepo;

    @Value("${app.company.currency:INR}")
    private String defaultCompanyCurrency;

    private static final long SETTINGS_ID = 1L;

    /** Live FX rates where base = INR. */
    @GetMapping("/rates")
    public ResponseEntity<Map<String, Double>> getRates() {
        return ResponseEntity.ok(currencyService.getRates());
    }

    /** Exchange rate for a specific currency pair: 1 {from} = rate {to}. */
    @GetMapping("/rate")
    public ResponseEntity<Map<String, Object>> getRate(
            @RequestParam String from,
            @RequestParam String to) {
        java.math.BigDecimal rate = currencyService.getExchangeRate(
                from.toUpperCase().trim(), to.toUpperCase().trim());
        return ResponseEntity.ok(Map.of(
                "from", from.toUpperCase().trim(),
                "to",   to.toUpperCase().trim(),
                "rate", rate));
    }

    /** Returns the company base currency from the settings table. */
    @GetMapping("/company-currency")
    public ResponseEntity<Map<String, String>> getCompanyCurrency() {
        String currency = settingsRepo.findById(SETTINGS_ID)
                .map(CompanySettings::getBaseCurrency)
                .orElse(defaultCompanyCurrency);
        return ResponseEntity.ok(Map.of("currency", currency));
    }

    /** Admin sets the company base currency. Stored in the settings table. */
    @PutMapping("/company-currency")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN')")
    public ResponseEntity<Map<String, String>> setCompanyCurrency(@RequestBody Map<String, String> body) {
        String currency = body.get("currency");
        if (currency == null || currency.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "currency is required"));
        }
        CompanySettings settings = settingsRepo.findById(SETTINGS_ID)
                .orElse(CompanySettings.builder().id(SETTINGS_ID).build());
        settings.setBaseCurrency(currency.toUpperCase().trim());
        settings.setUpdatedAt(LocalDateTime.now());
        settingsRepo.save(settings);
        return ResponseEntity.ok(Map.of("currency", settings.getBaseCurrency()));
    }
}
