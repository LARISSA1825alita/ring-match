package com.ringmatch.dto;

import com.ringmatch.dto.AuthDtos.UserDto;
import com.ringmatch.model.Enums.DocumentStatus;
import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.Enums.VerificationStatus;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ProfileDtos {
    private ProfileDtos() {}

    public record DocumentSummary(Long id, String originalName, DocumentStatus status, String reviewNotes,
                                  LocalDateTime uploadedAt) {}

    public record BoxerDto(Long id, String firstName, String lastName, String fullName, LocalDate birthDate,
                           int age, boolean minor, Gender gender, Double currentWeightKg,
                           Long weightCategoryId, String weightCategoryName,
                           int yearsExperience, int wins, int losses, int draws, String guardianName,
                           VerificationStatus verificationStatus, Long gymId, String gymName,
                           Long coachId, String coachName, boolean independent,
                           DocumentSummary birthCertificate) {}

    /** Edición del perfil propio del boxeador independiente. */
    public record BoxerProfileRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String firstName,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 100) String lastName,
            @NotNull(message = "El peso es obligatorio") @DecimalMin(value = "30", message = "Peso mínimo 30 kg") @DecimalMax(value = "150", message = "Peso máximo 150 kg") Double currentWeightKg,
            Long gymId,
            @NotNull @Min(0) @Max(40) Integer yearsExperience,
            @NotNull @Min(0) @Max(500) Integer wins,
            @NotNull @Min(0) @Max(500) Integer losses,
            @NotNull @Min(0) @Max(500) Integer draws) {}

    /** Alta/edición de peleador del roster del entrenador. */
    public record RosterBoxerRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String firstName,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 100) String lastName,
            @NotNull(message = "La fecha de nacimiento es obligatoria") @Past LocalDate birthDate,
            @NotNull(message = "El sexo es obligatorio") Gender gender,
            @NotNull(message = "El peso es obligatorio") @DecimalMin(value = "30", message = "Peso mínimo 30 kg") @DecimalMax(value = "150", message = "Peso máximo 150 kg") Double currentWeightKg,
            @NotNull @Min(0) @Max(40) Integer yearsExperience,
            @NotNull @Min(0) @Max(500) Integer wins,
            @NotNull @Min(0) @Max(500) Integer losses,
            @NotNull @Min(0) @Max(500) Integer draws,
            @Size(max = 150) String guardianName) {}

    public record BulkError(int row, String message) {}

    public record BulkResult(int created, List<BulkError> errors) {}

    public record GymRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String name,
            @Size(max = 200) String address,
            @Pattern(regexp = "^$|^[0-9+ ()-]{7,20}$", message = "Teléfono inválido") String phone,
            Long municipalityId) {}

    public record GymDto(Long id, String name, String address, String phone, Long municipalityId,
                         String municipalityName, Long stateId, String stateName, String coachName) {}

    public record CoachDto(Long id, UserDto user, String licenseNumber, String affiliationNumber,
                           Long commissionId, String commissionName, VerificationStatus verificationStatus,
                           DocumentSummary licenseDocument, GymDto gym) {}

    public record CoachProfileRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String firstName,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 100) String lastName,
            @Pattern(regexp = "^$|^[0-9+ ()-]{7,20}$", message = "Teléfono inválido") String phone,
            @NotBlank(message = "El número de licencia es obligatorio") @Size(max = 40) String licenseNumber,
            @NotBlank(message = "El número de afiliación es obligatorio") @Size(max = 40) String affiliationNumber,
            @NotNull(message = "La comisión es obligatoria") Long commissionId) {}
}
