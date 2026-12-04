package com.scholarmap.controller;

import com.scholarmap.dto.response.CheckLoginIdResponse;
import com.scholarmap.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/users/check-login-id")
    public CheckLoginIdResponse checkLoginId(@RequestParam String loginId) {
        return userService.checkLoginId(loginId);
    }
}