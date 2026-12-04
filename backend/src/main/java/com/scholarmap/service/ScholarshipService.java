package com.scholarmap.service;

import com.scholarmap.dto.response.ScholarshipDetailResponse;
import com.scholarmap.dto.response.ScholarshipOptionsResponse;
import com.scholarmap.entity.Scholarship;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.ScholarshipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.scholarmap.dto.response.ScholarshipListResponse;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ScholarshipService {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final ScholarshipRepository scholarshipRepository;

    public ScholarshipDetailResponse getDetail(Long scholarshipId) {
        Scholarship s = scholarshipRepository.findById(scholarshipId)
                .orElseThrow(() -> new CustomException(ErrorCode.SCHOLARSHIP_NOT_FOUND));

        List<ScholarshipDetailResponse.Step> steps = null;
        if (s.getProcedure() != null) {
            steps = s.getProcedure().stream()
                    .map(p -> new ScholarshipDetailResponse.Step(
                            p.step(), toOffset(parse(p.startAt())), toOffset(parse(p.endAt()))))
                    .toList();
        }

        return new ScholarshipDetailResponse(
                s.getId(),
                s.getName(),
                s.getOrganizationName(),
                s.getHeadCount(),
                s.getAmount(),
                s.getGrades(),
                s.getCategories(),
                s.getEligibilities(),
                s.getRequiredDocuments(),
                toOffset(s.getStartAt()),
                toOffset(s.getEndAt()),
                steps,
                s.getAdditionalInfo(),
                s.getApplyUrl(),
                false // 북마크 계산은 로그인이 붙은 뒤에
        );
    }
    public ScholarshipOptionsResponse getOptions() {
        List<ScholarshipOptionsResponse.Item> items = scholarshipRepository.findAll().stream()
                .map(s -> new ScholarshipOptionsResponse.Item(s.getId(), s.getName()))
                .toList();
        return new ScholarshipOptionsResponse(items);
    }
    private OffsetDateTime toOffset(LocalDateTime time) {
        return time == null ? null : time.atZone(SEOUL).toOffsetDateTime();
    }
    public ScholarshipListResponse getList() {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
        List<ScholarshipListResponse.Item> items = scholarshipRepository.findAll().stream()
                .map(s -> {
                    LocalDate endDate = s.getEndAt() == null ? null : s.getEndAt().toLocalDate();
                    Integer dDay = endDate == null ? null : (int) ChronoUnit.DAYS.between(today, endDate);
                    return new ScholarshipListResponse.Item(
                            s.getId(),
                            s.getName(),
                            s.getRequiredDocuments(),
                            s.getEligibilities(),
                            s.getHeadCount(),
                            s.getAmount(),
                            endDate,
                            dDay,
                            false
                    );
                })
                .toList();
        return new ScholarshipListResponse(items);
    }
    /** 글자로 저장된 날짜를 날짜 타입으로 바꿈 (읽을 수 없으면 null) */
    private LocalDateTime parse(String text) {
        if (text == null || text.isBlank()) return null;
        try {
            return OffsetDateTime.parse(text).atZoneSameInstant(SEOUL).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDateTime.parse(text);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDate.parse(text).atStartOfDay();
        } catch (DateTimeParseException ignored) {
        }
        return null;
    }
}