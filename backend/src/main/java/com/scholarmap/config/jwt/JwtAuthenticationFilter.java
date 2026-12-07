package com.scholarmap.config.jwt;

import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * 요청마다 Authorization 헤더의 JWT를 검사해서 로그인한 사용자를 기록하는 필터
 * - 헤더 없음: 로그인 안 한 상태로 통과
 * - 토큰 정상: principal에 userId(Long)를 넣고 통과
 * - 토큰 이상: 401 { code, message } 바로 응답
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;

    public JwtAuthenticationFilter(JwtProvider jwtProvider) {
        this.jwtProvider = jwtProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);

        try {
            // 헤더가 없으면 null, 있으면 검사해서 userId (이상하면 예외)
            Long userId = jwtProvider.getUserIdOrNull(authorization);

            if (userId != null) {
                // "이 요청은 userId번 사용자가 보낸 것"이라고 Spring Security에 기록
                var authentication = new UsernamePasswordAuthenticationToken(userId, null, List.of());
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (CustomException e) {
            // 토큰이 만료됐거나 위조됨 → Controller까지 가지 않고 바로 에러 응답
            writeError(response, e.getErrorCode());
            return;
        }

        filterChain.doFilter(request, response);   // 다음 단계로 요청 넘기기
    }

    /** 우리 에러 형식 { "code": ..., "message": ... } 로 응답 */
    private void writeError(HttpServletResponse response, ErrorCode errorCode) throws IOException {
        response.setStatus(errorCode.getStatus().value());
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(
                "{\"code\":\"" + errorCode.name() + "\",\"message\":\"" + errorCode.getMessage() + "\"}"
        );
    }
}