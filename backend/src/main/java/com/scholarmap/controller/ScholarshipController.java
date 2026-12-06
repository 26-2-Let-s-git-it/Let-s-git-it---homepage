package com.scholarmap.controller;

import java.util.List;
import com.scholarmap.dto.response.ScholarshipDetailResponse;
import com.scholarmap.dto.response.ScholarshipOptionsResponse;
import com.scholarmap.service.ScholarshipService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import com.scholarmap.dto.response.ScholarshipListResponse;
import com.scholarmap.config.jwt.JwtProvider;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequiredArgsConstructor
public class ScholarshipController {

    private final ScholarshipService scholarshipService;
    private final JwtProvider jwtProvider;

    @GetMapping("/scholarships/options")
    public ScholarshipOptionsResponse getOptions() {
        return scholarshipService.getOptions();
    }

    @GetMapping("/scholarships")
    public ScholarshipListResponse getList(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean recruiting,
            @RequestParam(required = false) String organization,
            @RequestParam(required = false) List<Integer> grades,
            @RequestParam(required = false) List<String> categories,
            @RequestParam(required = false) Integer amount) {
        return scholarshipService.getList(jwtProvider.getUserIdOrNull(authorization),
                keyword, recruiting, organization, grades, categories, amount);
    }

    @GetMapping("/scholarships/{scholarshipId}")
    public ScholarshipDetailResponse getDetail(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long scholarshipId) {
        return scholarshipService.getDetail(scholarshipId, jwtProvider.getUserIdOrNull(authorization));
    }
}