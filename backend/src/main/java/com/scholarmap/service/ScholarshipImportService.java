package com.scholarmap.service;

import com.scholarmap.entity.Scholarship;
import com.scholarmap.external.PublicScholarshipItem;
import com.scholarmap.external.PublicScholarshipMapper;
import com.scholarmap.repository.ScholarshipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ScholarshipImportService {

    private final ScholarshipRepository scholarshipRepository;

    @Transactional
    public int importItems(List<PublicScholarshipItem> items) {
        int saved = 0;
        for (PublicScholarshipItem item : items) {
            if (item.name() == null || item.name().isBlank()) {
                continue;
            }
            Scholarship scholarship = PublicScholarshipMapper.toScholarship(item);
            String externalId = scholarship.getExternalId();
            if (externalId != null && scholarshipRepository.existsByExternalId(externalId)) {
                continue;
            }
            scholarshipRepository.save(scholarship);
            saved++;
        }
        return saved;
    }
}
