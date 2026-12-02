package com.ringmatch.common;

import java.time.Clock;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;

/** Cálculo de edad con la fecha del servidor (zona de México). RN-01 y RN-02. */
public final class AgeUtils {
    public static final int ADULT_AGE = 18;
    public static final int MIN_AGE = 10;
    public static final ZoneId ZONE = ZoneId.of("America/Mexico_City");

    private static Clock clock = Clock.system(ZONE);

    private AgeUtils() {}

    public static LocalDate today() {
        return LocalDate.now(clock);
    }

    public static int age(LocalDate birthDate) {
        return age(birthDate, today());
    }

    public static int age(LocalDate birthDate, LocalDate on) {
        if (birthDate == null) return 0;
        return Period.between(birthDate, on).getYears();
    }

    /** Solo para pruebas. */
    public static void setClock(Clock testClock) {
        clock = testClock;
    }
}
