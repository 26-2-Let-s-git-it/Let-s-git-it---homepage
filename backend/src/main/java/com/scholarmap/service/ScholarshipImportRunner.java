package com.scholarmap.service;

import com.scholarmap.external.PublicScholarshipClient;
import com.scholarmap.repository.ScholarshipRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ScholarshipImportRunner implements ApplicationRunner {

    private final ScholarshipRepository scholarshipRepository;
    private final PublicScholarshipClient client;
    private final ScholarshipImportService importService;

    @Override
    public void run(ApplicationArguments args) {
        if (scholarshipRepository.existsByExternalIdIsNotNull()) {
            return;
        }
        if (!client.hasKey()) {
            log.warn("public-data.service-key 설정이 없어 장학금 가져오기를 건너뜁니다.");
            return;
        }
        try {
            int saved = importService.importItems(client.fetchAll());
            log.info("공공데이터 장학금 {}건 저장", saved);
        } catch (Exception e) {
            log.warn("공공데이터 장학금 가져오기 실패: {}", e.getMessage());
        }
    }
}