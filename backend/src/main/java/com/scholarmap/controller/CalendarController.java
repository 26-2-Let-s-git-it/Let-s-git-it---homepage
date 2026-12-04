package com.scholarmap.controller;

import com.scholarmap.dto.response.CalendarResponse;
import com.scholarmap.service.CalendarService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.scholarmap.config.jwt.JwtProvider;
import org.springframework.web.bind.annotation.RequestHeader;

@RestController
@RequiredArgsConstructor
public class CalendarController {

    private final CalendarService calendarService;

    private final JwtProvider jwtProvider;

    @GetMapping("/scholarships/calendar")
    public CalendarResponse getCalendar(
            @RequestParam int year,
            @RequestParam int month,
            @RequestParam(required = false) Boolean bookmarkedOnly,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return calendarService.getCalendar(year, month,
                jwtProvider.getUserIdOrNull(authorization), bookmarkedOnly);
    }
}
