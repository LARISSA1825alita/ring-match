package com.ringmatch.web;

import com.ringmatch.dto.CatalogDtos.*;
import com.ringmatch.service.CatalogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Lectura pública; escritura solo para SUPERADMIN (RF-07 a RF-11). */
@RestController
@RequestMapping("/api/catalogs")
@RequiredArgsConstructor
public class CatalogController {
    private static final String ADMIN = "hasRole('SUPERADMIN')";
    private final CatalogService catalogs;

    // Categorías de peso
    @GetMapping("/weight-categories")
    public List<WeightCategoryDto> categories() { return catalogs.listCategories(); }

    @PostMapping("/weight-categories") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.CREATED)
    public WeightCategoryDto createCategory(@Valid @RequestBody WeightCategoryRequest r) { return catalogs.saveCategory(null, r); }

    @PutMapping("/weight-categories/{id}") @PreAuthorize(ADMIN)
    public WeightCategoryDto updateCategory(@PathVariable Long id, @Valid @RequestBody WeightCategoryRequest r) { return catalogs.saveCategory(id, r); }

    @DeleteMapping("/weight-categories/{id}") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) { catalogs.deleteCategory(id); }

    // Comisiones
    @GetMapping("/commissions")
    public List<CommissionDto> commissions() { return catalogs.listCommissions(); }

    @PostMapping("/commissions") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.CREATED)
    public CommissionDto createCommission(@Valid @RequestBody CommissionRequest r) { return catalogs.saveCommission(null, r); }

    @PutMapping("/commissions/{id}") @PreAuthorize(ADMIN)
    public CommissionDto updateCommission(@PathVariable Long id, @Valid @RequestBody CommissionRequest r) { return catalogs.saveCommission(id, r); }

    @DeleteMapping("/commissions/{id}") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCommission(@PathVariable Long id) { catalogs.deleteCommission(id); }

    // Estados
    @GetMapping("/states")
    public List<StateDto> states() { return catalogs.listStates(); }

    @PostMapping("/states") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.CREATED)
    public StateDto createState(@Valid @RequestBody StateRequest r) { return catalogs.saveState(null, r); }

    @PutMapping("/states/{id}") @PreAuthorize(ADMIN)
    public StateDto updateState(@PathVariable Long id, @Valid @RequestBody StateRequest r) { return catalogs.saveState(id, r); }

    @DeleteMapping("/states/{id}") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteState(@PathVariable Long id) { catalogs.deleteState(id); }

    // Municipios
    @GetMapping("/municipalities")
    public List<MunicipalityDto> municipalities(@RequestParam(required = false) Long stateId) { return catalogs.listMunicipalities(stateId); }

    @PostMapping("/municipalities") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.CREATED)
    public MunicipalityDto createMunicipality(@Valid @RequestBody MunicipalityRequest r) { return catalogs.saveMunicipality(null, r); }

    @PutMapping("/municipalities/{id}") @PreAuthorize(ADMIN)
    public MunicipalityDto updateMunicipality(@PathVariable Long id, @Valid @RequestBody MunicipalityRequest r) { return catalogs.saveMunicipality(id, r); }

    @DeleteMapping("/municipalities/{id}") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMunicipality(@PathVariable Long id) { catalogs.deleteMunicipality(id); }

    // Tipos de documento
    @GetMapping("/document-types")
    public List<DocumentTypeDto> documentTypes() { return catalogs.listDocumentTypes(); }

    @PostMapping("/document-types") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.CREATED)
    public DocumentTypeDto createDocumentType(@Valid @RequestBody DocumentTypeRequest r) { return catalogs.saveDocumentType(null, r); }

    @PutMapping("/document-types/{id}") @PreAuthorize(ADMIN)
    public DocumentTypeDto updateDocumentType(@PathVariable Long id, @Valid @RequestBody DocumentTypeRequest r) { return catalogs.saveDocumentType(id, r); }

    @DeleteMapping("/document-types/{id}") @PreAuthorize(ADMIN) @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocumentType(@PathVariable Long id) { catalogs.deleteDocumentType(id); }
}
