package com.ringmatch.web;

import com.ringmatch.dto.ProfileDtos.DocumentSummary;
import com.ringmatch.security.CurrentUser;
import com.ringmatch.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {
    private final DocumentService documents;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('BOXER','COACH')")
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentSummary upload(@RequestParam("type") String type,
                                  @RequestParam(value = "boxerId", required = false) Long boxerId,
                                  @RequestParam("file") MultipartFile file) {
        return documents.upload(CurrentUser.get(), type, boxerId, file);
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        DocumentService.FileData f = documents.download(CurrentUser.get(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(f.fileName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(f.resource());
    }
}
