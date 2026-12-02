package com.ringmatch.service;

import com.ringmatch.model.Boxer;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Reglas de emparejamiento justo (RN-07 a RN-12). Clase pura, sin dependencias de Spring,
 * para poder probarla de forma aislada.
 */
public final class MatchRules {
    public static final double MAX_WEIGHT_DIFF_KG = 3.0;
    public static final int MAX_MINOR_AGE_DIFF = 2;
    public static final int ADULT_AGE_WARNING_DIFF = 10;
    public static final int MAX_BOUTS_DIFF = 10;
    public static final int EXPERIENCE_WARNING_DIFF = 3;

    private MatchRules() {}

    public record Evaluation(boolean allowed, List<String> violations, List<String> warnings, int score,
                             double weightDiffKg, int ageDiff, int boutsDiff, int experienceDiff) {}

    public static Evaluation evaluate(Boxer a, Boxer b) {
        List<String> violations = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        if (Objects.equals(a.getId(), b.getId())) {
            violations.add("Un peleador no puede enfrentarse a sí mismo.");
        }
        if (a.getGender() != b.getGender()) {
            violations.add("RN-07: los peleadores deben ser del mismo sexo.");
        }
        if (a.getWeightCategory() == null || b.getWeightCategory() == null) {
            violations.add("RN-07: ambos peleadores deben tener categoría de peso asignada.");
        } else if (!Objects.equals(a.getWeightCategory().getId(), b.getWeightCategory().getId())) {
            violations.add("RN-07: los peleadores deben ser de la misma categoría de peso.");
        }

        double weightDiff = 0;
        if (a.getCurrentWeightKg() == null || b.getCurrentWeightKg() == null) {
            violations.add("RN-08: ambos peleadores deben tener peso registrado.");
        } else {
            weightDiff = Math.round(Math.abs(a.getCurrentWeightKg() - b.getCurrentWeightKg()) * 10) / 10.0;
            if (weightDiff > MAX_WEIGHT_DIFF_KG) {
                violations.add("RN-08: la diferencia de peso (" + weightDiff + " kg) supera " + MAX_WEIGHT_DIFF_KG + " kg.");
            }
        }

        int ageDiff = Math.abs(a.getAge() - b.getAge());
        if (a.isMinor() != b.isMinor()) {
            violations.add("RN-09: no se puede emparejar a un menor de edad con un adulto.");
        } else if (a.isMinor() && ageDiff > MAX_MINOR_AGE_DIFF) {
            violations.add("RN-09: entre menores la diferencia de edad máxima es de " + MAX_MINOR_AGE_DIFF + " años.");
        } else if (!a.isMinor() && ageDiff > ADULT_AGE_WARNING_DIFF) {
            warnings.add("Diferencia de edad de " + ageDiff + " años.");
        }

        int boutsDiff = Math.abs(a.getTotalBouts() - b.getTotalBouts());
        if (boutsDiff > MAX_BOUTS_DIFF) {
            violations.add("RN-10: la diferencia de peleas disputadas (" + boutsDiff + ") supera " + MAX_BOUTS_DIFF + ".");
        }
        int expDiff = Math.abs(a.getYearsExperience() - b.getYearsExperience());
        if (expDiff > EXPERIENCE_WARNING_DIFF) {
            warnings.add("Diferencia de experiencia de " + expDiff + " años.");
        }

        int score = score(weightDiff, boutsDiff, ageDiff);
        return new Evaluation(violations.isEmpty(), violations, warnings, score, weightDiff, ageDiff, boutsDiff, expDiff);
    }

    /** RN-12: 40 % peso, 35 % experiencia, 25 % edad. */
    static int score(double weightDiff, int boutsDiff, int ageDiff) {
        double w = Math.max(0, 1 - weightDiff / MAX_WEIGHT_DIFF_KG);
        double e = Math.max(0, 1 - (double) boutsDiff / MAX_BOUTS_DIFF);
        double g = Math.max(0, 1 - ageDiff / 10.0);
        return (int) Math.round(40 * w + 35 * e + 25 * g);
    }
}
