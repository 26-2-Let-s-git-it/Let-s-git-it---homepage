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
import com.scholarmap.repository.BookmarkRepository;
import java.util.HashSet;
import java.util.Set;
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ScholarshipService {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final ScholarshipRepository scholarshipRepository;
    private final BookmarkRepository bookmarkRepository;
    public ScholarshipDetailResponse getDetail(Long scholarshipId, Long userId) {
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
                userId != null && bookmarkRepository.existsByUserIdAndScholarshipId(userId, scholarshipId)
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
    public ScholarshipListResponse getList(Long userId, String keyword, Boolean recruiting,
                                           String organization, List<Integer> grades,
                                           List<String> categories, Integer amount) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));
        LocalDateTime now = LocalDateTime.now(SEOUL);
        if (grades != null) {
            for (Integer g : grades) {
                if (g == null || g < 1 || g > 4) {
                    throw new CustomException(ErrorCode.INVALID_INPUT);
                }
            }
        }
        Set<Long> bookmarked = userId == null ? Set.of() : new HashSet<>(bookmarkRepository.findScholarshipIdsByUserId(userId));

        List<ScholarshipListResponse.Item> items = scholarshipRepository.findAll().stream()
                .filter(s -> matches(s, keyword, recruiting, organization, grades, categories, amount, now))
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
                            bookmarked.contains(s.getId())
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

    private boolean matches(Scholarship s, String keyword, Boolean recruiting,
                            String organization, List<Integer> grades,
                            List<String> categories, Integer amount, LocalDateTime now) {
        if (keyword != null && !keyword.isBlank()) {
            String k = keyword.trim().toLowerCase();
            boolean nameHit = s.getName() != null && s.getName().toLowerCase().contains(k);
            boolean orgHit = s.getOrganizationName() != null && s.getOrganizationName().toLowerCase().contains(k);
            if (!nameHit && !orgHit) {
                return false;
            }
        }
        if (Boolean.TRUE.equals(recruiting)) {
            if (s.getEndAt() == null || now.isAfter(s.getEndAt())) {
                return false;
            }
            if (s.getStartAt() != null && now.isBefore(s.getStartAt())) {
                return false;
            }
        }

        if (organization != null && !organization.isBlank()) {
            if (s.getOrganizationName() == null
                    || !s.getOrganizationName().toLowerCase().contains(organization.trim().toLowerCase())) {
                return false;
            }
        }
        if (grades != null && !grades.isEmpty() && s.getGrades() != null && !s.getGrades().isEmpty()) {
            boolean hit = s.getGrades().stream().map(String::valueOf)
                    .anyMatch(g -> grades.stream().map(String::valueOf).anyMatch(g::equals));
            if (!hit) {
                return false;
            }
        }
        if (categories != null && !categories.isEmpty()) {
            if (s.getCategories() == null) {
                return false;
            }
            boolean hit = s.getCategories().stream().map(String::valueOf).anyMatch(categories::contains);
            if (!hit) {
                return false;
            }
        }
        if (amount != null) {
            if (s.getAmount() == null || s.getAmount() < amount) {
                return false;
            }
        }

        return true;
    }
}