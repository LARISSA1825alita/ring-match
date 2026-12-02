package com.ringmatch.service;

import com.ringmatch.model.Boxer;
import com.ringmatch.model.WeightCategory;
import com.ringmatch.repository.WeightCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** RN-03 / RF-16: asigna la categoría según peso y sexo. */
@Component
@RequiredArgsConstructor
public class CategoryAssigner {
    private final WeightCategoryRepository categories;

    public void assign(Boxer boxer) {
        if (boxer.getCurrentWeightKg() == null || boxer.getGender() == null) {
            boxer.setWeightCategory(null);
            return;
        }
        WeightCategory match = categories.findByGenderOrderByMinKgAsc(boxer.getGender()).stream()
                .filter(c -> c.contains(boxer.getCurrentWeightKg()))
                .findFirst().orElse(null);
        boxer.setWeightCategory(match);
    }
}
