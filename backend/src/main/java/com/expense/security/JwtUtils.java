package com.expense.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@Component
public class JwtUtils {

    private static final String CLAIM_TYPE     = "type";
    private static final String TYPE_ACCESS    = "ACCESS";
    private static final String TYPE_REFRESH   = "REFRESH";
    private static final String TYPE_TEMP_2FA  = "TEMP_2FA";

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.expiration}")
    private long jwtExpiration;

    @Value("${app.jwt.refresh-expiration}")
    private long refreshExpiration;

    @Value("${app.jwt.temp-expiration}")
    private long tempExpiration;

    // ── Access token (24 h) ──────────────────────────────────────────
    public String generateToken(UserDetails userDetails) {
        return buildToken(Map.of(CLAIM_TYPE, TYPE_ACCESS), userDetails.getUsername(), jwtExpiration);
    }

    // ── Refresh token (7 d) ──────────────────────────────────────────
    public String generateRefreshToken(UserDetails userDetails) {
        return buildToken(Map.of(CLAIM_TYPE, TYPE_REFRESH), userDetails.getUsername(), refreshExpiration);
    }

    // ── Temporary 2FA token (5 min) ──────────────────────────────────
    public String generateTemporaryToken(String email) {
        return buildToken(Map.of(CLAIM_TYPE, TYPE_TEMP_2FA), email, tempExpiration);
    }

    // ── Token validation ─────────────────────────────────────────────

    /** Returns true only for fully-authenticated ACCESS tokens. */
    public boolean isTokenValid(String token, UserDetails userDetails) {
        try {
            Claims claims = parseClaims(token);
            return userDetails.getUsername().equals(claims.getSubject())
                    && !isExpired(claims)
                    && TYPE_ACCESS.equals(claims.get(CLAIM_TYPE));
        } catch (JwtException e) {
            return false;
        }
    }

    /** Returns true when the token carries the TEMP_2FA type claim and is not expired. */
    public boolean isTemporaryToken(String token) {
        try {
            Claims claims = parseClaims(token);
            return TYPE_TEMP_2FA.equals(claims.get(CLAIM_TYPE)) && !isExpired(claims);
        } catch (JwtException e) {
            return false;
        }
    }

    // ── Extraction ───────────────────────────────────────────────────

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    // ── Helpers ──────────────────────────────────────────────────────

    private String buildToken(Map<String, Object> extraClaims, String subject, long expiry) {
        Map<String, Object> claims = new HashMap<>(extraClaims);
        return Jwts.builder()
                .claims(claims)
                .subject(subject)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expiry))
                .signWith(getSigningKey())
                .compact();
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private boolean isExpired(Claims claims) {
        return claims.getExpiration().before(new Date());
    }

    private SecretKey getSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(jwtSecret);
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
