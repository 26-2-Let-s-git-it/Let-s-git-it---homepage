package com.scholarmap.config.jwt;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Date;

import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;

@Component
public class JwtProvider {

    private static final long ACCESS_MS = 1000L * 60*60*24;
    private static final long REFRESH_MS = 1000L * 60 * 60 * 24 * 14;

    private final SecretKey key;

    public JwtProvider(@Value("${jwt.secret}") String secret) throws Exception {
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
        this.key = Keys.hmacShaKeyFor(hash);
    }

    public String createAccessToken(Long userId) {
        return create(userId, ACCESS_MS, "access");
    }

    public String createRefreshToken(Long userId) {
        return create(userId, REFRESH_MS, "refresh");
    }

    private String create(Long userId, long validMs, String type) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("type", type)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + validMs))
                .signWith(key)
                .compact();
    }

    public Long getUserId(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }
        String token = authorization.substring(7);
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            if (!"access".equals(claims.get("type", String.class))) {
                throw new CustomException(ErrorCode.INVALID_TOKEN);
            }
            return Long.valueOf(claims.getSubject());
        } catch (ExpiredJwtException e) {
            throw new CustomException(ErrorCode.TOKEN_EXPIRED);
        } catch (JwtException | IllegalArgumentException e) {
            throw new CustomException(ErrorCode.INVALID_TOKEN);
        }
    }

    public Long getUserIdOrNull(String authorization) {
        if (authorization == null || authorization.isBlank()) {
            return null;
        }
        return getUserId(authorization);
    }
}
