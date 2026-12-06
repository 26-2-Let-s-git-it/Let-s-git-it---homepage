package com.scholarmap.repository;
import java.util.Optional;

import com.scholarmap.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByLoginId(String loginId);
    Optional<User> findByLoginId(String loginId);
}
