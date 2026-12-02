package com.ringmatch.dto;

import com.ringmatch.dto.ProfileDtos.BoxerDto;
import com.ringmatch.model.Enums.ApplicationStatus;
import com.ringmatch.model.Enums.BoutResult;
import com.ringmatch.model.Enums.EventStatus;
import com.ringmatch.model.Enums.Gender;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class EventDtos {
    private EventDtos() {}

    public record EventRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 150) String name,
            @Size(max = 2000) String description,
            @NotNull(message = "La fecha del evento es obligatoria") @Future(message = "La fecha debe ser futura") LocalDateTime eventDate,
            @NotNull(message = "La fecha límite es obligatoria") LocalDate applicationDeadline,
            @NotBlank(message = "La sede es obligatoria") @Size(max = 200) String venue,
            Long municipalityId,
            Long commissionId) {}

    public record EventDto(Long id, String name, String description, LocalDateTime eventDate,
                           LocalDate applicationDeadline, String venue, Long municipalityId,
                           String municipalityName, Long stateId, String stateName, Long commissionId,
                           String commissionName, EventStatus status, Long organizerId, Long organizerUserId, String organizerName,
                           String gymName, long applicationsCount, long boutsCount, boolean applicationsOpen) {}

    public record StatusRequest(@NotNull(message = "El estado es obligatorio") EventStatus status) {}

    public record ApplyRequest(Long boxerId) {}

    public record ApplicationDto(Long id, Long eventId, String eventName, LocalDateTime eventDate,
                                 EventStatus eventStatus, BoxerDto boxer, ApplicationStatus status,
                                 LocalDateTime appliedAt, String appliedByName, boolean hasBout) {}

    public record ApplicationStatusRequest(@NotNull(message = "El estado es obligatorio") ApplicationStatus status) {}

    /** Datos públicos de un peleador: nunca incluye documentos ni contacto. */
    public record BoxerCard(Long id, String fullName, int age, boolean minor, Gender gender, Double weightKg,
                            String categoryName, int yearsExperience, int wins, int losses, int draws,
                            String gymName) {}

    public record BoutDto(Long id, Long eventId, int boutOrder, int rounds, String weightCategoryName,
                          BoxerCard red, BoxerCard blue, BoutResult result, int compatibilityScore) {}

    public record CreateBoutRequest(@NotNull(message = "Elige la esquina roja") Long redBoxerId,
                                    @NotNull(message = "Elige la esquina azul") Long blueBoxerId,
                                    @Min(value = 1, message = "Mínimo 1 round") @Max(value = 5, message = "Máximo 5 rounds") Integer rounds) {}

    public record ResultRequest(@NotNull(message = "El resultado es obligatorio") BoutResult result) {}

    public record MoveRequest(@NotNull @Pattern(regexp = "UP|DOWN") String direction) {}

    public record MatchSuggestion(BoxerCard red, BoxerCard blue, int score, double weightDiffKg, int ageDiff,
                                  int boutsDiff, int experienceDiff, List<String> warnings) {}

    public record StatsDto(long boxers, long coaches, long admins, long pendingDocuments, long verifiedCoaches,
                           Map<EventStatus, Long> eventsByStatus) {}
}
