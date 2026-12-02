package com.ringmatch.service;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.common.ApiException;
import com.ringmatch.common.PageResponse;
import com.ringmatch.dto.EventDtos.*;
import com.ringmatch.model.*;
import com.ringmatch.model.Enums.*;
import com.ringmatch.repository.ApplicationRepository;
import com.ringmatch.repository.BoutRepository;
import com.ringmatch.repository.EventRepository;
import com.ringmatch.repository.GymRepository;
import com.ringmatch.security.AuthUser;
import com.ringmatch.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/** Eventos, postulaciones, matchmaking y cartelera (RF-18 a RF-20, RF-27 a RF-34). */
@Service
@RequiredArgsConstructor
public class EventService {
    private static final Set<EventStatus> PUBLIC_STATUSES =
            EnumSet.of(EventStatus.PUBLISHED, EventStatus.CLOSED, EventStatus.FINISHED);

    /** Transiciones de estado permitidas (RF-28). */
    private static final Map<EventStatus, Set<EventStatus>> TRANSITIONS = Map.of(
            EventStatus.DRAFT, EnumSet.of(EventStatus.PUBLISHED, EventStatus.CANCELLED),
            EventStatus.PUBLISHED, EnumSet.of(EventStatus.CLOSED, EventStatus.CANCELLED),
            EventStatus.CLOSED, EnumSet.of(EventStatus.PUBLISHED, EventStatus.FINISHED),
            EventStatus.FINISHED, EnumSet.noneOf(EventStatus.class),
            EventStatus.CANCELLED, EnumSet.noneOf(EventStatus.class));

    private final EventRepository events;
    private final ApplicationRepository applications;
    private final BoutRepository bouts;
    private final GymRepository gyms;
    private final Lookup lookup;

    // =================== Eventos ===================

    @Transactional(readOnly = true)
    public PageResponse<EventDto> listPublic(String q, Long stateId, int page, int size) {
        String query = q == null || q.isBlank() ? null : q.trim();
        var result = events.searchPublic(PUBLIC_STATUSES, stateId, query,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.of(result, this::toDto);
    }

    @Transactional(readOnly = true)
    public EventDto get(Long id) {
        return toDto(visibleEvent(id));
    }

    @Transactional(readOnly = true)
    public List<EventDto> mine(AuthUser au) {
        CoachProfile coach = lookup.coachOf(au);
        return events.findByOrganizerIdOrderByEventDateDesc(coach.getId()).stream().map(this::toDto).toList();
    }

    @Transactional
    public EventDto create(AuthUser au, EventRequest r) {
        Event e = new Event();
        e.setOrganizer(lookup.coachOf(au));
        applyRequest(e, r);
        return toDto(events.save(e));
    }

    @Transactional
    public EventDto update(AuthUser au, Long id, EventRequest r) {
        Event e = lookup.ownEvent(lookup.coachOf(au), id);
        if (e.getStatus() != EventStatus.DRAFT && e.getStatus() != EventStatus.PUBLISHED) {
            throw ApiException.conflict("Solo se pueden editar eventos en borrador o publicados.");
        }
        applyRequest(e, r);
        return toDto(e);
    }

    private void applyRequest(Event e, EventRequest r) {
        if (!r.applicationDeadline().isBefore(r.eventDate().toLocalDate())) {
            throw ApiException.badRequest("La fecha límite de postulación debe ser anterior a la fecha del evento.");
        }
        if (r.applicationDeadline().isBefore(AgeUtils.today())) {
            throw ApiException.badRequest("La fecha límite de postulación no puede estar en el pasado.");
        }
        e.setName(r.name().trim());
        e.setDescription(r.description());
        e.setEventDate(r.eventDate());
        e.setApplicationDeadline(r.applicationDeadline());
        e.setVenue(r.venue().trim());
        e.setMunicipality(lookup.municipalityOrNull(r.municipalityId()));
        e.setCommission(lookup.commissionOrNull(r.commissionId()));
    }

    @Transactional
    public EventDto changeStatus(AuthUser au, Long id, EventStatus target) {
        CoachProfile coach = lookup.coachOf(au);
        Event e = lookup.ownEvent(coach, id);
        if (!TRANSITIONS.get(e.getStatus()).contains(target)) {
            throw ApiException.conflict("No se puede cambiar de " + e.getStatus() + " a " + target + ".");
        }
        if (target == EventStatus.PUBLISHED && coach.getVerificationStatus() != VerificationStatus.VERIFIED) {
            throw ApiException.forbidden("RN-05: tu licencia debe estar aprobada para publicar eventos.");
        }
        e.setStatus(target);
        return toDto(e);
    }

    /** Eventos en borrador o cancelados solo los ve su organizador. */
    private Event visibleEvent(Long id) {
        Event e = lookup.event(id);
        if (!PUBLIC_STATUSES.contains(e.getStatus())) {
            AuthUser au = CurrentUser.orNull();
            boolean isOwner = au != null && e.getOrganizer().getUser().getId().equals(au.id());
            if (!isOwner) throw ApiException.notFound("Evento no encontrado.");
        }
        return e;
    }

    private boolean applicationsOpen(Event e) {
        return e.getStatus() == EventStatus.PUBLISHED && !AgeUtils.today().isAfter(e.getApplicationDeadline());
    }

    private EventDto toDto(Event e) {
        Municipality m = e.getMunicipality();
        Commission c = e.getCommission();
        String gymName = gyms.findByCoachId(e.getOrganizer().getId()).map(Gym::getName).orElse(null);
        return new EventDto(e.getId(), e.getName(), e.getDescription(), e.getEventDate(), e.getApplicationDeadline(),
                e.getVenue(), m == null ? null : m.getId(), m == null ? null : m.getName(),
                m == null ? null : m.getState().getId(), m == null ? null : m.getState().getName(),
                c == null ? null : c.getId(), c == null ? null : c.getAcronym(), e.getStatus(),
                e.getOrganizer().getId(), e.getOrganizer().getUser().getId(), e.getOrganizer().getUser().getFullName(), gymName,
                applications.countByEventId(e.getId()), bouts.countByEventId(e.getId()), applicationsOpen(e));
    }

    // =================== Postulaciones ===================

    @Transactional
    public ApplicationDto apply(AuthUser au, Long eventId, ApplyRequest r) {
        Event e = lookup.event(eventId);
        Boxer boxer;
        if (au.is(Role.BOXER)) {
            boxer = lookup.boxerOf(au);
        } else if (au.is(Role.COACH)) {
            if (r == null || r.boxerId() == null) throw ApiException.badRequest("Elige al peleador que quieres postular.");
            boxer = lookup.rosterBoxer(lookup.coachOf(au), r.boxerId());
        } else {
            throw ApiException.forbidden("Solo boxeadores y entrenadores pueden postularse.");
        }
        // RN-06
        if (!applicationsOpen(e)) {
            throw ApiException.conflict("La convocatoria de este evento no está abierta.");
        }
        if (applications.existsByEventIdAndBoxerId(eventId, boxer.getId())) {
            throw ApiException.conflict("Este peleador ya está postulado a este evento.");
        }
        if (boxer.getWeightCategory() == null) {
            throw ApiException.badRequest("Completa el peso del peleador para tener categoría antes de postularte.");
        }
        Application a = new Application();
        a.setEvent(e);
        a.setBoxer(boxer);
        a.setAppliedBy(lookup.user(au.id()));
        return toDto(applications.save(a));
    }

    @Transactional(readOnly = true)
    public List<ApplicationDto> myApplications(AuthUser au) {
        List<Application> list = au.is(Role.BOXER)
                ? applications.findByBoxerIdOrderByAppliedAtDesc(lookup.boxerOf(au).getId())
                : applications.findByBoxerCoachIdOrderByAppliedAtDesc(lookup.coachOf(au).getId());
        return list.stream().map(this::toDto).toList();
    }

    @Transactional
    public void withdraw(AuthUser au, Long applicationId) {
        Application a = applications.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Postulación no encontrada."));
        Boxer b = a.getBoxer();
        boolean owns = (b.getUser() != null && b.getUser().getId().equals(au.id()))
                || (b.getCoach() != null && b.getCoach().getUser().getId().equals(au.id()));
        if (!owns) throw ApiException.notFound("Postulación no encontrada.");
        if (bouts.boxerHasBoutInEvent(a.getEvent().getId(), b.getId())) {
            throw ApiException.conflict("No puedes retirar la postulación: ya tienes una pelea asignada.");
        }
        if (a.getStatus() == ApplicationStatus.REJECTED) {
            throw ApiException.conflict("La postulación ya fue rechazada.");
        }
        applications.delete(a);
    }

    @Transactional(readOnly = true)
    public List<ApplicationDto> eventApplications(AuthUser au, Long eventId) {
        Event e = lookup.ownEvent(lookup.coachOf(au), eventId);
        return applications.findByEventIdOrderByAppliedAtAsc(e.getId()).stream().map(this::toDto).toList();
    }

    @Transactional
    public ApplicationDto setApplicationStatus(AuthUser au, Long applicationId, ApplicationStatus status) {
        Application a = applications.findById(applicationId)
                .orElseThrow(() -> ApiException.notFound("Postulación no encontrada."));
        lookup.ownEvent(lookup.coachOf(au), a.getEvent().getId());
        if (status == ApplicationStatus.ACCEPTED
                && a.getBoxer().getVerificationStatus() != VerificationStatus.VERIFIED) {
            throw ApiException.conflict("RN-04: el peleador debe tener su acta de nacimiento aprobada.");
        }
        if (status != ApplicationStatus.ACCEPTED
                && bouts.boxerHasBoutInEvent(a.getEvent().getId(), a.getBoxer().getId())) {
            throw ApiException.conflict("Primero elimina la pelea asignada a este peleador.");
        }
        a.setStatus(status);
        return toDto(a);
    }

    private ApplicationDto toDto(Application a) {
        Event e = a.getEvent();
        return new ApplicationDto(a.getId(), e.getId(), e.getName(), e.getEventDate(), e.getStatus(),
                Mapper.boxer(a.getBoxer()), a.getStatus(), a.getAppliedAt(), a.getAppliedBy().getFullName(),
                bouts.boxerHasBoutInEvent(e.getId(), a.getBoxer().getId()));
    }

    // =================== Matchmaking y cartelera ===================

    /** Peleadores aceptados que aún no tienen pelea en el evento. */
    private List<Boxer> availableBoxers(Event e) {
        return applications.findByEventIdAndStatus(e.getId(), ApplicationStatus.ACCEPTED).stream()
                .map(Application::getBoxer)
                .filter(b -> !bouts.boxerHasBoutInEvent(e.getId(), b.getId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MatchSuggestion> suggestions(AuthUser au, Long eventId) {
        Event e = lookup.ownEvent(lookup.coachOf(au), eventId);
        List<Boxer> pool = availableBoxers(e);
        List<MatchSuggestion> result = new ArrayList<>();
        for (int i = 0; i < pool.size(); i++) {
            for (int j = i + 1; j < pool.size(); j++) {
                MatchRules.Evaluation ev = MatchRules.evaluate(pool.get(i), pool.get(j));
                if (ev.allowed()) {
                    result.add(new MatchSuggestion(Mapper.card(pool.get(i)), Mapper.card(pool.get(j)), ev.score(),
                            ev.weightDiffKg(), ev.ageDiff(), ev.boutsDiff(), ev.experienceDiff(), ev.warnings()));
                }
            }
        }
        result.sort(Comparator.comparingInt(MatchSuggestion::score).reversed());
        return result.size() > 50 ? result.subList(0, 50) : result;
    }

    @Transactional(readOnly = true)
    public List<BoutDto> bouts(Long eventId) {
        Event e = visibleEvent(eventId);
        return bouts.findByEventIdOrderByBoutOrderAsc(e.getId()).stream().map(Mapper::bout).toList();
    }

    @Transactional
    public BoutDto createBout(AuthUser au, Long eventId, CreateBoutRequest r) {
        Event e = lookup.ownEvent(lookup.coachOf(au), eventId);
        if (e.getStatus() != EventStatus.PUBLISHED && e.getStatus() != EventStatus.CLOSED) {
            throw ApiException.conflict("Solo se arman peleas en eventos publicados o cerrados.");
        }
        Boxer red = acceptedBoxer(e, r.redBoxerId());
        Boxer blue = acceptedBoxer(e, r.blueBoxerId());
        // RN-11
        if (bouts.boxerHasBoutInEvent(e.getId(), red.getId()) || bouts.boxerHasBoutInEvent(e.getId(), blue.getId())) {
            throw ApiException.conflict("RN-11: un peleador solo puede tener una pelea por evento.");
        }
        MatchRules.Evaluation ev = MatchRules.evaluate(red, blue);
        if (!ev.allowed()) {
            throw ApiException.conflict(String.join(" ", ev.violations()));
        }
        Bout b = new Bout();
        b.setEvent(e);
        b.setRedCorner(red);
        b.setBlueCorner(blue);
        b.setWeightCategory(red.getWeightCategory());
        b.setRounds(r.rounds() == null ? 3 : r.rounds());
        b.setBoutOrder(bouts.maxOrder(e.getId()) + 1);
        b.setCompatibilityScore(ev.score());
        return Mapper.bout(bouts.save(b));
    }

    private Boxer acceptedBoxer(Event e, Long boxerId) {
        Application a = applications.findByEventIdAndBoxerId(e.getId(), boxerId)
                .orElseThrow(() -> ApiException.badRequest("El peleador no está postulado a este evento."));
        if (a.getStatus() != ApplicationStatus.ACCEPTED) {
            throw ApiException.badRequest(a.getBoxer().getFullName() + " no ha sido aceptado en el evento.");
        }
        return a.getBoxer();
    }

    private Bout ownBout(AuthUser au, Long boutId) {
        Bout b = bouts.findById(boutId).orElseThrow(() -> ApiException.notFound("Pelea no encontrada."));
        lookup.ownEvent(lookup.coachOf(au), b.getEvent().getId());
        return b;
    }

    @Transactional
    public void deleteBout(AuthUser au, Long boutId) {
        Bout b = ownBout(au, boutId);
        if (b.getResult() != BoutResult.PENDING) {
            throw ApiException.conflict("No se puede eliminar una pelea con resultado registrado.");
        }
        Long eventId = b.getEvent().getId();
        bouts.delete(b);
        bouts.flush();
        renumber(eventId);
    }

    @Transactional
    public List<BoutDto> move(AuthUser au, Long boutId, String direction) {
        Bout b = ownBout(au, boutId);
        List<Bout> list = new ArrayList<>(bouts.findByEventIdOrderByBoutOrderAsc(b.getEvent().getId()));
        int i = list.indexOf(b);
        int j = "UP".equals(direction) ? i - 1 : i + 1;
        if (j >= 0 && j < list.size()) {
            Collections.swap(list, i, j);
            for (int k = 0; k < list.size(); k++) list.get(k).setBoutOrder(k + 1);
        }
        return list.stream().map(Mapper::bout).toList();
    }

    private void renumber(Long eventId) {
        List<Bout> list = bouts.findByEventIdOrderByBoutOrderAsc(eventId);
        for (int k = 0; k < list.size(); k++) list.get(k).setBoutOrder(k + 1);
    }

    /** RF-33 / RN-14: registra el resultado y actualiza el récord, revirtiendo el anterior. */
    @Transactional
    public BoutDto setResult(AuthUser au, Long boutId, BoutResult result) {
        Bout b = ownBout(au, boutId);
        EventStatus st = b.getEvent().getStatus();
        if (st != EventStatus.CLOSED && st != EventStatus.FINISHED) {
            throw ApiException.conflict("Cierra la cartelera del evento antes de registrar resultados.");
        }
        applyRecord(b, b.getResult(), -1);
        applyRecord(b, result, +1);
        b.setResult(result);
        return Mapper.bout(b);
    }

    static void applyRecord(Bout b, BoutResult r, int delta) {
        Boxer red = b.getRedCorner();
        Boxer blue = b.getBlueCorner();
        switch (r) {
            case RED -> { red.setWins(red.getWins() + delta); blue.setLosses(blue.getLosses() + delta); }
            case BLUE -> { blue.setWins(blue.getWins() + delta); red.setLosses(red.getLosses() + delta); }
            case DRAW -> { red.setDraws(red.getDraws() + delta); blue.setDraws(blue.getDraws() + delta); }
            case PENDING -> { }
        }
    }
}
