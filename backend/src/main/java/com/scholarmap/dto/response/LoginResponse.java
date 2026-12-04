package com.scholarmap.dto.response;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        Long userId,
        String userNickname,
        String userRole
) {
}