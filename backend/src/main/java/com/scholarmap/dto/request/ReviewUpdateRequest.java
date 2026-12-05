package com.scholarmap.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**후기 수정 요청 Body */
public record ReviewUpdateRequest(

        @Size(max=100, message="제목은 100자 이하로 입력해 주세요.")
        String title,

        Long scholarshipId,

        @Size(max=255, message="장학금 이름은 255자 이하로 입력해 주세요.")
        String scholarshipName,

        @Pattern(regexp="^\\d{4}-(0[1-9]|1[0-2])$", message="지원일은 yyyy-MM 형식이어야 합니다.")
        String appliedDate,

        @Size(max=500, message="자격요건은 500자 이하로 입력해 주세요.")
        String applicantQualification,

        @PositiveOrZero(message="받은 금액은 0 이상이어야 합니다.")
        Integer receivedAmount,

        String content
){}