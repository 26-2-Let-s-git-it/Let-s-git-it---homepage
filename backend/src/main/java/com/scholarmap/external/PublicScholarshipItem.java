package com.scholarmap.external;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PublicScholarshipItem(
        @JsonProperty("번호") String number,
        @JsonProperty("운영기관명") String organizationName,
        @JsonProperty("상품명") String name,
        @JsonProperty("운영기관구분") String organizationType,
        @JsonProperty("상품구분") String productType,
        @JsonProperty("학자금유형구분") String scholarshipType,
        @JsonProperty("대학구분") String universityType,
        @JsonProperty("학년구분") String gradeType,
        @JsonProperty("학과구분") String majorType,
        @JsonProperty("성적기준 상세내용") String gradeCriteria,
        @JsonProperty("소득기준 상세내용") String incomeCriteria,
        @JsonProperty("지원내역 상세내용") String supportDetail,
        @JsonProperty("특정자격 상세내용") String specificQualification,
        @JsonProperty("지역거주여부 상세내용") String residenceCondition,
        @JsonProperty("선발방법 상세내용") String selectionMethod,
        @JsonProperty("선발인원 상세내용") String headCount,
        @JsonProperty("자격제한 상세내용") String restriction,
        @JsonProperty("추천필요여부 상세내용") String recommendationRequired,
        @JsonProperty("제출서류 상세내용") String requiredDocuments,
        @JsonProperty("홈페이지 주소") String homepage,
        @JsonProperty("모집시작일") String startDate,
        @JsonProperty("모집종료일") String endDate
) {
}
