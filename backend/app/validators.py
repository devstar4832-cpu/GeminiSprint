"""Input validators for text length, file size, MIME type, magic bytes, and filename safety."""

from pathlib import Path
import re

from fastapi import HTTPException, UploadFile, status

from app.normalizer import normalize_text

ALLOWED_MIME_TYPES: frozenset[str] = frozenset(
    {
        "image/png",
        "image/jpeg",
        "image/webp",
        "application/pdf",
    }
)
GENERIC_FALLBACK_MIMES: frozenset[str] = frozenset(
    {
        "",
        "application/octet-stream",
    }
)

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]+")


def sanitize_filename(raw_name: str | None) -> str:
    """Strip directory paths, control characters, and bound length for safe display/logging."""
    base = Path(raw_name or "uploaded_artifact").name
    cleaned = _CONTROL_CHARS_RE.sub("", base).strip()
    if not cleaned:
        return "uploaded_artifact"
    return cleaned[:100]


def validate_text_input(raw_text: str, max_chars: int) -> str:
    """Normalize and validate user-submitted text input."""
    normalized = normalize_text(raw_text)
    if not normalized:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text content must not be empty.",
        )
    if len(normalized) > max_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Text content exceeds maximum length of {max_chars} characters.",
        )
    return normalized


def detect_magic_mime(data: bytes) -> str | None:
    """Identify supported image/PDF MIME type strictly from leading magic bytes."""
    if data.startswith(b"\x89PNG\r\n\x1a\n") or data.startswith(b"\x89PNG"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data.startswith(b"%PDF"):
        return "application/pdf"
    return None


async def validate_uploaded_file(
    upload: UploadFile,
    max_bytes: int,
) -> tuple[bytes, str, str]:
    """Validate uploaded file size, declared MIME type, and magic bytes."""
    declared_mime = (upload.content_type or "").split(";")[0].strip().lower()
    if (
        declared_mime not in ALLOWED_MIME_TYPES
        and declared_mime not in GENERIC_FALLBACK_MIMES
    ):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                "Unsupported file type. Allowed types: PNG, JPEG, WEBP, or PDF."
            ),
        )

    chunks: list[bytes] = []
    total_read = 0
    chunk_size = 64 * 1024
    while True:
        chunk = await upload.read(chunk_size)
        if not chunk:
            break
        total_read += len(chunk)
        if total_read > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE
                if hasattr(status, "HTTP_413_CONTENT_TOO_LARGE")
                else status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum limit of {max_bytes // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    detected_mime = detect_magic_mime(data)
    if detected_mime is None:
        if declared_mime in GENERIC_FALLBACK_MIMES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Unsupported file type. Allowed types: PNG, JPEG, WEBP, or PDF.",
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File header signature does not match a valid PNG, JPEG, WEBP, or PDF file.",
        )
    if (
        declared_mime not in GENERIC_FALLBACK_MIMES
        and detected_mime != declared_mime
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"File header ({detected_mime}) does not match declared Content-Type ({declared_mime})."
            ),
        )

    filename = sanitize_filename(upload.filename)
    return data, detected_mime, filename
