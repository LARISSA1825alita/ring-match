package com.ringmatch.model;

/** Enumeraciones del dominio agrupadas en un solo archivo. */
public final class Enums {
    private Enums() {}

    public enum Role { SUPERADMIN, BOXER, COACH }

    public enum Gender { MALE, FEMALE }

    public enum VerificationStatus { PENDING, VERIFIED, REJECTED }

    public enum DocumentStatus { PENDING, APPROVED, REJECTED }

    public enum EventStatus { DRAFT, PUBLISHED, CLOSED, FINISHED, CANCELLED }

    public enum ApplicationStatus { PENDING, ACCEPTED, REJECTED }

    public enum BoutResult { PENDING, RED, BLUE, DRAW }
}
