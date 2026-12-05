package com.scholarmap.service;

import com.scholarmap.dto.response.CommentListResponse;
import com.scholarmap.dto.response.CommentResponse;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.CommentRepository;
import com.scholarmap.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class CommentService{

    private final CommentRepository commentRepository;
    private final ReviewRepository reviewRepository;

    /** 후기의 댓글 목록 조회 */
    public CommentListResponse getComments(Long reviewId, Long loginUserId){
        //1. 후기가 있는지 확인
        if (!reviewRepository.existsById(reviewId)){
            throw new CustomException(ErrorCode.REVIEW_NOT_FOUND);
        }

        //2. 댓글 조회
        List<CommentResponse> items=commentRepository.findAllWithUserByReviewId(reviewId)
                .stream()
                .map(comment -> CommentResponse.of(
                        comment,
                        loginUserId != null && comment.isWrittenBy(loginUserId)
                ))
                .toList();

        //3. items로 감싸서 반환
        return new CommentListResponse(items);
    }
}