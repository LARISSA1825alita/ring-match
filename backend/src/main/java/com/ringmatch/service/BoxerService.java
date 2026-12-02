package com.ringmatch.service;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.common.ApiException;
import com.ringmatch.dto.ProfileDtos.*;
import com.ringmatch.model.Boxer;
import com.ringmatch.model.CoachProfile;
import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.Gym;
import com.ringmatch.repository.BoutRepository;
import com.ringmatch.repository.BoxerRepository;
import com.ringmatch.repository.GymRepository;
import com.ringmatch.security.AuthUser;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Perfil del boxeador independiente y roster del entrenador (RF-15, RF-16, RF-23 a RF-25). */
@Service
@RequiredArgsConstructor
public class BoxerService {
    public static final int MAX_CSV_ROWS = 200;
    public static final long MAX_CSV_BYTES = 1024 * 1024;
    public static final String CSV_HEADER =
            "nombre,apellidos,fecha_nacimiento,sexo,peso_kg,anios_experiencia,ganadas,perdidas,empates,tutor";

    private final BoxerRepository boxers;
    private final BoutRepository bouts;
    private final GymRepository gyms;
    private final CategoryAssigner categoryAssigner;
    private final Lookup lookup;
    private final Validator validator;

    // ---------- Boxeador independiente ----------
    @Transactional(readOnly = true)
    public BoxerDto me(AuthUser au) {
        return Mapper.boxer(lookup.boxerOf(au));
    }

    @Transactional
    public BoxerDto updateMe(AuthUser au, BoxerProfileRequest r) {
        Boxer b = lookup.boxerOf(au);
        b.setFirstName(r.firstName().trim());
        b.setLastName(r.lastName().trim());
        b.setCurrentWeightKg(r.currentWeightKg());
        b.setGym(lookup.gymOrNull(r.gymId()));
        b.setYearsExperience(r.yearsExperience());
        b.setWins(r.wins());
        b.setLosses(r.losses());
        b.setDraws(r.draws());
        categoryAssigner.assign(b);
        b.getUser().setFirstName(b.getFirstName());
        b.getUser().setLastName(b.getLastName());
        return Mapper.boxer(b);
    }

    // ---------- Roster ----------
    @Transactional(readOnly = true)
    public List<BoxerDto> roster(AuthUser au) {
        CoachProfile coach = lookup.coachOf(au);
        return boxers.findByCoachIdAndActiveTrueOrderByLastNameAscFirstNameAsc(coach.getId())
                .stream().map(Mapper::boxer).toList();
    }

    @Transactional
    public BoxerDto addToRoster(AuthUser au, RosterBoxerRequest r) {
        CoachProfile coach = lookup.coachOf(au);
        Boxer b = new Boxer();
        b.setCoach(coach);
        b.setGym(gyms.findByCoachId(coach.getId()).orElse(null));
        apply(b, r);
        return Mapper.boxer(boxers.save(b));
    }

    @Transactional
    public BoxerDto updateRoster(AuthUser au, Long id, RosterBoxerRequest r) {
        Boxer b = lookup.rosterBoxer(lookup.coachOf(au), id);
        apply(b, r);
        return Mapper.boxer(b);
    }

    @Transactional
    public void removeFromRoster(AuthUser au, Long id) {
        Boxer b = lookup.rosterBoxer(lookup.coachOf(au), id);
        if (bouts.boxerHasPendingBouts(b.getId())) {
            throw ApiException.conflict("No se puede dar de baja: el peleador tiene peleas programadas.");
        }
        b.setActive(false); // baja lógica para conservar el historial de peleas
    }

    private void apply(Boxer b, RosterBoxerRequest r) {
        int age = AgeUtils.age(r.birthDate());
        // RN-02: edad mínima y tutor obligatorio para menores.
        if (age < AgeUtils.MIN_AGE) {
            throw ApiException.badRequest("La edad mínima para registrar a un peleador es de " + AgeUtils.MIN_AGE + " años.");
        }
        boolean minor = age < AgeUtils.ADULT_AGE;
        if (minor && (r.guardianName() == null || r.guardianName().isBlank())) {
            throw ApiException.badRequest("El nombre del tutor es obligatorio para menores de edad.");
        }
        boolean birthChanged = b.getBirthDate() != null && !b.getBirthDate().equals(r.birthDate());
        b.setFirstName(r.firstName().trim());
        b.setLastName(r.lastName().trim());
        b.setBirthDate(r.birthDate());
        b.setGender(r.gender());
        b.setCurrentWeightKg(r.currentWeightKg());
        b.setYearsExperience(r.yearsExperience());
        b.setWins(r.wins());
        b.setLosses(r.losses());
        b.setDraws(r.draws());
        b.setGuardianName(minor ? r.guardianName().trim() : (r.guardianName() == null || r.guardianName().isBlank() ? null : r.guardianName().trim()));
        if (birthChanged && b.getBirthCertificate() != null) {
            // Cambiar la fecha invalida la verificación del acta.
            b.setVerificationStatus(com.ringmatch.model.Enums.VerificationStatus.PENDING);
        }
        categoryAssigner.assign(b);
    }

    // ---------- Carga masiva (RF-24) ----------
    @Transactional
    public BulkResult bulk(AuthUser au, MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("Selecciona un archivo CSV.");
        if (file.getSize() > MAX_CSV_BYTES) throw ApiException.badRequest("El CSV no debe superar 1 MB.");
        CoachProfile coach = lookup.coachOf(au);
        Gym gym = gyms.findByCoachId(coach.getId()).orElse(null);

        List<String> lines;
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            lines = reader.lines().filter(l -> !l.isBlank()).toList();
        } catch (IOException e) {
            throw ApiException.badRequest("No se pudo leer el archivo.");
        }
        if (lines.isEmpty()) throw ApiException.badRequest("El archivo está vacío.");
        int start = lines.get(0).toLowerCase().replace("﻿", "").startsWith("nombre") ? 1 : 0;
        if (lines.size() - start > MAX_CSV_ROWS) {
            throw ApiException.badRequest("El CSV no debe tener más de " + MAX_CSV_ROWS + " filas.");
        }

        List<BulkError> errors = new ArrayList<>();
        int created = 0;
        for (int i = start; i < lines.size(); i++) {
            int rowNumber = i + 1;
            try {
                RosterBoxerRequest r = parseRow(lines.get(i));
                Set<ConstraintViolation<RosterBoxerRequest>> v = validator.validate(r);
                if (!v.isEmpty()) {
                    errors.add(new BulkError(rowNumber, v.iterator().next().getMessage()));
                    continue;
                }
                Boxer b = new Boxer();
                b.setCoach(coach);
                b.setGym(gym);
                apply(b, r);
                boxers.save(b);
                created++;
            } catch (ApiException e) {
                errors.add(new BulkError(rowNumber, e.getMessage()));
            } catch (IllegalArgumentException | DateTimeParseException e) {
                errors.add(new BulkError(rowNumber, "Formato inválido: " + e.getMessage()));
            }
        }
        return new BulkResult(created, errors);
    }

    static RosterBoxerRequest parseRow(String line) {
        String sep = line.contains(";") && !line.contains(",") ? ";" : ",";
        String[] c = line.split(sep, -1);
        if (c.length < 9) {
            throw new IllegalArgumentException("se esperaban al menos 9 columnas y hay " + c.length);
        }
        for (int i = 0; i < c.length; i++) c[i] = c[i].trim().replaceAll("^\"|\"$", "");
        Gender gender = switch (c[3].toUpperCase()) {
            case "M", "H", "MALE", "HOMBRE", "MASCULINO" -> Gender.MALE;
            case "F", "FEMALE", "MUJER", "FEMENINO" -> Gender.FEMALE;
            default -> throw new IllegalArgumentException("sexo debe ser M o F");
        };
        return new RosterBoxerRequest(c[0], c[1], LocalDate.parse(c[2]), gender,
                Double.parseDouble(c[4]), Integer.parseInt(c[5]), Integer.parseInt(c[6]),
                Integer.parseInt(c[7]), Integer.parseInt(c[8]), c.length > 9 ? c[9] : null);
    }
}
