package com.ringmatch.model;

import com.ringmatch.model.Enums.BoutResult;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Pelea programada dentro de un evento (esquina roja vs. esquina azul). */
@Entity
@Table(name = "bouts")
@Getter @Setter @NoArgsConstructor
public class Bout {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Boxer redCorner;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Boxer blueCorner;

    @ManyToOne(fetch = FetchType.LAZY)
    private WeightCategory weightCategory;

    private int rounds = 3;

    private int boutOrder;

    private int compatibilityScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BoutResult result = BoutResult.PENDING;
}
