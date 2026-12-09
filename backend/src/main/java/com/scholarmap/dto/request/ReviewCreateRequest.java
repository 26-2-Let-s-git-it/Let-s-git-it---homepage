package com.scholarmap.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** 후기 작성 요청 Body **/
public record ReviewCreateRequest(

        @NotBlank(message="제목을 입력해 주세요.")
        @Size(max=100, message="제목은 100자 이하로 입력해 주세요.")
        String title,

        Long scholarshipId,

        @NotBlank
        @Size(max=255, message="장학금 이름은 255자 이하로 입력해 주세요.")
        String scholarshipName,

        @NotBlank(message="지원일을 입력해 주세요.")
        @Pattern(regexp="^\\d{4}-(0[1-9]|1[0-2])$", message="지원일은 yyyy-MM 형식이어야 합니다.")
        String appliedDate,

        @NotBlank
        @Size(max=500, message="자격요건은 500자 이하로 입력해 주세요.")
        String applicantQualification,

        @NotBlank
        @PositiveOrZero(message="받은 금액은 0 이상이어야 합니다.")
        Integer receivedAmount,

        @NotBlank(message="내용을 입력해 주세요.")
        String content
){

}