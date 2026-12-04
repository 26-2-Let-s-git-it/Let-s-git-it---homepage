package com.scholarmap.dto.response;

public record SignupResponse(
        Long id,
        String loginId,
        String nickname,
        String university,
        String major
) {
}
