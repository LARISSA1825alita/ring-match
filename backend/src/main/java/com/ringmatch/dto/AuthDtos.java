package com.ringmatch.dto;

import com.ringmatch.common.StrongPassword;
import com.ringmatch.model.Enums.Gender;
import com.ringmatch.model.Enums.Role;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterBoxerRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String firstName,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 100) String lastName,
            @NotBlank(message = "El correo es obligatorio") @Email(message = "Correo inválido") @Size(max = 120) String email,
            @NotBlank(message = "La contraseña es obligatoria") @StrongPassword String password,
            @NotNull(message = "La fecha de nacimiento es obligatoria") @Past(message = "La fecha debe ser pasada") LocalDate birthDate,
            @NotNull(message = "El sexo es obligatorio") Gender gender) {}

    public record RegisterCoachRequest(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 80) String firstName,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 100) String lastName,
            @NotBlank(message = "El correo es obligatorio") @Email(message = "Correo inválido") @Size(max = 120) String email,
            @Pattern(regexp = "^$|^[0-9+ ()-]{7,20}$", message = "Teléfono inválido") String phone,
            @NotBlank(message = "La contraseña es obligatoria") @StrongPassword String password) {}

    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio") @Email(message = "Correo inválido") String email,
            @NotBlank(message = "La contraseña es obligatoria") String password) {}

    public record UserDto(Long id, String email, String firstName, String lastName, String phone,
                          Role role, boolean active, LocalDateTime createdAt) {}

    public record AuthResponse(String token, long expiresIn, UserDto user) {}

    public record ActiveRequest(@NotNull Boolean active) {}
}
