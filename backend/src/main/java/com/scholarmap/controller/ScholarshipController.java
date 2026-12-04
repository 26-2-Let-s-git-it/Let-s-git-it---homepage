package com.scholarmap.controller;

import com.scholarmap.dto.response.ScholarshipDetailResponse;
import com.scholarmap.dto.response.ScholarshipOptionsResponse;
import com.scholarmap.service.ScholarshipService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import com.scholarmap.dto.response.ScholarshipListResponse;

@RestController
@RequiredArgsConstructor
public class ScholarshipController {

    private final ScholarshipService scholarshipService;

    @GetMapping("/scholarships/options")
    public ScholarshipOptionsResponse getOptions() {
        return scholarshipService.getOptions();
    }

    @GetMapping("/scholarships")
    public ScholarshipListResponse getList() {
        return scholarshipService.getList();
    }

    @GetMapping("/scholarships/{scholarshipId}")
    public ScholarshipDetailResponse getDetail(@PathVariable Long scholarshipId) {
        return scholarshipService.getDetail(scholarshipId);
    }
}