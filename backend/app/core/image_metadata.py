"""Remove hidden details (GPS position, date and time, camera) from images.

Phones write these into every photo. :func:`strip_metadata` copies only the
parts of a JPEG, PNG or WebP file that are needed to display it, so the picture
itself is not re-encoded and loses no quality.

Kept: the image data, colour information and the rotation setting (without it,
phone photos would appear sideways). Everything else is dropped, including EXIF,
XMP, IPTC, comments and anything appended after the end of the image (such as
the video of a "motion photo").
"""

from __future__ import annotations

import struct
import zlib

EXIF_HEADER = b"Exif\x00\x00"
ORIENTATION_TAG = 0x0112

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
#: PNG chunks needed to display the picture. Text, time and EXIF are not listed.
PNG_KEPT_CHUNKS = frozenset(
    {
        b"IHDR", b"PLTE", b"IDAT", b"IEND", b"tRNS", b"cHRM", b"gAMA", b"iCCP",
        b"sBIT", b"sRGB", b"bKGD", b"pHYs", b"hIST", b"sPLT", b"cICP", b"acTL",
        b"fcTL", b"fdAT",
    }
)

WEBP_KEPT_CHUNKS = frozenset(
    {b"VP8 ", b"VP8L", b"VP8X", b"ALPH", b"ANIM", b"ANMF", b"ICCP"}
)
WEBP_EXIF_FLAG = 0x08
WEBP_XMP_FLAG = 0x04


class UnreadableImage(ValueError):
    """The file's structure is damaged, so it cannot be cleaned safely."""


def strip_metadata(data: bytes) -> bytes:
    """Return ``data`` without its hidden details, or raise :class:`UnreadableImage`."""
    if data.startswith(b"\xff\xd8\xff"):
        return _strip_jpeg(data)
    if data.startswith(PNG_SIGNATURE):
        return _strip_png(data)
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return _strip_webp(data)
    raise UnreadableImage("Unsupported image type.")


def _orientation(tiff: bytes) -> int | None:
    """The rotation setting (2-8) in an EXIF block; ``None`` when upright."""
    order = {b"II": "<", b"MM": ">"}.get(tiff[:2])
    if order is None:
        return None
    try:
        (directory,) = struct.unpack_from(f"{order}I", tiff, 4)
        (count,) = struct.unpack_from(f"{order}H", tiff, directory)
        for index in range(count):
            entry = directory + 2 + index * 12
            tag, kind = struct.unpack_from(f"{order}HH", tiff, entry)
            if tag == ORIENTATION_TAG and kind == 3:
                (value,) = struct.unpack_from(f"{order}H", tiff, entry + 8)
                return value if 2 <= value <= 8 else None
    except struct.error:
        return None
    return None


def _orientation_only_tiff(orientation: int) -> bytes:
    """A minimal EXIF block that holds the rotation setting and nothing else."""
    return (
        b"MM\x00*"
        + struct.pack(">IH", 8, 1)
        + struct.pack(">HHIHH", ORIENTATION_TAG, 3, 1, orientation, 0)
        + struct.pack(">I", 0)
    )


def _strip_jpeg(data: bytes) -> bytes:
    segments: list[bytes] = []
    orientation: int | None = None
    position = 2  # after the start-of-image marker
    length = len(data)
    seen_scan = False

    while position < length:
        if data[position] != 0xFF:
            raise UnreadableImage("Damaged JPEG.")
        while position < length and data[position] == 0xFF:
            position += 1
        if position >= length:
            break
        marker = data[position]
        position += 1

        if marker == 0xD9:  # end of image: anything after it is dropped
            segments.append(b"\xff\xd9")
            break
        if marker == 0x01 or 0xD0 <= marker <= 0xD8:
            segments.append(bytes((0xFF, marker)))
            continue

        if position + 2 > length:
            raise UnreadableImage("Damaged JPEG.")
        size = int.from_bytes(data[position : position + 2], "big")
        end = position + size
        if size < 2 or end > length:
            raise UnreadableImage("Damaged JPEG.")
        payload = data[position + 2 : end]
        segment = bytes((0xFF, marker)) + data[position:end]
        position = end

        if marker == 0xE1 and payload.startswith(EXIF_HEADER):
            orientation = orientation or _orientation(payload[len(EXIF_HEADER) :])
        elif 0xE0 <= marker <= 0xEF or marker == 0xFE:
            # Of the application and comment segments, only these affect how
            # the picture looks: JFIF header, colour profile, Adobe colours.
            if (
                (marker == 0xE0 and payload.startswith(b"JFIF\x00"))
                or (marker == 0xE2 and payload.startswith(b"ICC_PROFILE\x00"))
                or (marker == 0xEE and payload.startswith(b"Adobe"))
            ):
                segments.append(segment)
        else:
            segments.append(segment)

        if marker == 0xDA:  # start of scan: copy the compressed picture data
            seen_scan = True
            start = position
            while True:
                position = data.find(b"\xff", position)
                if position < 0 or position + 1 >= length:
                    position = length
                    break
                following = data[position + 1]
                # Stuffed bytes and restart markers belong to the picture.
                if following == 0x00 or 0xD0 <= following <= 0xD7:
                    position += 2
                elif following == 0xFF:
                    position += 1
                else:
                    break
            segments.append(data[start:position])

    if not seen_scan:
        raise UnreadableImage("The JPEG holds no picture.")

    if orientation:
        payload = EXIF_HEADER + _orientation_only_tiff(orientation)
        exif = b"\xff\xe1" + (len(payload) + 2).to_bytes(2, "big") + payload
        # A JFIF header, when present, must stay first.
        index = 1 if segments and segments[0][:2] == b"\xff\xe0" else 0
        segments.insert(index, exif)

    return b"\xff\xd8" + b"".join(segments)


def _png_chunk(kind: bytes, payload: bytes) -> bytes:
    return (
        struct.pack(">I", len(payload))
        + kind
        + payload
        + struct.pack(">I", zlib.crc32(kind + payload))
    )


def _strip_png(data: bytes) -> bytes:
    chunks: list[tuple[bytes, bytes]] = []
    orientation: int | None = None
    position = len(PNG_SIGNATURE)

    while True:
        if position + 12 > len(data):
            raise UnreadableImage("Damaged PNG.")
        (size,) = struct.unpack_from(">I", data, position)
        kind = data[position + 4 : position + 8]
        end = position + 12 + size
        if end > len(data):
            raise UnreadableImage("Damaged PNG.")
        if kind == b"eXIf":
            orientation = _orientation(data[position + 8 : end - 4])
        elif kind in PNG_KEPT_CHUNKS:
            chunks.append((kind, data[position:end]))
        position = end
        if kind == b"IEND":  # anything after it is dropped
            break

    output = [PNG_SIGNATURE]
    for kind, chunk in chunks:
        if kind == b"IDAT" and orientation:
            output.append(_png_chunk(b"eXIf", _orientation_only_tiff(orientation)))
            orientation = None
        output.append(chunk)
    return b"".join(output)


def _webp_chunk(kind: bytes, payload: bytes) -> bytes:
    padding = b"\x00" * (len(payload) % 2)
    return kind + struct.pack("<I", len(payload)) + payload + padding


def _strip_webp(data: bytes) -> bytes:
    if len(data) < 12:
        raise UnreadableImage("Damaged WebP.")
    (riff_size,) = struct.unpack_from("<I", data, 4)
    total = 8 + riff_size  # anything after this is dropped
    if total > len(data):
        raise UnreadableImage("Damaged WebP.")

    chunks: list[tuple[bytes, bytes]] = []
    orientation: int | None = None
    position = 12
    while position < total:
        if position + 8 > total:
            raise UnreadableImage("Damaged WebP.")
        kind = data[position : position + 4]
        (size,) = struct.unpack_from("<I", data, position + 4)
        start = position + 8
        if start + size > total:
            raise UnreadableImage("Damaged WebP.")
        payload = data[start : start + size]
        if kind == b"EXIF":
            orientation = _orientation(payload.removeprefix(EXIF_HEADER))
        elif kind in WEBP_KEPT_CHUNKS:
            chunks.append((kind, payload))
        position = start + size + size % 2

    extended = any(kind == b"VP8X" and payload for kind, payload in chunks)
    body: list[bytes] = []
    for kind, payload in chunks:
        if kind == b"VP8X" and payload:
            flags = payload[0] & ~(WEBP_EXIF_FLAG | WEBP_XMP_FLAG)
            if orientation:
                flags |= WEBP_EXIF_FLAG
            payload = bytes((flags,)) + payload[1:]
        body.append(_webp_chunk(kind, payload))
    # EXIF is only allowed in the extended format.
    if orientation and extended:
        body.append(_webp_chunk(b"EXIF", _orientation_only_tiff(orientation)))

    content = b"WEBP" + b"".join(body)
    return b"RIFF" + struct.pack("<I", len(content)) + content
