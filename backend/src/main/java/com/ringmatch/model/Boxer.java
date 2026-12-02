package com.ringmatch.model;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.Enums.VerificationStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/**
 * Peleador. Puede pertenecer a un usuario (registro independiente, mayor de edad)
 * o a un entrenador (roster, mayor o menor de edad).
 */
@Entity
@Table(name = "boxers")
@Getter @Setter @NoArgsConstructor
public class Boxer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Cuenta propia del boxeador (solo registro independiente). */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(unique = true)
    private User user;

    /** Entrenador responsable (solo roster). */
    @ManyToOne(fetch = FetchType.LAZY)
    private CoachProfile coach;

    @ManyToOne(fetch = FetchType.LAZY)
    private Gym gym;

    @Column(nullable = false, length = 80)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @Column(nullable = false)
    private LocalDate birthDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Gender gender;

    private Double currentWeightKg;

    @ManyToOne(fetch = FetchType.LAZY)
    private WeightCategory weightCategory;

    private int yearsExperience;
    private int wins;
    private int losses;
    private int draws;

    /** Obligatorio para menores de edad. */
    @Column(length = 150)
    private String guardianName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @OneToOne(fetch = FetchType.LAZY)
    private StoredDocument birthCertificate;

    @Column(nullable = false)
    private boolean active = true;

    public String getFullName() {
        return firstName + " " + lastName;
    }

    public int getAge() {
        return AgeUtils.age(birthDate);
    }

    public boolean isMinor() {
        return getAge() < AgeUtils.ADULT_AGE;
    }

    public int getTotalBouts() {
        return wins + losses + draws;
    }
}
