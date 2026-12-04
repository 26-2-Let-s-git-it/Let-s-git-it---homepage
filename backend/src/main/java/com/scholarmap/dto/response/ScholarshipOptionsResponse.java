package com.scholarmap.dto.response;

import java.util.List;

public record ScholarshipOptionsResponse(List<Item> items) {

    public record Item(
            Long id,
            String name
    ) {
    }
}
