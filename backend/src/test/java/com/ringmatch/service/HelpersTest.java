package com.ringmatch.service;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.model.Enums.Gender;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HelpersTest {
    @Test
    void edadSeCalculaPorCumpleaniosCumplido() {
        LocalDate hoy = LocalDate.of(2026, 12, 1);
        assertThat(AgeUtils.age(LocalDate.of(2008, 12, 1), hoy)).isEqualTo(18);
        assertThat(AgeUtils.age(LocalDate.of(2008, 12, 2), hoy)).isEqualTo(17);
    }

    @Test
    void detectaTiposPorFirmaBinaria() {
        assertThat(FileStorageService.detect("%PDF-1.7".getBytes())).isEqualTo("application/pdf");
        assertThat(FileStorageService.detect(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0})).isEqualTo("image/jpeg");
        assertThat(FileStorageService.detect(new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})).isEqualTo("image/png");
        assertThat(FileStorageService.detect("MZ\u0090\u0000".getBytes())).isNull();
    }

    @Test
    void parseaFilaCsv() {
        var r = BoxerService.parseRow("Ana,Ruiz Soto,2011-02-20,F,48.0,1,2,1,0,María Soto");
        assertThat(r.gender()).isEqualTo(Gender.FEMALE);
        assertThat(r.currentWeightKg()).isEqualTo(48.0);
        assertThat(r.guardianName()).isEqualTo("María Soto");
    }

    @Test
    void filaCsvIncompletaFalla() {
        assertThatThrownBy(() -> BoxerService.parseRow("Ana,Ruiz")).isInstanceOf(IllegalArgumentException.class);
    }
}
