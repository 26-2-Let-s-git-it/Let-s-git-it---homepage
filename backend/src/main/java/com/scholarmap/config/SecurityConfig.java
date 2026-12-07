package com.scholarmap.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;   // ← 추가

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll()); // TODO: JWT 붙이면 수정

        // ⚠️ 개발용 임시 로그인 필터 (JwtAuthenticationFilter 완성 후 삭제)
        http.addFilterBefore(new DevFakeAuthFilter(), UsernamePasswordAuthenticationFilter.class);   // ← 추가

        return http.build();
    }
}