package com.enterprise.ai.user.repository;

import com.enterprise.ai.user.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<AppUser, UUID> {

    @Override
    Optional<AppUser> findById(UUID uuid);

    Optional<AppUser> findByEmail(String email);

    boolean existsByEmail(String email);
}
