package com.scholarmap.service;

import com.scholarmap.dto.request.SignupRequest;
import com.scholarmap.dto.response.CheckLoginIdResponse;
import com.scholarmap.dto.response.SignupResponse;
import com.scholarmap.entity.User;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.UserRepository;
import lombok.Rcurl -X POST http://localhost:8080/users -H "Content-Type: application/json" -d '{"loginId":"scholar01","password":"password123!","nickname":"scholar"}'equiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public CheckLoginIdResponse checkLoginId(String loginId) {
        boolean available = !userRepository.existsByLoginId(loginId);
        return new CheckLoginIdResponse(loginId, available);
    }

    @Transactional
    public SignupResponse signup(SignupRequest request) {
        if (isBlank(request.loginId()) || isBlank(request.password()) || isBlank(request.nickname())) {
            throw new CustomException(ErrorCode.INVALID_INPUT);
        }
        if (userRepository.existsByLoginId(request.loginId())) {
            throw new CustomException(ErrorCode.DUPLICATE_LOGIN_ID);
        }

        User user = User.builder()
                .loginId(request.loginId())
                .passwordHash(passwordEncoder.encode(request.password()))
                .nickname(request.nickname())
                .university(request.university())
                .major(request.major())
                .build();
        User saved = userRepository.save(user);

        return new SignupResponse(saved.getId(), saved.getLoginId(), saved.getNickname(),
                saved.getUniversity(), saved.getMajor());
    }

    private boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
