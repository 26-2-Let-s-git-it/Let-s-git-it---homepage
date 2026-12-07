package com.scholarmap.controller;

import com.scholarmap.dto.request.SignupRequest;
import com.scholarmap.dto.response.CheckLoginIdResponse;
import com.scholarmap.dto.response.SignupResponse;
import com.scholarmap.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;

@RestController
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/users/check-login-id")
    public CheckLoginIdResponse checkLoginId(@RequestParam String loginId) {
        return userService.checkLoginId(loginId);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public SignupResponse signup(@Valid @RequestBody SignupRequest request) {
        return userService.signup(request);
    }
}