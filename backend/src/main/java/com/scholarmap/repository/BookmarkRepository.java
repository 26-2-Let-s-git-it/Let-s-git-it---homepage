package com.scholarmap.repository;

import com.scholarmap.entity.Bookmark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BookmarkRepository extends JpaRepository<Bookmark, Long> {

    boolean existsByUserIdAndScholarshipId(Long userId, Long scholarshipId);

    Optional<Bookmark> findByUserIdAndScholarshipId(Long userId, Long scholarshipId);
}
