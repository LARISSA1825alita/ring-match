package com.ringmatch.repository;

import com.ringmatch.model.DocumentType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentTypeRepository extends JpaRepository<DocumentType, Long> {
    Optional<DocumentType> findByCode(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    List<DocumentType> findAllByOrderByNameAsc();
}
