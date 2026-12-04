package com.scholarmap.controller;

import com.scholarmap.config.jwt.JwtProvider;
import com.scholarmap.dto.response.BookmarkResponse;
import com.scholarmap.service.BookmarkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class BookmarkController {

    private final BookmarkService bookmarkService;
    private final JwtProvider jwtProvider;

    @PostMapping("/users/me/bookmarks/{scholarshipId}")
    @ResponseStatus(HttpStatus.CREATED)
    public BookmarkResponse add(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long scholarshipId) {
        Long userId = jwtProvider.getUserId(authorization);
        return bookmarkService.add(userId, scholarshipId);
    }

    @DeleteMapping("/users/me/bookmarks/{scholarshipId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long scholarshipId) {
        Long userId = jwtProvider.getUserId(authorization);
        bookmarkService.remove(userId, scholarshipId);
    }
}
