package com.scholarmap.common;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/** 날짜/시간 변환 도구 모음 */
public final class TimeUtils {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private TimeUtils() {}   // 객체로 만들 필요 없는 도구 클래스라 생성 막기

    /** 2026-11-19T15:42:35.123456 → 2026-11-19T15:42:35+09:00 */
    public static OffsetDateTime toKst(LocalDateTime time) {
        if (time == null) return null;
        return time.atZone(KST).toOffsetDateTime().truncatedTo(ChronoUnit.SECONDS);
    }
}