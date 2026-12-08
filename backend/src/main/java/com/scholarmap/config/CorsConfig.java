package com.scholarmap.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class CorsConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        // 요청을 허용할 프론트 주소
        config.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "https://scholarmap-letsgitit.netlify.app"
        ));
        // 허용할 요청 방식 (OPTIONS는 브라우저의 사전 확인 요청)
        config.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE", "OPTIONS"));
        // 프론트가 보내는 헤더
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        // 사전 확인 결과를 1시간 동안 기억 (매번 묻지 않게)
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);   // 모든 API 주소에 적용
        return source;
    }
}