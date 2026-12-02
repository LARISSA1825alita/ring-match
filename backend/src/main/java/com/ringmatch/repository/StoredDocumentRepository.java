package com.ringmatch.repository;

import com.ringmatch.model.Enums.DocumentStatus;
import com.ringmatch.model.StoredDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StoredDocumentRepository extends JpaRepository<StoredDocument, Long> {
    List<StoredDocument> findByStatusOrderByUploadedAtAsc(DocumentStatus status);

    List<StoredDocument> findAllByOrderByUploadedAtDesc();

    long countByStatus(DocumentStatus status);

    boolean existsByDocumentTypeId(Long documentTypeId);
}
