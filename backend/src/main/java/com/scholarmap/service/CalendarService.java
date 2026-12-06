package com.scholarmap.service;

import com.scholarmap.dto.response.CalendarResponse;
import com.scholarmap.entity.Scholarship;
import com.scholarmap.entity.ScholarshipProcedure;
import com.scholarmap.repository.ScholarshipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import com.scholarmap.repository.BookmarkRepository;
import java.util.HashSet;
import java.util.Set;

import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CalendarService {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private final ScholarshipRepository scholarshipRepository;
    private final BookmarkRepository bookmarkRepository;

    public CalendarResponse getCalendar(int year, int month, Long userId, Boolean bookmarkedOnly) {
        if (month < 1 || month > 12) {
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }

        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime monthStart = ym.atDay(1).atStartOfDay();
        LocalDateTime nextMonthStart = ym.plusMonths(1).atDay(1).atStartOfDay();

        List<CalendarResponse.Item> items = new ArrayList<>();
        Set<Long> bookmarked = userId == null ? Set.of() : new HashSet<>(bookmarkRepository.findScholarshipIdsByUserId(userId));
        boolean onlyBookmarked = Boolean.TRUE.equals(bookmarkedOnly);
        if (onlyBookmarked && userId == null) {
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }
        for (Scholarship s : scholarshipRepository.findAll()) {

            if (onlyBookmarked && !bookmarked.contains(s.getId())) {
                continue;
            }

            // 1) 모집 기간 일정
            addIfInMonth(items, s, "모집", s.getStartAt(), s.getEndAt(), monthStart, nextMonthStart, bookmarked);

            // 2) 선발 절차 일정 (서류 심사, 면접, 결과 발표 ...)
            if (s.getProcedure() == null) continue;
            for (ScholarshipProcedure p : s.getProcedure()) {
                addIfInMonth(items, s, p.step(), parse(p.startAt()), parse(p.endAt()),
                        monthStart, nextMonthStart, bookmarked);
            }
        }

        items.sort(Comparator.comparing(CalendarResponse.Item::endAt));
        return new CalendarResponse(items);
    }

    /** 이 일정이 해당 월과 겹치면 목록에 추가 */
    private void addIfInMonth(List<CalendarResponse.Item> items, Scholarship s, String step,
                              LocalDateTime start, LocalDateTime end,
                              LocalDateTime monthStart, LocalDateTime nextMonthStart, Set<Long> bookmarked) {
        LocalDateTime from = (start != null) ? start : end;
        LocalDateTime to = (end != null) ? end : start;
        if (from == null || to == null) return; // 날짜가 없는 일정은 건너뜀

        boolean overlaps = from.isBefore(nextMonthStart) && !to.isBefore(monthStart);
        if (overlaps) {
            items.add(new CalendarResponse.Item(
                    s.getId(),
                    s.getName(),
                    step,
                    start == null ? null : start.atZone(SEOUL).toOffsetDateTime(),
                    to.atZone(SEOUL).toOffsetDateTime(),
                    bookmarked.contains(s.getId())
            ));
        }
    }

    /** 글자로 저장된 날짜를 날짜 타입으로 바꿈 ("+09:00" 있는 형식, 없는 형식, 날짜만 있는 형식 모두 처리) */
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
        return null; // 읽을 수 없는 형식이면 그 일정은 건너뜀
    }
}
