package com.expense.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Fetches live FX rates from exchangerate-api.com (free, no key needed).
 * Base currency = INR.  Rates are cached for 1 hour; static fallback on failure.
 */
@Service
@Slf4j
public class CurrencyService {

    private static final String RATE_API =
            "https://api.exchangerate-api.com/v4/latest/INR";

    // Fallback rates (1 INR = X foreign) – used when network is unavailable
    private static final Map<String, Double> FALLBACK = new LinkedHashMap<>();
    static {
        FALLBACK.put("INR", 1.0);
        FALLBACK.put("USD", 0.01196);
        FALLBACK.put("EUR", 0.01101);
        FALLBACK.put("GBP", 0.00941);
        FALLBACK.put("AED", 0.04393);
        FALLBACK.put("SAR", 0.04486);
        FALLBACK.put("SGD", 0.01598);
        FALLBACK.put("JPY", 1.8110);
        FALLBACK.put("CAD", 0.01632);
        FALLBACK.put("AUD", 0.01836);
    }

    private final HttpClient    httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ObjectMapper  mapper     = new ObjectMapper();

    private Map<String, Double> cachedRates    = new LinkedHashMap<>(FALLBACK);
    private LocalDateTime       lastFetchedAt  = null;

    // ── Public API ─────────────────────────────────────────────────────

    /** Returns live rates where 1 INR = rates[X] units of X. */
    public Map<String, Double> getRates() {
        if (cacheIsStale()) refreshRates();
        return cachedRates;
    }

    /**
     * Exchange rate: 1 unit of {@code from} = X units of {@code to}.
     * Snapshot suitable for persisting alongside an expense.
     */
    public BigDecimal getExchangeRate(String from, String to) {
        if (from.equalsIgnoreCase(to)) return BigDecimal.ONE;
        Map<String, Double> rates = getRates();
        double fromRate = rates.getOrDefault(from.toUpperCase(), 1.0); // 1 INR = fromRate FROM
        double toRate   = rates.getOrDefault(to.toUpperCase(),   1.0); // 1 INR = toRate   TO
        // 1 FROM = (1/fromRate) INR = (toRate/fromRate) TO
        return BigDecimal.valueOf(toRate / fromRate).setScale(6, RoundingMode.HALF_UP);
    }

    /**
     * Convert {@code amount} expressed in {@code from} currency to {@code to} currency.
     * Returns a value rounded to 2 decimal places.
     */
    public BigDecimal convert(BigDecimal amount, String from, String to) {
        if (from.equalsIgnoreCase(to)) return amount.setScale(2, RoundingMode.HALF_UP);
        return amount.multiply(getExchangeRate(from, to)).setScale(2, RoundingMode.HALF_UP);
    }

    // ── Internals ──────────────────────────────────────────────────────

    private boolean cacheIsStale() {
        return lastFetchedAt == null ||
               Duration.between(lastFetchedAt, LocalDateTime.now()).toMinutes() >= 60;
    }

    private synchronized void refreshRates() {
        if (!cacheIsStale()) return; // another thread already refreshed
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(RATE_API))
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());

            if (res.statusCode() == 200) {
                JsonNode root  = mapper.readTree(res.body());
                JsonNode rates = root.path("rates");

                Map<String, Double> fresh = new LinkedHashMap<>();
                rates.fields().forEachRemaining(e ->
                        fresh.put(e.getKey(), e.getValue().asDouble()));

                if (!fresh.isEmpty()) {
                    cachedRates   = fresh;
                    lastFetchedAt = LocalDateTime.now();
                    log.info("FX rates refreshed ({} currencies)", fresh.size());
                }
            }
        } catch (Exception ex) {
            log.warn("Could not refresh FX rates – using cached/fallback values: {}", ex.getMessage());
        }
    }
}
