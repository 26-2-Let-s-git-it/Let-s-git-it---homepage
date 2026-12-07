package com.scholarmap.external;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PublicScholarshipResponse(
        @JsonProperty("data") List<PublicScholarshipItem> data
) {
}