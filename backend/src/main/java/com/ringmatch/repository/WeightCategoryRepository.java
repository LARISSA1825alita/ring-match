package com.ringmatch.repository;

import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.WeightCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WeightCategoryRepository extends JpaRepository<WeightCategory, Long> {
    List<WeightCategory> findByGenderOrderByMinKgAsc(Gender gender);

    List<WeightCategory> findAllByOrderByGenderAscMinKgAsc();
}
