package com.ringmatch.repository;

import com.ringmatch.model.CoachProfile;
import com.ringmatch.model.Enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CoachProfileRepository extends JpaRepository<CoachProfile, Long> {
    Optional<CoachProfile> findByUserId(Long userId);

    boolean existsByLicenseNumberIgnoreCaseAndIdNot(String licenseNumber, Long id);

    boolean existsByCommissionId(Long commissionId);

    long countByVerificationStatus(VerificationStatus status);
}
