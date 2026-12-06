package com.scholarmap.service;

import com.scholarmap.common.PageResponse;
import com.scholarmap.dto.request.ReviewCreateRequest;
import com.scholarmap.dto.request.ReviewUpdateRequest;
import com.scholarmap.dto.response.ReviewDetailResponse;
import com.scholarmap.dto.response.ReviewSummaryResponse;
import com.scholarmap.entity.Review;
import com.scholarmap.entity.Scholarship;
import com.scholarmap.entity.User;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.CommentRepository;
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
    private final CommentRepository commentRepository;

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
        LocalDate appliedDate=toAppliedDate(request.appliedDate());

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


    /** 후기 수정 */
    @Transactional
    public ReviewDetailResponse updateReview(Long reviewId, Long loginUserId, ReviewUpdateRequest request) {
        //1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 후기 찾기
        Review review=reviewRepository.findWithUserById(reviewId)
                .orElseThrow(()->new CustomException(ErrorCode.REVIEW_NOT_FOUND));

        //3 본인 글인지 확인
        if (!review.isWrittenBy(loginUserId)){
            throw new CustomException(ErrorCode.FORBIDDEN);
        }

        //4. 보낸 값이 "빈 문자열"이면 거부
        rejectIfBlank(request.title());
        rejectIfBlank(request.content());

        //5. 장학금 변경
        if (request.scholarshipId() != null){
            Scholarship scholarship =scholarshipRepository.findById(request.scholarshipId())
                    .orElseThrow(()->new CustomException(ErrorCode.SCHOLARSHIP_NOT_FOUND));
            review.changeScholarship(scholarship);
        }else if (request.scholarshipName() != null){
            rejectIfBlank(request.scholarshipName());
            review.changeToCustomScholarship(request.scholarshipName().trim());
        }

        review.update(
                request.title(),
                request.content(),
                toAppliedDate(request.appliedDate()),
                request.applicantQualification(),
                request.receivedAmount()
        );

        reviewRepository.flush();

        return ReviewDetailResponse.of(review,true);
    }


    /** 후기 삭제 */
    @Transactional
    public void deleteReview(Long reviewId, Long loginUserId){
        //1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 후기 찾기
        Review review=reviewRepository.findById(reviewId)
                .orElseThrow(()->new CustomException(ErrorCode.REVIEW_NOT_FOUND));

        //3. 본인 글인지 확인
        if (!review.isWrittenBy(loginUserId)){
            throw new CustomException(ErrorCode.FORBIDDEN);
        }

        //4. 이 후기에 달린 댓글을 먼저 전부 삭제
        commentRepository.deleteAllByReviewId(reviewId);

        //5. 그다음 후기 삭제
        reviewRepository.delete(review);
    }



    /** 값이 공백이면 INVALIDE_INPUT (null은 통과)*/
    private void rejectIfBlank(String value){
        if(value !=null && value.isBlank()){
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }
    }

    /** "2026-08" -> 2026-08-01 */
    private LocalDate toAppliedDate(String yearMonth){
        return (yearMonth == null) ? null : YearMonth.parse(yearMonth).atDay(1);
    }



}