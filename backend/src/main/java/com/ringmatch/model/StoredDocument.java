package com.ringmatch.model;

import com.ringmatch.model.Enums.DocumentStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/** Metadatos de un archivo subido. El archivo vive en el volumen de uploads. */
@Entity
@Table(name = "documents")
@Getter @Setter @NoArgsConstructor
public class StoredDocument {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private DocumentType documentType;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User uploadedBy;

    /** Peleador al que pertenece (actas de nacimiento). */
    @ManyToOne(fetch = FetchType.LAZY)
    private Boxer boxer;

    /** Entrenador al que pertenece (licencias). */
    @ManyToOne(fetch = FetchType.LAZY)
    private CoachProfile coach;

    @Column(nullable = false, length = 200)
    private String originalName;

    @Column(nullable = false, unique = true, length = 80)
    private String storedName;

    @Column(nullable = false, length = 60)
    private String contentType;

    private long sizeBytes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DocumentStatus status = DocumentStatus.PENDING;

    @Column(length = 500)
    private String reviewNotes;

    private LocalDateTime reviewedAt;

    @CreationTimestamp
    private LocalDateTime uploadedAt;
}
