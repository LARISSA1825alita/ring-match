package com.ringmatch.repository;

import com.ringmatch.model.Enums.Role;
import com.ringmatch.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);

    @Query("""
            select u from User u
            where (:role is null or u.role = :role)
              and (:q is null or lower(concat(u.firstName, ' ', u.lastName, ' ', u.email)) like lower(concat('%', :q, '%')))
            order by u.createdAt desc
            """)
    Page<User> search(@Param("role") Role role, @Param("q") String q, Pageable pageable);
}
