package com.scholarmap.service;

import com.scholarmap.dto.request.CommentCreateRequest;
import com.scholarmap.dto.request.CommentUpdateRequest;
import com.scholarmap.dto.response.CommentListResponse;
import com.scholarmap.dto.response.CommentResponse;
import com.scholarmap.entity.Comment;
import com.scholarmap.entity.Review;
import com.scholarmap.entity.User;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.CommentRepository;
import com.scholarmap.repository.ReviewRepository;
import com.scholarmap.repository.UserRepository;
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
    private final UserRepository userRepository;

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


    /** 댓글 작성 */
    @Transactional
    public CommentResponse createComment(Long reviewId, Long loginUserId, CommentCreateRequest request){
        //1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 댓글을 달 후기 찾기
        Review review=reviewRepository.findById(reviewId)
                .orElseThrow(()->new CustomException(ErrorCode.REVIEW_NOT_FOUND));

        //3. 작성자 찾기
        User user = userRepository.findById(loginUserId)
                .orElseThrow(()->new CustomException(ErrorCode.UNAUTHORIZED));

        //4. 댓글 만들기
        Comment comment =Comment.builder()
                .review(review)
                .user(user)
                .content(request.content())
                .build();

        //5. DB에 저장
        Comment saved=commentRepository.save(comment);

        //6. 응답
        return CommentResponse.of(saved, true);
    }


    /** 댓글 수정 */
    @Transactional
    public CommentResponse updateComment(Long commentId, Long loginUserId, CommentUpdateRequest request){
        //1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 댓글 찾기
        Comment comment=commentRepository.findWithUserById(commentId)
                .orElseThrow(()->new CustomException(ErrorCode.COMMENT_NOT_FOUND));

        //3. 본인 댓글인지 확인
        if (!comment.isWrittenBy(loginUserId)){
            throw new CustomException(ErrorCode.FORBIDDEN);
        }

        //4. 내용 바꾸기
        comment.update(request.content());

        //5. 지금 바로 DB에 반영
        commentRepository.flush();

        //6. 응답
        return CommentResponse.of(comment, true);
    }


    /** 댓글 삭제 */
    @Transactional
    public void deleteComment(Long commentId, Long loginUserId){
        //1. 로그인 확인
        if (loginUserId==null){
            throw new CustomException(ErrorCode.UNAUTHORIZED);
        }

        //2. 댓글 찾기
        Comment comment=commentRepository.findById(commentId)
                .orElseThrow(()->new CustomException(ErrorCode.COMMENT_NOT_FOUND));

        //3. 본인 댓글인지 확인
        if (!comment.isWrittenBy(loginUserId)){
            throw new CustomException(ErrorCode.FORBIDDEN);
        }

        //4. 삭제
        commentRepository.delete(comment);
    }
}