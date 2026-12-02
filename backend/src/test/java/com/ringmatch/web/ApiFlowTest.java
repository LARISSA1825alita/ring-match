package com.ringmatch.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Pruebas de integración con H2 y datos de demostración. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiFlowTest {
    @Autowired MockMvc mvc;

    private String login(String email, String password) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn();
        Matcher m = Pattern.compile("\"token\":\"([^\"]+)\"").matcher(r.getResponse().getContentAsString());
        m.find();
        return "Bearer " + m.group(1);
    }

    @Test
    void registroDeMenorDeEdadEsRechazado() throws Exception {
        String birth = LocalDate.now().minusYears(17).toString();
        mvc.perform(post("/api/auth/register/boxer").contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstName":"Leo","lastName":"Paz","email":"leo@test.com","password":"Segura123",
                         "birthDate":"%s","gender":"MALE"}""".formatted(birth)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void contrasenaDebilEsRechazada() throws Exception {
        mvc.perform(post("/api/auth/register/coach").contentType(MediaType.APPLICATION_JSON).content("""
                        {"firstName":"Ana","lastName":"Paz","email":"ana@test.com","password":"debil"}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void sinTokenDevuelve401YBoxeadorNoPuedeCrearCatalogos() throws Exception {
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
        String boxer = login("boxer@ringmatch.local", "Boxer123!");
        mvc.perform(post("/api/catalogs/states").header("Authorization", boxer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\",\"code\":\"X\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminConsultaIndicadores() throws Exception {
        String admin = login("admin@ringmatch.local", "Admin123!");
        mvc.perform(get("/api/admin/stats").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coaches").value(1));
    }

    @Test
    void entrenadorObtieneSugerenciasYArmaPelea() throws Exception {
        String coach = login("coach@ringmatch.local", "Coach123!");
        MvcResult mine = mvc.perform(get("/api/events/mine").header("Authorization", coach))
                .andExpect(status().isOk()).andReturn();
        Matcher m = Pattern.compile("\"id\":(\\d+)").matcher(mine.getResponse().getContentAsString());
        m.find();
        String eventId = m.group(1);

        MvcResult sug = mvc.perform(get("/api/events/" + eventId + "/match-suggestions").header("Authorization", coach))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].score").exists())
                .andReturn();
        String body = sug.getResponse().getContentAsString();
        Matcher ids = Pattern.compile("\"red\":\\{\"id\":(\\d+).*?\"blue\":\\{\"id\":(\\d+)").matcher(body);
        ids.find();

        mvc.perform(post("/api/events/" + eventId + "/bouts").header("Authorization", coach)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"redBoxerId\":" + ids.group(1) + ",\"blueBoxerId\":" + ids.group(2) + ",\"rounds\":3}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.boutOrder").value(1));

        // RN-11: el mismo peleador no puede tener otra pelea en el evento.
        mvc.perform(post("/api/events/" + eventId + "/bouts").header("Authorization", coach)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"redBoxerId\":" + ids.group(1) + ",\"blueBoxerId\":" + ids.group(2) + ",\"rounds\":3}"))
                .andExpect(status().isConflict());

        mvc.perform(get("/api/events/" + eventId + "/bouts")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }
}
