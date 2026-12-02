package com.ringmatch.config;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.model.*;
import com.ringmatch.model.Enums.*;
import com.ringmatch.repository.*;
import com.ringmatch.service.CategoryAssigner;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Carga idempotente de datos iniciales: SuperAdmin, catálogos y, si SEED_DEMO=true,
 * un entrenador, un boxeador y un evento de demostración para probar el matchmaking.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {
    private final UserRepository users;
    private final StateRepository states;
    private final MunicipalityRepository municipalities;
    private final CommissionRepository commissions;
    private final WeightCategoryRepository categories;
    private final DocumentTypeRepository documentTypes;
    private final CoachProfileRepository coaches;
    private final GymRepository gyms;
    private final BoxerRepository boxers;
    private final EventRepository events;
    private final ApplicationRepository applications;
    private final CategoryAssigner categoryAssigner;
    private final PasswordEncoder encoder;

    @Value("${ringmatch.admin.email}") private String adminEmail;
    @Value("${ringmatch.admin.password}") private String adminPassword;
    @Value("${ringmatch.seed-demo}") private boolean seedDemo;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAdmin();
        seedDocumentTypes();
        seedStatesAndMunicipalities();
        seedCommissions();
        seedCategories();
        if (seedDemo) seedDemo();
    }

    private void seedAdmin() {
        if (users.existsByEmailIgnoreCase(adminEmail)) return;
        users.save(user(adminEmail, adminPassword, "Super", "Admin", Role.SUPERADMIN));
        log.info("SuperAdmin creado: {}", adminEmail);
    }

    private void seedDocumentTypes() {
        if (documentTypes.count() > 0) return;
        documentTypes.saveAll(List.of(
                new DocumentType(Catalogs.BIRTH_CERTIFICATE, "Acta de nacimiento", "Verifica la edad y elegibilidad del peleador."),
                new DocumentType(Catalogs.COACH_LICENSE, "Licencia de entrenador", "Licencia emitida por la comisión de boxeo."),
                new DocumentType("MEDICAL_CERTIFICATE", "Certificado médico", "Constancia de aptitud física para combatir.")));
    }

    private static final String[][] STATES = {
            {"Aguascalientes", "AGS"}, {"Baja California", "BC"}, {"Baja California Sur", "BCS"}, {"Campeche", "CAMP"},
            {"Chiapas", "CHIS"}, {"Chihuahua", "CHIH"}, {"Ciudad de México", "CDMX"}, {"Coahuila", "COAH"},
            {"Colima", "COL"}, {"Durango", "DGO"}, {"Estado de México", "MEX"}, {"Guanajuato", "GTO"},
            {"Guerrero", "GRO"}, {"Hidalgo", "HGO"}, {"Jalisco", "JAL"}, {"Michoacán", "MICH"},
            {"Morelos", "MOR"}, {"Nayarit", "NAY"}, {"Nuevo León", "NL"}, {"Oaxaca", "OAX"},
            {"Puebla", "PUE"}, {"Querétaro", "QRO"}, {"Quintana Roo", "QROO"}, {"San Luis Potosí", "SLP"},
            {"Sinaloa", "SIN"}, {"Sonora", "SON"}, {"Tabasco", "TAB"}, {"Tamaulipas", "TAMPS"},
            {"Tlaxcala", "TLAX"}, {"Veracruz", "VER"}, {"Yucatán", "YUC"}, {"Zacatecas", "ZAC"}};

    private static final Map<String, List<String>> MUNICIPALITIES = Map.of(
            "MOR", List.of("Cuernavaca", "Emiliano Zapata", "Jiutepec", "Temixco", "Cuautla", "Yautepec"),
            "CDMX", List.of("Benito Juárez", "Coyoacán", "Cuauhtémoc", "Iztapalapa", "Tlalpan"),
            "MEX", List.of("Toluca", "Ecatepec", "Naucalpan"),
            "JAL", List.of("Guadalajara", "Zapopan"),
            "NL", List.of("Monterrey", "San Nicolás de los Garza"),
            "PUE", List.of("Puebla"));

    private void seedStatesAndMunicipalities() {
        if (states.count() > 0) return;
        Map<String, State> byCode = new HashMap<>();
        for (String[] s : STATES) byCode.put(s[1], states.save(new State(s[0], s[1])));
        MUNICIPALITIES.forEach((code, names) ->
                names.forEach(n -> municipalities.save(new Municipality(n, byCode.get(code)))));
    }

    private void seedCommissions() {
        if (commissions.count() > 0) return;
        commissions.saveAll(List.of(
                new Commission("Federación Mexicana de Boxeo", "FMB", null),
                new Commission("Comisión Estatal de Box Amateur de Morelos", "CEBAM", states.findByCode("MOR").orElse(null)),
                new Commission("Comisión de Box Amateur de la Ciudad de México", "CBACDMX", states.findByCode("CDMX").orElse(null)),
                new Commission("Asociación de Boxeo Amateur de Jalisco", "ABAJ", states.findByCode("JAL").orElse(null))));
    }

    private void seedCategories() {
        if (categories.count() > 0) return;
        Object[][] male = {
                {"Minimosca", 30, 48}, {"Mosca", 48, 51}, {"Gallo", 51, 54}, {"Pluma", 54, 57}, {"Ligero", 57, 60},
                {"Superligero", 60, 63.5}, {"Welter", 63.5, 67}, {"Superwelter", 67, 71}, {"Medio", 71, 75},
                {"Semicompleto", 75, 80}, {"Crucero", 80, 86}, {"Completo", 86, 92}, {"Supercompleto", 92, 150}};
        Object[][] female = {
                {"Minimosca", 30, 48}, {"Mosca", 48, 51}, {"Gallo", 51, 54}, {"Pluma", 54, 57}, {"Ligero", 57, 60},
                {"Welter", 60, 66}, {"Medio", 66, 75}, {"Semicompleto", 75, 81}, {"Completo", 81, 150}};
        for (Object[] c : male) categories.save(new WeightCategory((String) c[0], Gender.MALE, num(c[1]), num(c[2])));
        for (Object[] c : female) categories.save(new WeightCategory((String) c[0], Gender.FEMALE, num(c[1]), num(c[2])));
    }

    private static double num(Object o) {
        return ((Number) o).doubleValue();
    }

    // ------------------------------------------------------------------ demo
    private void seedDemo() {
        if (users.existsByEmailIgnoreCase("coach@ringmatch.local")) return;
        log.info("Creando datos de demostración (SEED_DEMO=true)");
        State mor = states.findByCode("MOR").orElseThrow();
        Municipality zapata = municipalities.findByStateIdOrderByNameAsc(mor.getId()).stream()
                .filter(m -> m.getName().equals("Emiliano Zapata")).findFirst().orElseThrow();
        Commission cebam = commissions.findAllByOrderByNameAsc().stream()
                .filter(c -> c.getAcronym().equals("CEBAM")).findFirst().orElseThrow();

        User coachUser = users.save(user("coach@ringmatch.local", "Coach123!", "Ricardo", "Mendoza", Role.COACH));
        CoachProfile coach = new CoachProfile();
        coach.setUser(coachUser);
        coach.setLicenseNumber("LIC-MOR-0001");
        coach.setAffiliationNumber("AF-2024-118");
        coach.setCommission(cebam);
        coach.setVerificationStatus(VerificationStatus.VERIFIED);
        coaches.save(coach);

        Gym gym = new Gym();
        gym.setCoach(coach);
        gym.setName("Guantes de Acero Boxing Club");
        gym.setAddress("Av. Universidad 1, Emiliano Zapata");
        gym.setPhone("7771234567");
        gym.setMunicipality(zapata);
        gyms.save(gym);

        LocalDate today = AgeUtils.today();
        Object[][] roster = {
                // nombre, apellidos, edad, sexo, peso, exp, G, P, E, tutor
                {"Luis", "Hernández Cruz", 22, Gender.MALE, 62.0, 3, 9, 3, 1, null},
                {"Diego", "Ramírez Soto", 24, Gender.MALE, 63.0, 4, 11, 4, 0, null},
                {"Mateo", "Flores Díaz", 20, Gender.MALE, 61.5, 2, 5, 2, 0, null},
                {"Andrés", "Castillo Vega", 27, Gender.MALE, 74.0, 6, 15, 5, 2, null},
                {"Jorge", "Morales Ortiz", 25, Gender.MALE, 72.5, 5, 12, 6, 1, null},
                {"Valeria", "Torres Gil", 21, Gender.FEMALE, 56.0, 3, 7, 2, 0, null},
                {"Sofía", "Navarro Ruiz", 23, Gender.FEMALE, 55.0, 4, 8, 3, 1, null},
                {"Emiliano", "Ortega Pérez", 15, Gender.MALE, 50.0, 2, 4, 1, 0, "Laura Pérez"},
                {"Santiago", "Reyes Luna", 16, Gender.MALE, 49.5, 2, 3, 2, 0, "Marco Reyes"},
        };
        Event event = new Event();
        event.setOrganizer(coach);
        event.setName("Copa Guantes de Acero 2027");
        event.setDescription("Torneo amateur abierto para peleadores de Morelos y estados vecinos. Pesaje oficial un día antes.");
        event.setEventDate(today.plusDays(30).atTime(LocalTime.of(18, 0)));
        event.setApplicationDeadline(today.plusDays(20));
        event.setVenue("Auditorio Municipal de Emiliano Zapata");
        event.setMunicipality(zapata);
        event.setCommission(cebam);
        event.setStatus(EventStatus.PUBLISHED);
        events.save(event);

        for (int i = 0; i < roster.length; i++) {
            Object[] r = roster[i];
            Boxer b = new Boxer();
            b.setCoach(coach);
            b.setGym(gym);
            b.setFirstName((String) r[0]);
            b.setLastName((String) r[1]);
            b.setBirthDate(today.minusYears((Integer) r[2]).minusDays(40L + i));
            b.setGender((Gender) r[3]);
            b.setCurrentWeightKg((Double) r[4]);
            b.setYearsExperience((Integer) r[5]);
            b.setWins((Integer) r[6]);
            b.setLosses((Integer) r[7]);
            b.setDraws((Integer) r[8]);
            b.setGuardianName((String) r[9]);
            b.setVerificationStatus(VerificationStatus.VERIFIED);
            categoryAssigner.assign(b);
            boxers.save(b);

            Application a = new Application();
            a.setEvent(event);
            a.setBoxer(b);
            a.setAppliedBy(coachUser);
            a.setStatus(i < 8 ? ApplicationStatus.ACCEPTED : ApplicationStatus.PENDING);
            applications.save(a);
        }

        User boxerUser = users.save(user("boxer@ringmatch.local", "Boxer123!", "Carlos", "Jiménez", Role.BOXER));
        Boxer self = new Boxer();
        self.setUser(boxerUser);
        self.setFirstName("Carlos");
        self.setLastName("Jiménez");
        self.setBirthDate(today.minusYears(23).minusDays(10));
        self.setGender(Gender.MALE);
        self.setCurrentWeightKg(62.5);
        self.setYearsExperience(3);
        self.setWins(6);
        self.setLosses(2);
        self.setVerificationStatus(VerificationStatus.VERIFIED);
        categoryAssigner.assign(self);
        boxers.save(self);
    }

    private User user(String email, String password, String first, String last, Role role) {
        User u = new User();
        u.setEmail(email.toLowerCase());
        u.setPasswordHash(encoder.encode(password));
        u.setFirstName(first);
        u.setLastName(last);
        u.setRole(role);
        return u;
    }
}
