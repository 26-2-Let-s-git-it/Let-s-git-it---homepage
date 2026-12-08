package com.scholarmap.external;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;

@Component
public class PublicScholarshipClient {

    private static final String BASE_URL = "https://api.odcloud.kr/api";
    private static final String PATH = "/15028252/v1/uddi:5f7d9941-264f-4e3b-be06-94e9e863a54e";
    private static final int PER_PAGE = 100;

    private final RestClient restClient = RestClient.create();
    private final String serviceKey;

    public PublicScholarshipClient(@Value("${public-data.service-key:}") String serviceKey) {
        this.serviceKey = serviceKey;
    }

    public boolean hasKey() {
        return serviceKey != null && !serviceKey.isBlank();
    }

    public List<PublicScholarshipItem> fetchAll() {
        List<PublicScholarshipItem> all = new ArrayList<>();
        int page = 1;
        while (true) {
            List<PublicScholarshipItem> items = fetchPage(page);
            all.addAll(items);
            if (items.size() < PER_PAGE) {
                break;
            }
            page++;
        }
        return all;
    }

    private List<PublicScholarshipItem> fetchPage(int page) {
        URI uri = URI.create(BASE_URL + PATH + "?page=" + page + "&perPage=" + PER_PAGE + "&serviceKey=" + serviceKey);
        PublicScholarshipResponse response = restClient.get()
                .uri(uri)
                .retrieve()
                .body(PublicScholarshipResponse.class);
        if (response == null || response.data() == null) {
            return List.of();
        }
        return response.data();
    }
}
