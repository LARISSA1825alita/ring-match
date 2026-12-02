package com.ringmatch.dto;

import com.ringmatch.model.Enums.DocumentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class DocumentDtos {
    private DocumentDtos() {}

    /** Documento para la bandeja de revisión del SuperAdmin. */
    public record DocumentDto(Long id, String typeCode, String typeName, String originalName, String contentType,
                              long sizeBytes, DocumentStatus status, String reviewNotes,
                              LocalDateTime uploadedAt, LocalDateTime reviewedAt, String uploadedByName,
                              String subjectKind, String subjectName, LocalDate subjectBirthDate,
                              Integer subjectAge, String licenseNumber) {}

    public record ReviewRequest(@NotNull(message = "El dictamen es obligatorio") DocumentStatus status,
                                @Size(max = 500) String notes) {}
}
