package com.ringmatch.service;

import com.ringmatch.dto.AuthDtos.UserDto;
import com.ringmatch.dto.CatalogDtos.*;
import com.ringmatch.dto.DocumentDtos.DocumentDto;
import com.ringmatch.dto.EventDtos.*;
import com.ringmatch.dto.ProfileDtos.*;
import com.ringmatch.model.*;

/** Conversión de entidades a DTOs. */
public final class Mapper {
    private Mapper() {}

    public static UserDto user(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(),
                u.getRole(), u.isActive(), u.getCreatedAt());
    }

    public static WeightCategoryDto category(WeightCategory c) {
        return new WeightCategoryDto(c.getId(), c.getName(), c.getGender(), c.getMinKg(), c.getMaxKg());
    }

    public static CommissionDto commission(Commission c) {
        State s = c.getState();
        return new CommissionDto(c.getId(), c.getName(), c.getAcronym(), s == null ? null : s.getId(),
                s == null ? null : s.getName());
    }

    public static StateDto state(State s) {
        return new StateDto(s.getId(), s.getName(), s.getCode());
    }

    public static MunicipalityDto municipality(Municipality m) {
        return new MunicipalityDto(m.getId(), m.getName(), m.getState().getId(), m.getState().getName());
    }

    public static DocumentTypeDto documentType(DocumentType d) {
        return new DocumentTypeDto(d.getId(), d.getCode(), d.getName(), d.getDescription());
    }

    public static DocumentSummary docSummary(StoredDocument d) {
        if (d == null) return null;
        return new DocumentSummary(d.getId(), d.getOriginalName(), d.getStatus(), d.getReviewNotes(), d.getUploadedAt());
    }

    public static DocumentDto document(StoredDocument d) {
        Boxer b = d.getBoxer();
        CoachProfile c = d.getCoach();
        String kind = b != null ? "BOXER" : "COACH";
        String name = b != null ? b.getFullName() : (c != null ? c.getUser().getFullName() : "—");
        return new DocumentDto(d.getId(), d.getDocumentType().getCode(), d.getDocumentType().getName(),
                d.getOriginalName(), d.getContentType(), d.getSizeBytes(), d.getStatus(), d.getReviewNotes(),
                d.getUploadedAt(), d.getReviewedAt(), d.getUploadedBy().getFullName(), kind, name,
                b != null ? b.getBirthDate() : null, b != null ? b.getAge() : null,
                c != null ? c.getLicenseNumber() : null);
    }

    public static GymDto gym(Gym g) {
        if (g == null) return null;
        Municipality m = g.getMunicipality();
        return new GymDto(g.getId(), g.getName(), g.getAddress(), g.getPhone(),
                m == null ? null : m.getId(), m == null ? null : m.getName(),
                m == null ? null : m.getState().getId(), m == null ? null : m.getState().getName(),
                g.getCoach().getUser().getFullName());
    }

    public static CoachDto coach(CoachProfile c, Gym gym) {
        Commission com = c.getCommission();
        return new CoachDto(c.getId(), user(c.getUser()), c.getLicenseNumber(), c.getAffiliationNumber(),
                com == null ? null : com.getId(), com == null ? null : com.getName(), c.getVerificationStatus(),
                docSummary(c.getLicenseDocument()), gym(gym));
    }

    public static BoxerDto boxer(Boxer b) {
        WeightCategory wc = b.getWeightCategory();
        Gym g = b.getGym();
        CoachProfile c = b.getCoach();
        return new BoxerDto(b.getId(), b.getFirstName(), b.getLastName(), b.getFullName(), b.getBirthDate(),
                b.getAge(), b.isMinor(), b.getGender(), b.getCurrentWeightKg(),
                wc == null ? null : wc.getId(), wc == null ? null : wc.getName(),
                b.getYearsExperience(), b.getWins(), b.getLosses(), b.getDraws(), b.getGuardianName(),
                b.getVerificationStatus(), g == null ? null : g.getId(), g == null ? null : g.getName(),
                c == null ? null : c.getId(), c == null ? null : c.getUser().getFullName(),
                b.getUser() != null, docSummary(b.getBirthCertificate()));
    }

    public static BoxerCard card(Boxer b) {
        WeightCategory wc = b.getWeightCategory();
        return new BoxerCard(b.getId(), b.getFullName(), b.getAge(), b.isMinor(), b.getGender(),
                b.getCurrentWeightKg(), wc == null ? null : wc.getName(), b.getYearsExperience(),
                b.getWins(), b.getLosses(), b.getDraws(), b.getGym() == null ? null : b.getGym().getName());
    }

    public static BoutDto bout(Bout b) {
        return new BoutDto(b.getId(), b.getEvent().getId(), b.getBoutOrder(), b.getRounds(),
                b.getWeightCategory() == null ? null : b.getWeightCategory().getName(),
                card(b.getRedCorner()), card(b.getBlueCorner()), b.getResult(), b.getCompatibilityScore());
    }
}
