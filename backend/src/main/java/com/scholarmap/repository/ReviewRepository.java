package com.scholarmap.repository;

import java.util.Optional;
import com.scholarmap.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long>{

    @Query(
            value = """
            select r from Review r
            where (:scholarshipId is null or r.scholarship.id = :scholarshipId)
              and (:keyword is null
                   or r.title like concat('%', :keyword, '%')
                   or r.scholarshipName like concat('%', :keyword, '%')
                   or r.content like concat('%', :keyword, '%'))
            order by r.id desc
            """,
            countQuery = """
            select count(r) from Review r
            where (:scholarshipId is null or r.scholarship.id = :scholarshipId)
              and (:keyword is null
                   or r.title like concat('%', :keyword, '%')
                   or r.scholarshipName like concat('%', :keyword, '%')
                   or r.content like concat('%', :keyword, '%'))
            """
    )
    Page<Review> search(@Param("keyword") String keyword,
                        @Param("scholarshipId") Long scholarshipId,
                        Pageable pageable);

    @Query("select r from Review r join fetch r.user where r.id=:id")
    Optional<Review> findWithUserById(@Param("id") Long id);
}