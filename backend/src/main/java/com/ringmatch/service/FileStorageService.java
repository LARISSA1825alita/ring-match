package com.ringmatch.service;

import com.ringmatch.common.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;

/**
 * Guarda archivos en el directorio de uploads (montado como volumen Docker).
 * RN-15: solo PDF, JPG y PNG de hasta 5 MB, verificados por su firma binaria.
 */
@Service
public class FileStorageService {
    public static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "application/pdf", ".pdf", "image/jpeg", ".jpg", "image/png", ".png");

    private final Path root;

    public FileStorageService(@Value("${ringmatch.uploads-dir}") String dir) throws IOException {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    public record Saved(String storedName, String contentType, long size) {}

    public Saved save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Selecciona un archivo.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("El archivo supera el tamaño máximo de 5 MB.");
        }
        String type;
        try (InputStream in = file.getInputStream()) {
            type = detect(in.readNBytes(8));
        } catch (IOException e) {
            throw ApiException.badRequest("No se pudo leer el archivo.");
        }
        if (type == null) {
            throw ApiException.badRequest("Formato no permitido. Usa PDF, JPG o PNG.");
        }
        String name = UUID.randomUUID() + EXTENSIONS.get(type);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo guardar el archivo", e);
        }
        return new Saved(name, type, file.getSize());
    }

    public Resource load(String storedName) {
        Path p = root.resolve(storedName).normalize();
        if (!p.startsWith(root) || !Files.exists(p)) {
            throw ApiException.notFound("Archivo no encontrado.");
        }
        try {
            return new UrlResource(p.toUri());
        } catch (MalformedURLException e) {
            throw ApiException.notFound("Archivo no encontrado.");
        }
    }

    /** Detecta el tipo real por los primeros bytes (no se confía en la extensión ni en el header). */
    static String detect(byte[] h) {
        if (h.length >= 4 && h[0] == '%' && h[1] == 'P' && h[2] == 'D' && h[3] == 'F') return "application/pdf";
        if (h.length >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return "image/jpeg";
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        if (h.length >= 8 && Arrays.equals(Arrays.copyOf(h, 8), png)) return "image/png";
        return null;
    }
}
