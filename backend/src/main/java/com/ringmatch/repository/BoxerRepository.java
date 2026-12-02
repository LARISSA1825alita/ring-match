package com.ringmatch.repository;

import com.ringmatch.model.Boxer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BoxerRepository extends JpaRepository<Boxer, Long> {
    Optional<Boxer> findByUserId(Long userId);

    List<Boxer> findByCoachIdAndActiveTrueOrderByLastNameAscFirstNameAsc(Long coachId);

    boolean existsByWeightCategoryId(Long weightCategoryId);

    boolean existsByGymId(Long gymId);

    long countByActiveTrue();
}
