package com.ringmatch.model;

import com.ringmatch.model.Enums.Gender;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "weight_categories")
@Getter @Setter @NoArgsConstructor
public class WeightCategory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Gender gender;

    /** Límite inferior exclusivo (kg). */
    @Column(nullable = false)
    private double minKg;

    /** Límite superior inclusivo (kg). */
    @Column(nullable = false)
    private double maxKg;

    public WeightCategory(String name, Gender gender, double minKg, double maxKg) {
        this.name = name;
        this.gender = gender;
        this.minKg = minKg;
        this.maxKg = maxKg;
    }

    public boolean contains(double weightKg) {
        return weightKg > minKg && weightKg <= maxKg;
    }
}
