package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import com.ringmatch.common.PageResponse;
import com.ringmatch.dto.AuthDtos.UserDto;
import com.ringmatch.dto.EventDtos.StatsDto;
import com.ringmatch.model.Enums.*;
import com.ringmatch.model.User;
import com.ringmatch.repository.*;
import com.ringmatch.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.Map;

/** Gestión de usuarios e indicadores (RF-13, RF-14). */
@Service
@RequiredArgsConstructor
public class AdminService {
    private final UserRepository users;
    private final BoxerRepository boxers;
    private final CoachProfileRepository coaches;
    private final StoredDocumentRepository documents;
    private final EventRepository events;
    private final Lookup lookup;

    @Transactional(readOnly = true)
    public PageResponse<UserDto> users(Role role, String q, int page, int size) {
        String query = q == null || q.isBlank() ? null : q.trim();
        return PageResponse.of(users.search(role, query, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))),
                Mapper::user);
    }

    @Transactional
    public UserDto setActive(AuthUser au, Long id, boolean active) {
        if (au.id().equals(id) && !active) {
            throw ApiException.badRequest("No puedes desactivar tu propia cuenta.");
        }
        User u = lookup.user(id);
        u.setActive(active);
        return Mapper.user(u);
    }

    @Transactional(readOnly = true)
    public StatsDto stats() {
        Map<EventStatus, Long> byStatus = new EnumMap<>(EventStatus.class);
        for (EventStatus s : EventStatus.values()) byStatus.put(s, events.countByStatus(s));
        return new StatsDto(boxers.countByActiveTrue(), users.countByRole(Role.COACH), users.countByRole(Role.SUPERADMIN),
                documents.countByStatus(DocumentStatus.PENDING), coaches.countByVerificationStatus(VerificationStatus.VERIFIED),
                byStatus);
    }
}
