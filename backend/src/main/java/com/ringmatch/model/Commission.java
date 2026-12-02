package com.ringmatch.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "commissions")
@Getter @Setter @NoArgsConstructor
public class Commission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, unique = true, length = 20)
    private String acronym;

    @ManyToOne(fetch = FetchType.LAZY)
    private State state;

    public Commission(String name, String acronym, State state) {
        this.name = name;
        this.acronym = acronym;
        this.state = state;
    }
}
