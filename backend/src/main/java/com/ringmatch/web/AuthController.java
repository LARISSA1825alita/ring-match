package com.ringmatch.web;

import com.ringmatch.dto.AuthDtos.*;
import com.ringmatch.security.CurrentUser;
import com.ringmatch.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService auth;

    @PostMapping("/register/boxer")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registerBoxer(@Valid @RequestBody RegisterBoxerRequest r) {
        return auth.registerBoxer(r);
    }

    @PostMapping("/register/coach")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse registerCoach(@Valid @RequestBody RegisterCoachRequest r) {
        return auth.registerCoach(r);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) {
        return auth.login(r);
    }

    @GetMapping("/me")
    public UserDto me() {
        return auth.me(CurrentUser.get());
    }
}
