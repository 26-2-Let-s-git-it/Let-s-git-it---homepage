package com.scholarmap.repository;

import com.scholarmap.entity.Scholarship;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScholarshipRepository extends JpaRepository<Scholarship, Long> {

    boolean existsByExternalId(String externalId);

    boolean existsByExternalIdIsNotNull();
}
