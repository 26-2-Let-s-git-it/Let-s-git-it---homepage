package com.scholarmap.repository;

import com.scholarmap.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;


public interface CommentRepository extends JpaRepository<Comment, Long> {

    @Query("""
            select c from Comment c
            join fetch c.user
            where c.review.id= :reviewId
            order by c.id asc
            """)
    List<Comment> findAllWithUserByReviewId(@Param("reviewId") Long reviewId);

    /** 댓글 하나 + 작성자를 한 번에 조회 */
    @Query("select c from Comment c join fetch c.user where c.id = :id")
    Optional<Comment> findWithUserById(@Param("id") Long id);

    /** 특정 후기의 댓글을 한 번에 전부 삭제 */
    @Modifying
    @Query("delete from Comment c where c.review.id= :reviewId")
    void deleteAllByReviewId(@Param("reviewId") Long reviewId);
}