package com.scholarmap.dto.request;

public record SignupRequest(
        String loginId,
        String password,
        String email,
        String nickname,
        String university,
        String major
) {
}