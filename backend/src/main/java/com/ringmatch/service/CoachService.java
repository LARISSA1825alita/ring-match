package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import com.ringmatch.dto.ProfileDtos.*;
import com.ringmatch.model.CoachProfile;
import com.ringmatch.model.Gym;
import com.ringmatch.model.User;
import com.ringmatch.repository.BoxerRepository;
import com.ringmatch.repository.CoachProfileRepository;
import com.ringmatch.repository.GymRepository;
import com.ringmatch.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Credenciales del entrenador y su gimnasio (RF-21, RF-22). */
@Service
@RequiredArgsConstructor
public class CoachService {
    private final CoachProfileRepository coaches;
    private final GymRepository gyms;
    private final BoxerRepository boxers;
    private final Lookup lookup;

    @Transactional(readOnly = true)
    public CoachDto me(AuthUser au) {
        CoachProfile c = lookup.coachOf(au);
        return Mapper.coach(c, gyms.findByCoachId(c.getId()).orElse(null));
    }

    @Transactional
    public CoachDto updateMe(AuthUser au, CoachProfileRequest r) {
        CoachProfile c = lookup.coachOf(au);
        String license = r.licenseNumber().trim().toUpperCase();
        if (coaches.existsByLicenseNumberIgnoreCaseAndIdNot(license, c.getId())) {
            throw ApiException.conflict("Ese número de licencia ya está registrado.");
        }
        boolean credentialsChanged = !license.equals(c.getLicenseNumber())
                || c.getCommission() == null || !c.getCommission().getId().equals(r.commissionId());
        User u = c.getUser();
        u.setFirstName(r.firstName().trim());
        u.setLastName(r.lastName().trim());
        u.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        c.setLicenseNumber(license);
        c.setAffiliationNumber(r.affiliationNumber().trim());
        c.setCommission(lookup.commissionOrNull(r.commissionId()));
        if (credentialsChanged && c.getLicenseDocument() != null) {
            // Cambiar las credenciales obliga a revisar de nuevo la licencia.
            c.setVerificationStatus(com.ringmatch.model.Enums.VerificationStatus.PENDING);
        }
        return Mapper.coach(c, gyms.findByCoachId(c.getId()).orElse(null));
    }

    @Transactional
    public GymDto saveGym(AuthUser au, GymRequest r) {
        CoachProfile c = lookup.coachOf(au);
        Gym g = gyms.findByCoachId(c.getId()).orElseGet(() -> {
            Gym n = new Gym();
            n.setCoach(c);
            return n;
        });
        g.setName(r.name().trim());
        g.setAddress(r.address());
        g.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        g.setMunicipality(lookup.municipalityOrNull(r.municipalityId()));
        boolean isNew = g.getId() == null;
        gyms.save(g);
        if (isNew) {
            // Los peleadores ya registrados en el roster quedan asociados al nuevo gimnasio.
            c.setGym(g);
            boxers.findByCoachIdAndActiveTrueOrderByLastNameAscFirstNameAsc(c.getId()).stream()
                    .filter(b -> b.getGym() == null)
                    .forEach(b -> b.setGym(g));
        }
        return Mapper.gym(g);
    }

    @Transactional(readOnly = true)
    public List<GymDto> listGyms() {
        return gyms.findAllByOrderByNameAsc().stream().map(Mapper::gym).toList();
    }
}
