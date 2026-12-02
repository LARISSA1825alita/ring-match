package com.ringmatch.dto;

import com.ringmatch.model.Enums.Gender;
import jakarta.validation.constraints.*;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record WeightCategoryRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 60) String name,
            @NotNull(message = "El sexo es obligatorio") Gender gender,
            @NotNull(message = "El peso mínimo es obligatorio") @PositiveOrZero @Max(200) Double minKg,
            @NotNull(message = "El peso máximo es obligatorio") @Positive @Max(250) Double maxKg) {}

    public record WeightCategoryDto(Long id, String name, Gender gender, double minKg, double maxKg) {}

    public record CommissionRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 150) String name,
            @NotBlank(message = "Las siglas son obligatorias") @Size(max = 20) String acronym,
            Long stateId) {}

    public record CommissionDto(Long id, String name, String acronym, Long stateId, String stateName) {}

    public record StateRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String name,
            @NotBlank(message = "La clave es obligatoria") @Size(max = 10) String code) {}

    public record StateDto(Long id, String name, String code) {}

    public record MunicipalityRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String name,
            @NotNull(message = "El estado es obligatorio") Long stateId) {}

    public record MunicipalityDto(Long id, String name, Long stateId, String stateName) {}

    public record DocumentTypeRequest(
            @NotBlank(message = "La clave es obligatoria") @Pattern(regexp = "^[A-Z_]{3,40}$", message = "Usa MAYÚSCULAS y guiones bajos") String code,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 100) String name,
            @Size(max = 255) String description) {}

    public record DocumentTypeDto(Long id, String code, String name, String description) {}
}
