package com.scholarmap.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * ⚠️ 개발용 임시 로그인 필터 ⚠️
 * 헤더 "X-Debug-User-Id: 1" 을 보내면 1번 사용자로 로그인한 것처럼 처리한다.
 * TODO: JwtAuthenticationFilter 완성 후 반드시 삭제 (배포 금지)
 */
public class DevFakeAuthFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String userId = request.getHeader("X-Debug-User-Id");

        if (userId != null && !userId.isBlank()) {
            try {
                Long id = Long.parseLong(userId.trim());
                // "이 요청은 id번 사용자가 보낸 것"이라고 Spring Security에 기록
                var authentication = new UsernamePasswordAuthenticationToken(id, null, List.of());
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (NumberFormatException ignored) {
                // 숫자가 아니면 로그인 안 한 것으로 처리
            }
        }

        filterChain.doFilter(request, response);   // 다음 단계로 요청 넘기기
    }
}