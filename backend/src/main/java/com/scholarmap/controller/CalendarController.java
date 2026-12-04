package com.scholarmap.controller;

import com.scholarmap.dto.response.CalendarResponse;
import com.scholarmap.service.CalendarService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class CalendarController {

    private final CalendarService calendarService;

    @GetMapping("/scholarships/calendar")
    public CalendarResponse getCalendar(@RequestParam int year, @RequestParam int month) {
        return calendarService.getCalendar(year, month);
    }
}
