package com.scholarmap.service;

import com.scholarmap.dto.response.BookmarkResponse;
import com.scholarmap.entity.Bookmark;
import com.scholarmap.entity.Scholarship;
import com.scholarmap.entity.User;
import com.scholarmap.exception.CustomException;
import com.scholarmap.exception.ErrorCode;
import com.scholarmap.repository.BookmarkRepository;
import com.scholarmap.repository.ScholarshipRepository;
import com.scholarmap.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookmarkService {

    private final BookmarkRepository bookmarkRepository;
    private final ScholarshipRepository scholarshipRepository;
    private final UserRepository userRepository;

    @Transactional
    public BookmarkResponse add(Long userId, Long scholarshipId) {
        Scholarship scholarship = scholarshipRepository.findById(scholarshipId)
                .orElseThrow(() -> new CustomException(ErrorCode.SCHOLARSHIP_NOT_FOUND));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.UNAUTHORIZED));
        if (bookmarkRepository.existsByUserIdAndScholarshipId(userId, scholarshipId)) {
            throw new CustomException(ErrorCode.ALREADY_BOOKMARKED);
        }
        bookmarkRepository.save(Bookmark.builder().user(user).scholarship(scholarship).build());
        return new BookmarkResponse(scholarship.getId(), scholarship.getName(), true);
    }

    @Transactional
    public void remove(Long userId, Long scholarshipId) {
        Bookmark bookmark = bookmarkRepository.findByUserIdAndScholarshipId(userId, scholarshipId)
                .orElseThrow(() -> new CustomException(ErrorCode.BOOKMARK_NOT_FOUND));
        bookmarkRepository.delete(bookmark);
    }
}
