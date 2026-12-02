package com.ringmatch.service;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.model.Boxer;
import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.WeightCategory;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MatchRulesTest {
    private static final WeightCategory WELTER = cat(1L, 63.5, 67);
    private static final WeightCategory MEDIO = cat(2L, 71, 75);
    private static long ids = 100;

    private static WeightCategory cat(Long id, double min, double max) {
        WeightCategory c = new WeightCategory("c" + id, Gender.MALE, min, max);
        c.setId(id);
        return c;
    }

    private static Boxer boxer(int age, Gender g, double kg, WeightCategory c, int wins, int exp) {
        Boxer b = new Boxer();
        b.setId(ids++);
        b.setFirstName("B");
        b.setLastName(String.valueOf(b.getId()));
        b.setBirthDate(AgeUtils.today().minusYears(age).minusDays(5));
        b.setGender(g);
        b.setCurrentWeightKg(kg);
        b.setWeightCategory(c);
        b.setWins(wins);
        b.setYearsExperience(exp);
        return b;
    }

    @Test
    void parejaEquilibradaEsValidaConPuntajeAlto() {
        var ev = MatchRules.evaluate(boxer(22, Gender.MALE, 65, WELTER, 5, 3), boxer(23, Gender.MALE, 65.5, WELTER, 6, 3));
        assertThat(ev.allowed()).isTrue();
        assertThat(ev.score()).isGreaterThan(85);
    }

    @Test
    void rechazaDistintaCategoria() {
        var ev = MatchRules.evaluate(boxer(22, Gender.MALE, 66.5, WELTER, 5, 3), boxer(22, Gender.MALE, 72, MEDIO, 5, 3));
        assertThat(ev.allowed()).isFalse();
        assertThat(ev.violations()).anyMatch(v -> v.startsWith("RN-07"));
    }

    @Test
    void rechazaDistintoSexo() {
        var ev = MatchRules.evaluate(boxer(22, Gender.MALE, 65, WELTER, 5, 3), boxer(22, Gender.FEMALE, 65, WELTER, 5, 3));
        assertThat(ev.violations()).anyMatch(v -> v.contains("mismo sexo"));
    }

    @Test
    void rechazaDiferenciaDePesoMayorA3Kg() {
        var ev = MatchRules.evaluate(boxer(22, Gender.MALE, 63.6, WELTER, 5, 3), boxer(22, Gender.MALE, 67, WELTER, 5, 3));
        assertThat(ev.allowed()).isFalse();
        assertThat(ev.violations()).anyMatch(v -> v.startsWith("RN-08"));
    }

    @Test
    void rechazaMenorContraAdulto() {
        var ev = MatchRules.evaluate(boxer(17, Gender.MALE, 65, WELTER, 5, 3), boxer(18, Gender.MALE, 65, WELTER, 5, 3));
        assertThat(ev.violations()).anyMatch(v -> v.startsWith("RN-09"));
    }

    @Test
    void entreMenoresMaximoDosAniosDeDiferencia() {
        assertThat(MatchRules.evaluate(boxer(14, Gender.MALE, 65, WELTER, 2, 1), boxer(16, Gender.MALE, 65, WELTER, 2, 1)).allowed()).isTrue();
        assertThat(MatchRules.evaluate(boxer(13, Gender.MALE, 65, WELTER, 2, 1), boxer(16, Gender.MALE, 65, WELTER, 2, 1)).allowed()).isFalse();
    }

    @Test
    void rechazaDiferenciaDeExperienciaExcesiva() {
        var ev = MatchRules.evaluate(boxer(25, Gender.MALE, 65, WELTER, 1, 1), boxer(25, Gender.MALE, 65, WELTER, 20, 8));
        assertThat(ev.violations()).anyMatch(v -> v.startsWith("RN-10"));
        assertThat(ev.warnings()).anyMatch(w -> w.contains("experiencia"));
    }

    @Test
    void puntajeMaximoConPeleadoresIdenticos() {
        assertThat(MatchRules.score(0, 0, 0)).isEqualTo(100);
        assertThat(MatchRules.score(3, 10, 10)).isEqualTo(0);
    }
}
