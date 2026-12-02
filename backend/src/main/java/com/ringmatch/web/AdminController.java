package com.ringmatch.web;

import com.ringmatch.common.PageResponse;
import com.ringmatch.dto.AuthDtos.ActiveRequest;
import com.ringmatch.dto.AuthDtos.UserDto;
import com.ringmatch.dto.DocumentDtos.DocumentDto;
import com.ringmatch.dto.DocumentDtos.ReviewRequest;
import com.ringmatch.dto.EventDtos.StatsDto;
import com.ringmatch.model.Enums.DocumentStatus;
import com.ringmatch.model.Enums.Role;
import com.ringmatch.security.CurrentUser;
import com.ringmatch.service.AdminService;
import com.ringmatch.service.DocumentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPERADMIN')")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService admin;
    private final DocumentService documents;

    @GetMapping("/stats")
    public StatsDto stats() { return admin.stats(); }

    @GetMapping("/users")
    public PageResponse<UserDto> users(@RequestParam(required = false) Role role,
                                       @RequestParam(required = false) String q,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "20") int size) {
        return admin.users(role, q, page, size);
    }

    @PatchMapping("/users/{id}/active")
    public UserDto setActive(@PathVariable Long id, @Valid @RequestBody ActiveRequest r) {
        return admin.setActive(CurrentUser.get(), id, r.active());
    }

    @GetMapping("/documents")
    public List<DocumentDto> documents(@RequestParam(required = false) DocumentStatus status) {
        return documents.list(status);
    }

    @PatchMapping("/documents/{id}/review")
    public DocumentDto review(@PathVariable Long id, @Valid @RequestBody ReviewRequest r) {
        return documents.review(id, r);
    }
}
