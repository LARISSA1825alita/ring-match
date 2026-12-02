package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import com.ringmatch.model.*;
import com.ringmatch.repository.*;
import com.ringmatch.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Búsquedas comunes con error 404 y verificación de propiedad. */
@Component
@RequiredArgsConstructor
public class Lookup {
    private final UserRepository users;
    private final CoachProfileRepository coaches;
    private final BoxerRepository boxers;
    private final EventRepository events;
    private final MunicipalityRepository municipalities;
    private final CommissionRepository commissions;
    private final StateRepository states;
    private final GymRepository gyms;

    public User user(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("Usuario no encontrado."));
    }

    public CoachProfile coachOf(AuthUser au) {
        return coaches.findByUserId(au.id())
                .orElseThrow(() -> ApiException.notFound("Perfil de entrenador no encontrado."));
    }

    public Boxer boxerOf(AuthUser au) {
        return boxers.findByUserId(au.id())
                .orElseThrow(() -> ApiException.notFound("Perfil de boxeador no encontrado."));
    }

    public Boxer boxer(Long id) {
        return boxers.findById(id).filter(Boxer::isActive)
                .orElseThrow(() -> ApiException.notFound("Peleador no encontrado."));
    }

    /** Peleador del roster del entrenador; 404 si no le pertenece (no se revela su existencia). */
    public Boxer rosterBoxer(CoachProfile coach, Long boxerId) {
        Boxer b = boxer(boxerId);
        if (b.getCoach() == null || !b.getCoach().getId().equals(coach.getId())) {
            throw ApiException.notFound("Peleador no encontrado en tu roster.");
        }
        return b;
    }

    public Event event(Long id) {
        return events.findById(id).orElseThrow(() -> ApiException.notFound("Evento no encontrado."));
    }

    public Event ownEvent(CoachProfile coach, Long id) {
        Event e = event(id);
        if (!e.getOrganizer().getId().equals(coach.getId())) {
            throw ApiException.forbidden("Solo el organizador puede gestionar este evento.");
        }
        return e;
    }

    public Municipality municipalityOrNull(Long id) {
        return id == null ? null : municipalities.findById(id)
                .orElseThrow(() -> ApiException.badRequest("El municipio no existe."));
    }

    public Commission commissionOrNull(Long id) {
        return id == null ? null : commissions.findById(id)
                .orElseThrow(() -> ApiException.badRequest("La comisión no existe."));
    }

    public State stateOrNull(Long id) {
        return id == null ? null : states.findById(id)
                .orElseThrow(() -> ApiException.badRequest("El estado no existe."));
    }

    public Gym gymOrNull(Long id) {
        return id == null ? null : gyms.findById(id)
                .orElseThrow(() -> ApiException.badRequest("El gimnasio no existe."));
    }
}
