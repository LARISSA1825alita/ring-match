package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import com.ringmatch.dto.CatalogDtos.*;
import com.ringmatch.model.*;
import com.ringmatch.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/** CRUD de catálogos (RF-07 a RF-11). */
@Service
@RequiredArgsConstructor
@Transactional
public class CatalogService {
    private final WeightCategoryRepository categories;
    private final CommissionRepository commissions;
    private final StateRepository states;
    private final MunicipalityRepository municipalities;
    private final DocumentTypeRepository documentTypes;
    private final BoxerRepository boxers;
    private final BoutRepository bouts;
    private final CoachProfileRepository coaches;
    private final EventRepository events;
    private final GymRepository gyms;
    private final StoredDocumentRepository documents;
    private final Lookup lookup;

    // ---------- Categorías de peso ----------
    @Transactional(readOnly = true)
    public List<WeightCategoryDto> listCategories() {
        return categories.findAllByOrderByGenderAscMinKgAsc().stream().map(Mapper::category).toList();
    }

    public WeightCategoryDto saveCategory(Long id, WeightCategoryRequest r) {
        if (r.minKg() >= r.maxKg()) {
            throw ApiException.badRequest("El peso mínimo debe ser menor que el máximo.");
        }
        boolean overlaps = categories.findByGenderOrderByMinKgAsc(r.gender()).stream()
                .filter(c -> !Objects.equals(c.getId(), id))
                .anyMatch(c -> r.minKg() < c.getMaxKg() && c.getMinKg() < r.maxKg());
        if (overlaps) {
            throw ApiException.conflict("El rango se traslapa con otra categoría del mismo sexo.");
        }
        WeightCategory c = id == null ? new WeightCategory()
                : categories.findById(id).orElseThrow(() -> ApiException.notFound("Categoría no encontrada."));
        c.setName(r.name().trim());
        c.setGender(r.gender());
        c.setMinKg(r.minKg());
        c.setMaxKg(r.maxKg());
        return Mapper.category(categories.save(c));
    }

    public void deleteCategory(Long id) {
        if (boxers.existsByWeightCategoryId(id) || bouts.existsByWeightCategoryId(id)) {
            throw ApiException.conflict("No se puede eliminar: la categoría está en uso.");
        }
        categories.deleteById(id);
    }

    // ---------- Comisiones ----------
    @Transactional(readOnly = true)
    public List<CommissionDto> listCommissions() {
        return commissions.findAllByOrderByNameAsc().stream().map(Mapper::commission).toList();
    }

    public CommissionDto saveCommission(Long id, CommissionRequest r) {
        if (commissions.existsByAcronymIgnoreCaseAndIdNot(r.acronym().trim(), id == null ? -1L : id)) {
            throw ApiException.conflict("Ya existe una comisión con esas siglas.");
        }
        Commission c = id == null ? new Commission()
                : commissions.findById(id).orElseThrow(() -> ApiException.notFound("Comisión no encontrada."));
        c.setName(r.name().trim());
        c.setAcronym(r.acronym().trim().toUpperCase());
        c.setState(lookup.stateOrNull(r.stateId()));
        return Mapper.commission(commissions.save(c));
    }

    public void deleteCommission(Long id) {
        if (coaches.existsByCommissionId(id) || events.existsByCommissionId(id)) {
            throw ApiException.conflict("No se puede eliminar: la comisión está asociada a entrenadores o eventos.");
        }
        commissions.deleteById(id);
    }

    // ---------- Estados ----------
    @Transactional(readOnly = true)
    public List<StateDto> listStates() {
        return states.findAllByOrderByNameAsc().stream().map(Mapper::state).toList();
    }

    public StateDto saveState(Long id, StateRequest r) {
        long other = id == null ? -1L : id;
        if (states.existsByNameIgnoreCaseAndIdNot(r.name().trim(), other)
                || states.existsByCodeIgnoreCaseAndIdNot(r.code().trim(), other)) {
            throw ApiException.conflict("Ya existe un estado con ese nombre o clave.");
        }
        State s = id == null ? new State()
                : states.findById(id).orElseThrow(() -> ApiException.notFound("Estado no encontrado."));
        s.setName(r.name().trim());
        s.setCode(r.code().trim().toUpperCase());
        return Mapper.state(states.save(s));
    }

    public void deleteState(Long id) {
        if (municipalities.existsByStateId(id) || commissions.existsByStateId(id)) {
            throw ApiException.conflict("No se puede eliminar: el estado tiene municipios o comisiones.");
        }
        states.deleteById(id);
    }

    // ---------- Municipios ----------
    @Transactional(readOnly = true)
    public List<MunicipalityDto> listMunicipalities(Long stateId) {
        var list = stateId == null ? municipalities.findAllByOrderByNameAsc()
                : municipalities.findByStateIdOrderByNameAsc(stateId);
        return list.stream().map(Mapper::municipality).toList();
    }

    public MunicipalityDto saveMunicipality(Long id, MunicipalityRequest r) {
        Municipality m = id == null ? new Municipality()
                : municipalities.findById(id).orElseThrow(() -> ApiException.notFound("Municipio no encontrado."));
        m.setName(r.name().trim());
        m.setState(lookup.stateOrNull(r.stateId()));
        return Mapper.municipality(municipalities.save(m));
    }

    public void deleteMunicipality(Long id) {
        if (gyms.existsByMunicipalityId(id) || events.existsByMunicipalityId(id)) {
            throw ApiException.conflict("No se puede eliminar: el municipio está en uso.");
        }
        municipalities.deleteById(id);
    }

    // ---------- Tipos de documento ----------
    @Transactional(readOnly = true)
    public List<DocumentTypeDto> listDocumentTypes() {
        return documentTypes.findAllByOrderByNameAsc().stream().map(Mapper::documentType).toList();
    }

    public DocumentTypeDto saveDocumentType(Long id, DocumentTypeRequest r) {
        if (documentTypes.existsByCodeIgnoreCaseAndIdNot(r.code(), id == null ? -1L : id)) {
            throw ApiException.conflict("Ya existe un tipo de documento con esa clave.");
        }
        DocumentType d = id == null ? new DocumentType()
                : documentTypes.findById(id).orElseThrow(() -> ApiException.notFound("Tipo de documento no encontrado."));
        if (id != null && isSystemType(d) && !d.getCode().equals(r.code())) {
            throw ApiException.badRequest("La clave de un tipo de documento del sistema no se puede cambiar.");
        }
        d.setCode(r.code());
        d.setName(r.name().trim());
        d.setDescription(r.description());
        return Mapper.documentType(documentTypes.save(d));
    }

    public void deleteDocumentType(Long id) {
        DocumentType d = documentTypes.findById(id).orElseThrow(() -> ApiException.notFound("Tipo de documento no encontrado."));
        if (isSystemType(d)) {
            throw ApiException.badRequest("Este tipo de documento lo usa el sistema y no se puede eliminar.");
        }
        if (documents.existsByDocumentTypeId(id)) {
            throw ApiException.conflict("No se puede eliminar: hay documentos de este tipo.");
        }
        documentTypes.delete(d);
    }

    private boolean isSystemType(DocumentType d) {
        return Catalogs.BIRTH_CERTIFICATE.equals(d.getCode()) || Catalogs.COACH_LICENSE.equals(d.getCode());
    }
}
