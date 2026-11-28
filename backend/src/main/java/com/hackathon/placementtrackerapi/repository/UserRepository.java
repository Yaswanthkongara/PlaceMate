package com.hackathon.placementtrackerapi.repository;

import com.hackathon.placementtrackerapi.model.Role;
import com.hackathon.placementtrackerapi.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    Optional<User> findFirstByRoleOrderByIdAsc(Role role);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findTopByRoleOrderByIdAsc(Role role);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);
}
