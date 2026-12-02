package com.ringmatch.repository;

import com.ringmatch.model.Gym;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GymRepository extends JpaRepository<Gym, Long> {
    Optional<Gym> findByCoachId(Long coachId);

    List<Gym> findAllByOrderByNameAsc();

    boolean existsByMunicipalityId(Long municipalityId);
}
