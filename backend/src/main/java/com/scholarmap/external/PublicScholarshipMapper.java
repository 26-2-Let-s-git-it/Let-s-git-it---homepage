package com.scholarmap.external;

import com.scholarmap.entity.Scholarship;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class PublicScholarshipMapper {

    private static final String NONE = "해당없음";
    private static final String UNKNOWN = "기관확인필요";
    private static final Pattern MAN_WON = Pattern.compile("(\\d[\\d,]*)\\s*만\\s*원");
    private static final Pattern WON = Pattern.compile("(\\d[\\d,]*)\\s*원");
    private static final Pattern PEOPLE = Pattern.compile("(\\d[\\d,]*)\\s*명");
    private static final Pattern SEMESTER = Pattern.compile("대학(\\d)학기");

    private PublicScholarshipMapper() {
    }

    public static Scholarship toScholarship(PublicScholarshipItem item) {
        return Scholarship.builder()
                .externalId(blankToNull(item.number()))
                .name(item.name() == null ? "" : item.name().trim())
                .organizationName(blankToNull(item.organizationName()) == null ? UNKNOWN : item.organizationName().trim())
                .amount(parseAmount(item.supportDetail()))
                .headCount(parseHeadCount(item.headCount()))
                .grades(parseGrades(item.gradeType()))
                .categories(parseCategories(item.scholarshipType()))
                .eligibilities(parseEligibilities(item))
                .requiredDocuments(splitItems(item.requiredDocuments()))
                .startAt(parseDate(item.startDate(), LocalTime.MIN))
                .endAt(parseDate(item.endDate(), LocalTime.of(23, 59, 59)))
                .applyUrl(parseUrl(item.homepage()))
                .build();
    }

    private static Integer parseAmount(String text) {
        if (text == null) {
            return null;
        }
        Matcher manWon = MAN_WON.matcher(text);
        if (manWon.find()) {
            return toInt(manWon.group(1), 10_000L);
        }
        Matcher won = WON.matcher(text);
        if (won.find()) {
            return toInt(won.group(1), 1L);
        }
        return null;
    }

    private static Integer parseHeadCount(String text) {
        if (text == null) {
            return null;
        }
        Matcher m = PEOPLE.matcher(text);
        if (!m.find()) {
            return null;
        }
        Integer value = toInt(m.group(1), 1L);
        return value == null || value <= 0 ? null : value;
    }

    private static Integer toInt(String digits, long unit) {
        try {
            long value = Long.parseLong(digits.replace(",", "")) * unit;
            return value > Integer.MAX_VALUE ? null : (int) value;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static List<Integer> parseGrades(String text) {
        if (text == null || text.contains(NONE)) {
            return null;
        }
        TreeSet<Integer> grades = new TreeSet<>();
        Matcher m = SEMESTER.matcher(text);
        while (m.find()) {
            grades.add((Integer.parseInt(m.group(1)) + 1) / 2);
        }
        if (text.contains("8학기이상")) {
            grades.add(4);
        }
        if (text.contains("대학신입생")) {
            grades.add(1);
        }
        return grades.isEmpty() ? null : new ArrayList<>(grades);
    }

    private static List<String> parseCategories(String text) {
        String value = blankToNull(text);
        if (value == null || value.contains(NONE)) {
            return null;
        }
        return List.of(value);
    }

    private static List<String> parseEligibilities(PublicScholarshipItem item) {
        List<String> result = new ArrayList<>();
        result.addAll(splitAll(item.gradeCriteria()));
        result.addAll(splitAll(item.incomeCriteria()));
        result.addAll(splitAll(item.specificQualification()));
        result.addAll(splitAll(item.residenceCondition()));
        result.addAll(splitAll(item.restriction()));
        return result.isEmpty() ? null : result;
    }

    private static List<String> splitItems(String text) {
        List<String> items = splitAll(text);
        return items.isEmpty() ? null : items;
    }

    private static List<String> splitAll(String text) {
        List<String> items = new ArrayList<>();
        if (text == null) {
            return items;
        }
        for (String part : text.split("○")) {
            int note = part.indexOf('※');
            String cleaned = (note >= 0 ? part.substring(0, note) : part).trim();
            if (cleaned.isEmpty() || cleaned.contains(NONE) || cleaned.contains(UNKNOWN)) {
                continue;
            }
            items.add(cleaned);
        }
        return items;
    }

    private static LocalDateTime parseDate(String text, LocalTime time) {
        if (text == null) {
            return null;
        }
        try {
            return LocalDate.parse(text.trim()).atTime(time);
        } catch (Exception e) {
            return null;
        }
    }

    private static String parseUrl(String text) {
        String value = blankToNull(text);
        if (value == null || !value.startsWith("http")) {
            return null;
        }
        return value.length() > 1000 ? null : value;
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }
}