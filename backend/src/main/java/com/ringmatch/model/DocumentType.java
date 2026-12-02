package com.ringmatch.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "document_types")
@Getter @Setter @NoArgsConstructor
public class DocumentType {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Código usado por las reglas del sistema, p. ej. BIRTH_CERTIFICATE. */
    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    public DocumentType(String code, String name, String description) {
        this.code = code;
        this.name = name;
        this.description = description;
    }
}
