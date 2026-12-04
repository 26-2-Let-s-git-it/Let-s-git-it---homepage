package com.scholarmap.service;

import com.scholarmap.dto.response.CheckLoginIdResponse;
import com.scholarmap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    public CheckLoginIdResponse checkLoginId(String loginId) {
        boolean available = !userRepository.existsByLoginId(loginId);
        return new CheckLoginIdResponse(loginId, available);
    }
}
