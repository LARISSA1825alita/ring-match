package com.ringmatch.web;

import com.ringmatch.dto.ProfileDtos.*;
import com.ringmatch.security.CurrentUser;
import com.ringmatch.service.BoxerService;
import com.ringmatch.service.CoachService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProfileController {
    private final BoxerService boxers;
    private final CoachService coaches;

    // ---------- Boxeador ----------
    @GetMapping("/boxers/me") @PreAuthorize("hasRole('BOXER')")
    public BoxerDto boxerMe() { return boxers.me(CurrentUser.get()); }

    @PutMapping("/boxers/me") @PreAuthorize("hasRole('BOXER')")
    public BoxerDto updateBoxerMe(@Valid @RequestBody BoxerProfileRequest r) { return boxers.updateMe(CurrentUser.get(), r); }

    // ---------- Entrenador ----------
    @GetMapping("/coaches/me") @PreAuthorize("hasRole('COACH')")
    public CoachDto coachMe() { return coaches.me(CurrentUser.get()); }

    @PutMapping("/coaches/me") @PreAuthorize("hasRole('COACH')")
    public CoachDto updateCoachMe(@Valid @RequestBody CoachProfileRequest r) { return coaches.updateMe(CurrentUser.get(), r); }

    @PutMapping("/coaches/me/gym") @PreAuthorize("hasRole('COACH')")
    public GymDto saveGym(@Valid @RequestBody GymRequest r) { return coaches.saveGym(CurrentUser.get(), r); }

    @GetMapping("/gyms")
    public List<GymDto> gyms() { return coaches.listGyms(); }

    // ---------- Roster ----------
    @GetMapping("/coaches/me/boxers") @PreAuthorize("hasRole('COACH')")
    public List<BoxerDto> roster() { return boxers.roster(CurrentUser.get()); }

    @PostMapping("/coaches/me/boxers") @PreAuthorize("hasRole('COACH')") @ResponseStatus(HttpStatus.CREATED)
    public BoxerDto addBoxer(@Valid @RequestBody RosterBoxerRequest r) { return boxers.addToRoster(CurrentUser.get(), r); }

    @PutMapping("/coaches/me/boxers/{id}") @PreAuthorize("hasRole('COACH')")
    public BoxerDto updateBoxer(@PathVariable Long id, @Valid @RequestBody RosterBoxerRequest r) {
        return boxers.updateRoster(CurrentUser.get(), id, r);
    }

    @DeleteMapping("/coaches/me/boxers/{id}") @PreAuthorize("hasRole('COACH')") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBoxer(@PathVariable Long id) { boxers.removeFromRoster(CurrentUser.get(), id); }

    @PostMapping(value = "/coaches/me/boxers/bulk", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('COACH')")
    public BulkResult bulk(@RequestParam("file") MultipartFile file) { return boxers.bulk(CurrentUser.get(), file); }

    @GetMapping("/coaches/me/boxers/template.csv") @PreAuthorize("hasRole('COACH')")
    public ResponseEntity<byte[]> template() {
        String csv = BoxerService.CSV_HEADER + "\n"
                + "Juan,Pérez López,2001-05-14,M,63.5,3,8,2,0,\n"
                + "Ana,Ruiz Soto,2011-02-20,F,48.0,1,2,1,0,María Soto\n";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=plantilla_roster.csv")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
