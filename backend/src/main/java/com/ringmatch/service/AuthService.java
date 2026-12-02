package com.ringmatch.service;

import com.ringmatch.common.AgeUtils;
import com.ringmatch.common.ApiException;
import com.ringmatch.dto.AuthDtos.*;
import com.ringmatch.model.Boxer;
import com.ringmatch.model.CoachProfile;
import com.ringmatch.model.Enums.Role;
import com.ringmatch.model.User;
import com.ringmatch.repository.BoxerRepository;
import com.ringmatch.repository.CoachProfileRepository;
import com.ringmatch.repository.UserRepository;
import com.ringmatch.security.AuthUser;
import com.ringmatch.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final BoxerRepository boxers;
    private final CoachProfileRepository coaches;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Lookup lookup;

    @Transactional
    public AuthResponse registerBoxer(RegisterBoxerRequest r) {
        // RN-01: registro independiente solo para mayores de edad.
        if (AgeUtils.age(r.birthDate()) < AgeUtils.ADULT_AGE) {
            throw ApiException.badRequest("Debes tener al menos 18 años para registrarte. "
                    + "Si eres menor de edad, tu entrenador puede registrarte en su roster.");
        }
        User user = newUser(r.email(), r.password(), r.firstName(), r.lastName(), null, Role.BOXER);

        Boxer b = new Boxer();
        b.setUser(user);
        b.setFirstName(user.getFirstName());
        b.setLastName(user.getLastName());
        b.setBirthDate(r.birthDate());
        b.setGender(r.gender());
        boxers.save(b);
        return token(user);
    }

    @Transactional
    public AuthResponse registerCoach(RegisterCoachRequest r) {
        User user = newUser(r.email(), r.password(), r.firstName(), r.lastName(), r.phone(), Role.COACH);
        CoachProfile c = new CoachProfile();
        c.setUser(user);
        coaches.save(c);
        return token(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest r) {
        User user = users.findByEmailIgnoreCase(r.email().trim())
                .filter(u -> encoder.matches(r.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos."));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Tu cuenta está desactivada. Contacta al administrador.");
        }
        return token(user);
    }

    @Transactional(readOnly = true)
    public UserDto me(AuthUser au) {
        return Mapper.user(lookup.user(au.id()));
    }

    private User newUser(String email, String password, String first, String last, String phone, Role role) {
        String normalized = email.trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(normalized)) {
            throw ApiException.conflict("Ya existe una cuenta con ese correo.");
        }
        User u = new User();
        u.setEmail(normalized);
        u.setPasswordHash(encoder.encode(password));
        u.setFirstName(first.trim());
        u.setLastName(last.trim());
        u.setPhone(phone == null || phone.isBlank() ? null : phone.trim());
        u.setRole(role);
        return users.save(u);
    }

    private AuthResponse token(User u) {
        return new AuthResponse(jwt.generate(u), jwt.ttlSeconds(), Mapper.user(u));
    }
}
