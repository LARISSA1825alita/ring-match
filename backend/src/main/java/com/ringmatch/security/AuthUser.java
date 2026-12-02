package com.ringmatch.security;

import com.ringmatch.model.Enums.Role;

/** Usuario autenticado que viaja en el SecurityContext. */
public record AuthUser(Long id, String email, Role role) {
    public boolean is(Role r) {
        return role == r;
    }
}
