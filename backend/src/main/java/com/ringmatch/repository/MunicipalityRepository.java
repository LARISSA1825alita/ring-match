package com.ringmatch.repository;

import com.ringmatch.model.Municipality;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MunicipalityRepository extends JpaRepository<Municipality, Long> {
    List<Municipality> findByStateIdOrderByNameAsc(Long stateId);

    List<Municipality> findAllByOrderByNameAsc();

    boolean existsByStateId(Long stateId);
}
