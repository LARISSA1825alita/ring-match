package com.ringmatch.common;

import java.time.LocalDateTime;
import java.util.Map;

/** Formato único de errores de la API. */
public record ErrorResponse(int status, String error, String message,
                            Map<String, String> fieldErrors, LocalDateTime timestamp) {
    public static ErrorResponse of(int status, String error, String message, Map<String, String> fieldErrors) {
        return new ErrorResponse(status, error, message, fieldErrors, LocalDateTime.now(AgeUtils.ZONE));
    }
}
