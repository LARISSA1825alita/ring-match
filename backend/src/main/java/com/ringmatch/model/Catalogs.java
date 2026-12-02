package com.ringmatch.model;

/**
 * Las entidades de catálogo viven en archivos propios:
 * {@link WeightCategory}, {@link Commission}, {@link State}, {@link Municipality}, {@link DocumentType}.
 */
public final class Catalogs {
    private Catalogs() {}

    public static final String BIRTH_CERTIFICATE = "BIRTH_CERTIFICATE";
    public static final String COACH_LICENSE = "COACH_LICENSE";
}
