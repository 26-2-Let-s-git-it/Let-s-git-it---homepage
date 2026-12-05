package com.scholarmap.repository;

import com.scholarmap.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @Query("""
            select c from Comment c
            join fetch c.user
            where c.review.id= :reviewId
            order by c.id asc
            """)
    List<Comment> findAllWithUserByReviewId(@Param("reviewId") Long reviewId);
}