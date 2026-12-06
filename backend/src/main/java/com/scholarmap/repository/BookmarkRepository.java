package com.scholarmap.repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

import com.scholarmap.entity.Bookmark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookmarkRepository extends JpaRepository<Bookmark, Long> {

    boolean existsByUserIdAndScholarshipId(Long userId, Long scholarshipId);

    Optional<Bookmark> findByUserIdAndScholarshipId(Long userId, Long scholarshipId);

    @Query("select b.scholarship.id from Bookmark b where b.user.id = :userId")
    List<Long> findScholarshipIdsByUserId(@Param("userId") Long userId);
}
