package com.ringmatch.repository;

import com.ringmatch.model.Commission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommissionRepository extends JpaRepository<Commission, Long> {
    boolean existsByAcronymIgnoreCaseAndIdNot(String acronym, Long id);

    boolean existsByStateId(Long stateId);

    List<Commission> findAllByOrderByNameAsc();
}
