package com.hackathon.placementtrackerapi.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;

public record ResumeUpload(String name, byte[] content) {

    public static final int MAX_SIZE = 5 * 1024 * 1024;
    private static final byte[] PDF_HEADER = "%PDF-".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] ZIP_HEADER = { 'P', 'K', 3, 4 };

    public static ResumeUpload read(MultipartFile upload) {
        if (upload.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a PDF or DOCX resume.");
        }
        if (upload.getSize() > MAX_SIZE) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "The resume must be 5 MiB or smaller.");
        }

        String name = safeName(upload.getOriginalFilename());
        try {
            byte[] content = upload.getBytes();
            boolean valid = name.toLowerCase(Locale.ROOT).endsWith(".pdf")
                    ? startsWith(content, PDF_HEADER)
                    : isWordDocument(content);
            if (!valid) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The resume content must match its PDF or DOCX extension.");
            }
            return new ResumeUpload(name, content);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The resume could not be read.");
        }
    }

    private static String safeName(String original) {
        String path = original == null ? "" : original.replace('\\', '/');
        String basename = path.substring(path.lastIndexOf('/') + 1).strip();
        int extension = basename.lastIndexOf('.');
        String suffix = extension < 1 ? "" : basename.substring(extension).toLowerCase(Locale.ROOT);
        if ((!suffix.equals(".pdf") && !suffix.equals(".docx")) || basename.length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a PDF or DOCX resume with a filename up to 255 characters.");
        }
        return basename.replaceAll("[^\\p{L}\\p{M}\\p{N} ._()\\[\\]-]", "_");
    }

    private static boolean startsWith(byte[] content, byte[] signature) {
        return content.length >= signature.length
                && Arrays.equals(content, 0, signature.length, signature, 0, signature.length);
    }

    private static boolean isWordDocument(byte[] content) throws IOException {
        if (!startsWith(content, ZIP_HEADER)) return false;

        // ZipFile checks the central directory without inflating or extracting the document.
        Path archive = Files.createTempFile("placemate-resume-", ".zip");
        try {
            Files.write(archive, content);
            try (ZipFile zip = new ZipFile(archive.toFile())) {
                return isFile(zip.getEntry("[Content_Types].xml")) && isFile(zip.getEntry("word/document.xml"));
            } catch (ZipException error) {
                return false;
            }
        } finally {
            Files.deleteIfExists(archive);
        }
    }

    private static boolean isFile(ZipEntry entry) {
        return entry != null && !entry.isDirectory() && entry.getSize() > 0;
    }
}
