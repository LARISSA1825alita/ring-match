package com.ringmatch.web;

import com.ringmatch.common.PageResponse;
import com.ringmatch.dto.EventDtos.*;
import com.ringmatch.security.CurrentUser;
import com.ringmatch.service.EventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class EventController {
    private static final String COACH = "hasRole('COACH')";
    private final EventService events;

    // ---------- Eventos ----------
    @GetMapping("/events")
    public PageResponse<EventDto> list(@RequestParam(required = false) String q,
                                       @RequestParam(required = false) Long stateId,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "12") int size) {
        return events.listPublic(q, stateId, page, size);
    }

    @GetMapping("/events/mine") @PreAuthorize(COACH)
    public List<EventDto> mine() { return events.mine(CurrentUser.get()); }

    @GetMapping("/events/{id}")
    public EventDto get(@PathVariable Long id) { return events.get(id); }

    @PostMapping("/events") @PreAuthorize(COACH) @ResponseStatus(HttpStatus.CREATED)
    public EventDto create(@Valid @RequestBody EventRequest r) { return events.create(CurrentUser.get(), r); }

    @PutMapping("/events/{id}") @PreAuthorize(COACH)
    public EventDto update(@PathVariable Long id, @Valid @RequestBody EventRequest r) {
        return events.update(CurrentUser.get(), id, r);
    }

    @PatchMapping("/events/{id}/status") @PreAuthorize(COACH)
    public EventDto status(@PathVariable Long id, @Valid @RequestBody StatusRequest r) {
        return events.changeStatus(CurrentUser.get(), id, r.status());
    }

    // ---------- Postulaciones ----------
    @PostMapping("/events/{id}/applications") @PreAuthorize("hasAnyRole('BOXER','COACH')") @ResponseStatus(HttpStatus.CREATED)
    public ApplicationDto apply(@PathVariable Long id, @RequestBody(required = false) ApplyRequest r) {
        return events.apply(CurrentUser.get(), id, r);
    }

    @GetMapping("/applications/mine") @PreAuthorize("hasAnyRole('BOXER','COACH')")
    public List<ApplicationDto> myApplications() { return events.myApplications(CurrentUser.get()); }

    @DeleteMapping("/applications/{id}") @PreAuthorize("hasAnyRole('BOXER','COACH')") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@PathVariable Long id) { events.withdraw(CurrentUser.get(), id); }

    @GetMapping("/events/{id}/applications") @PreAuthorize(COACH)
    public List<ApplicationDto> eventApplications(@PathVariable Long id) {
        return events.eventApplications(CurrentUser.get(), id);
    }

    @PatchMapping("/applications/{id}") @PreAuthorize(COACH)
    public ApplicationDto setStatus(@PathVariable Long id, @Valid @RequestBody ApplicationStatusRequest r) {
        return events.setApplicationStatus(CurrentUser.get(), id, r.status());
    }

    // ---------- Matchmaking y cartelera ----------
    @GetMapping("/events/{id}/match-suggestions") @PreAuthorize(COACH)
    public List<MatchSuggestion> suggestions(@PathVariable Long id) { return events.suggestions(CurrentUser.get(), id); }

    @GetMapping("/events/{id}/bouts")
    public List<BoutDto> bouts(@PathVariable Long id) { return events.bouts(id); }

    @PostMapping("/events/{id}/bouts") @PreAuthorize(COACH) @ResponseStatus(HttpStatus.CREATED)
    public BoutDto createBout(@PathVariable Long id, @Valid @RequestBody CreateBoutRequest r) {
        return events.createBout(CurrentUser.get(), id, r);
    }

    @DeleteMapping("/bouts/{id}") @PreAuthorize(COACH) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBout(@PathVariable Long id) { events.deleteBout(CurrentUser.get(), id); }

    @PatchMapping("/bouts/{id}/order") @PreAuthorize(COACH)
    public List<BoutDto> move(@PathVariable Long id, @Valid @RequestBody MoveRequest r) {
        return events.move(CurrentUser.get(), id, r.direction());
    }

    @PatchMapping("/bouts/{id}/result") @PreAuthorize(COACH)
    public BoutDto result(@PathVariable Long id, @Valid @RequestBody ResultRequest r) {
        return events.setResult(CurrentUser.get(), id, r.result());
    }
}
