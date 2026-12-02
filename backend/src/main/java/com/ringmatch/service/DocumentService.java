package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import com.ringmatch.dto.DocumentDtos.DocumentDto;
import com.ringmatch.dto.DocumentDtos.ReviewRequest;
import com.ringmatch.dto.ProfileDtos.DocumentSummary;
import com.ringmatch.model.*;
import com.ringmatch.model.Enums.DocumentStatus;
import com.ringmatch.model.Enums.Role;
import com.ringmatch.model.Enums.VerificationStatus;
import com.ringmatch.repository.DocumentTypeRepository;
import com.ringmatch.repository.StoredDocumentRepository;
import com.ringmatch.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

/** Carga, descarga protegida y revisión de documentos (RF-12, RF-17, RF-21, RF-26). */
@Service
@RequiredArgsConstructor
public class DocumentService {
    private final StoredDocumentRepository documents;
    private final DocumentTypeRepository types;
    private final FileStorageService storage;
    private final Lookup lookup;

    @Transactional
    public DocumentSummary upload(AuthUser au, String typeCode, Long boxerId, MultipartFile file) {
        DocumentType type = types.findByCode(typeCode)
                .orElseThrow(() -> ApiException.badRequest("Tipo de documento no válido."));
        User uploader = lookup.user(au.id());
        StoredDocument doc = new StoredDocument();
        doc.setDocumentType(type);
        doc.setUploadedBy(uploader);

        switch (typeCode) {
            case Catalogs.BIRTH_CERTIFICATE -> {
                Boxer boxer;
                if (au.is(Role.BOXER)) {
                    boxer = lookup.boxerOf(au);
                } else if (au.is(Role.COACH)) {
                    if (boxerId == null) throw ApiException.badRequest("Indica el peleador.");
                    boxer = lookup.rosterBoxer(lookup.coachOf(au), boxerId);
                } else {
                    throw ApiException.forbidden("No puedes subir actas de nacimiento.");
                }
                persist(doc, file);
                doc.setBoxer(boxer);
                documents.save(doc);
                boxer.setBirthCertificate(doc);
                boxer.setVerificationStatus(VerificationStatus.PENDING);
            }
            case Catalogs.COACH_LICENSE -> {
                if (!au.is(Role.COACH)) throw ApiException.forbidden("Solo los entrenadores suben licencias.");
                CoachProfile coach = lookup.coachOf(au);
                persist(doc, file);
                doc.setCoach(coach);
                documents.save(doc);
                coach.setLicenseDocument(doc);
                coach.setVerificationStatus(VerificationStatus.PENDING);
            }
            default -> throw ApiException.badRequest("Este tipo de documento no se puede subir desde aquí.");
        }
        return Mapper.docSummary(doc);
    }

    private void persist(StoredDocument doc, MultipartFile file) {
        FileStorageService.Saved saved = storage.save(file);
        String original = file.getOriginalFilename() == null ? "documento" : file.getOriginalFilename();
        doc.setOriginalName(original.length() > 200 ? original.substring(0, 200) : original);
        doc.setStoredName(saved.storedName());
        doc.setContentType(saved.contentType());
        doc.setSizeBytes(saved.size());
    }

    public record FileData(Resource resource, String contentType, String fileName) {}

    /** Solo el dueño, su entrenador o el SuperAdmin pueden descargar el archivo. */
    @Transactional(readOnly = true)
    public FileData download(AuthUser au, Long id) {
        StoredDocument d = documents.findById(id).orElseThrow(() -> ApiException.notFound("Documento no encontrado."));
        if (!canAccess(au, d)) {
            throw ApiException.notFound("Documento no encontrado.");
        }
        return new FileData(storage.load(d.getStoredName()), d.getContentType(), d.getOriginalName());
    }

    private boolean canAccess(AuthUser au, StoredDocument d) {
        if (au.is(Role.SUPERADMIN) || d.getUploadedBy().getId().equals(au.id())) return true;
        Boxer b = d.getBoxer();
        if (b != null) {
            if (b.getUser() != null && b.getUser().getId().equals(au.id())) return true;
            if (b.getCoach() != null && b.getCoach().getUser().getId().equals(au.id())) return true;
        }
        CoachProfile c = d.getCoach();
        return c != null && c.getUser().getId().equals(au.id());
    }

    @Transactional(readOnly = true)
    public List<DocumentDto> list(DocumentStatus status) {
        var list = status == null ? documents.findAllByOrderByUploadedAtDesc()
                : documents.findByStatusOrderByUploadedAtAsc(status);
        return list.stream().map(Mapper::document).toList();
    }

    @Transactional
    public DocumentDto review(Long id, ReviewRequest r) {
        if (r.status() == DocumentStatus.PENDING) {
            throw ApiException.badRequest("El dictamen debe ser APPROVED o REJECTED.");
        }
        if (r.status() == DocumentStatus.REJECTED && (r.notes() == null || r.notes().isBlank())) {
            throw ApiException.badRequest("Indica el motivo del rechazo.");
        }
        StoredDocument d = documents.findById(id).orElseThrow(() -> ApiException.notFound("Documento no encontrado."));
        d.setStatus(r.status());
        d.setReviewNotes(r.notes() == null || r.notes().isBlank() ? null : r.notes().trim());
        d.setReviewedAt(LocalDateTime.now());

        VerificationStatus v = r.status() == DocumentStatus.APPROVED ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;
        // Solo el documento vigente determina la verificación del peleador o entrenador.
        Boxer b = d.getBoxer();
        if (b != null && b.getBirthCertificate() != null && b.getBirthCertificate().getId().equals(d.getId())) {
            b.setVerificationStatus(v);
        }
        CoachProfile c = d.getCoach();
        if (c != null && c.getLicenseDocument() != null && c.getLicenseDocument().getId().equals(d.getId())) {
            c.setVerificationStatus(v);
        }
        return Mapper.document(d);
    }
}
