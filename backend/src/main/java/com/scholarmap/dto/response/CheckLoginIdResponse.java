package com.scholarmap.dto.response;

public record CheckLoginIdResponse(
        String loginId,
        boolean available
) {
}
