package com.ringmatch.model;

import com.ringmatch.model.Enums.VerificationStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "coach_profiles")
@Getter @Setter @NoArgsConstructor
public class CoachProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(unique = true)
    private User user;

    @Column(unique = true, length = 40)
    private String licenseNumber;

    @Column(length = 40)
    private String affiliationNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    private Commission commission;

    @OneToOne(fetch = FetchType.LAZY)
    private StoredDocument licenseDocument;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @OneToOne(mappedBy = "coach", fetch = FetchType.LAZY)
    private Gym gym;
}
