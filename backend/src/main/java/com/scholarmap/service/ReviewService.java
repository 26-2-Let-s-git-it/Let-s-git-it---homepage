package com.scholarmap.service;

import com.scholarmap.common.PageResponse;
import com.scholarmap.dto.request.ReviewCreateRequest;
import com.scholarmap.dto.response.ReviewDetailResponse;
import com.scholarmap.dto.response.ReviewSummaryResponse;
import com.scholarmap.entity.Review;
import com.scholarmap.entity.Scholarship;
import com.scholarmap.entity.User;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.ReviewRepository;
import com.scholarmap.repository.ScholarshipRepository;
import com.scholarmap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;

@Service
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class ReviewService{

    private static final int PAGE_SIZE=10;

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final ScholarshipRepository scholarshipRepository;

    /** 후기 목록 조회 **/
    public PageResponse<ReviewSummaryResponse> getReviews(String keyword, Long scholarshipId, int page){
        if (page<1){
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }

        String normalizedKeyword = (keyword==null || keyword.isBlank()) ? null : keyword.trim();

        Page<ReviewSummaryResponse> result=reviewRepository
                .search(normalizedKeyword, scholarshipId, PageRequest.of(page-1, PAGE_SIZE))
                .map(ReviewSummaryResponse::from);

        return PageResponse.from(result);
    }


    /** 후기 상세 조회 (loginUserId: 로그인 안 했으면 null) */
    public ReviewDetailResponse getReview(Long reviewId, Long loginUserId) {
        // 1. 후기 찾기 → 없으면 404 REVIEW_NOT_FOUND
        Review review = reviewRepository.findWithUserById(reviewId)
                .orElseThrow(() -> new CustomException(ErrorCode.REVIEW_NOT_FOUND));

        // 2. 내 글인지 계산: 로그인했고 + 작성자 id가 내 id와 같으면 true
        boolean isMine = loginUserId != null && review.isWrittenBy(loginUserId);

        // 3. 응답 모양으로 변환
        return ReviewDetailResponse.of(review, isMine);
    }


    /** 후기 작성 (로그인 필수) */
    @Transactional
    public ReviewDetailResponse createReview(Long loginUserId, ReviewCreateRequest request){
        // 1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 작성자 찾기
        User user =userRepository.findById(loginUserId)
                .orElseThrow(()->new CustomException(ErrorCode.UNAUTHORIZED));

        //3. 장학금 처리
        Scholarship scholarship=null;
        if (request.scholarshipId()!=null){
            scholarship=scholarshipRepository.findById(request.scholarshipId())
                    .orElseThrow(()->new CustomException(ErrorCode.SCHOLARSHIP_NOT_FOUND));
        }else if(request.scholarshipName()==null || request.scholarshipName().isBlank()){
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }

        //4. 2026-08 -> 2026-08-01
        LocalDate appliedDate=YearMonth.parse(request.appliedDate()).atDay(1);

        //5. 후기 엔티티 만들기
        Review review=Review.builder()
                .title(request.title())
                .user(user)
                .scholarship(scholarship)
                .scholarshipName(request.scholarshipName() != null ? request.scholarshipName().trim():null)
                .appliedDate(appliedDate)
                .applicantQualification(request.applicantQualification())
                .receivedAmount(request.receivedAmount())
                .content(request.content())
                .build();

        //6. DB에 저장
        Review saved=reviewRepository.save(review);

        //7. 응답
        return ReviewDetailResponse.of(saved, true);
    }
}