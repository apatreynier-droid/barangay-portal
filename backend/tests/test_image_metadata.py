r"""Checks that hidden photo details are removed without changing the picture.

Needs only Pillow (no server or database):

    cd backend
    .\.venv\Scripts\python.exe tests\test_image_metadata.py
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image, ImageCms, PngImagePlugin

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.image_metadata import UnreadableImage, strip_metadata  # noqa: E402

GPS_IFD = 0x8825
ORIENTATION = 0x0112
SECRET = b"SECRET-DETAIL"

failures: list[str] = []


def check(condition: bool, message: str) -> None:
    print(f"  [{'PASS' if condition else 'FAIL'}] {message}")
    if not condition:
        failures.append(message)


def sample_exif(orientation: int | None) -> Image.Exif:
    exif = Image.Exif()
    exif[0x010F] = SECRET.decode()  # camera maker
    exif[0x0132] = "2026:01:02 03:04:05"  # date and time
    gps = exif.get_ifd(GPS_IFD)
    gps[1], gps[2] = "N", (7.0, 40.0, 8.0)
    gps[3], gps[4] = "E", (126.0, 3.0, 53.0)
    if orientation:
        exif[ORIENTATION] = orientation
    return exif


def build(kind: str, orientation: int | None = None, **options) -> bytes:
    picture = Image.radial_gradient("L").resize((80, 48)).convert("RGB")
    output = io.BytesIO()
    picture.save(output, format=kind, exif=sample_exif(orientation), **options)
    return output.getvalue()


def pixels(data: bytes) -> bytes:
    with Image.open(io.BytesIO(data)) as image:
        return image.convert("RGB").tobytes()


def verify(name: str, original: bytes) -> bytes:
    cleaned = strip_metadata(original)
    with Image.open(io.BytesIO(cleaned)) as image:
        image.load()
        exif = image.getexif()
        check(not exif.get_ifd(GPS_IFD), f"{name}: no location")
        check(0x0132 not in exif and 0x010F not in exif, f"{name}: no time or camera")
    check(SECRET not in cleaned and b"2026:01:02" not in cleaned, f"{name}: no hidden text")
    check(pixels(cleaned) == pixels(original), f"{name}: picture unchanged")
    check(strip_metadata(cleaned) == cleaned, f"{name}: cleaning twice changes nothing")
    return cleaned


def orientation_of(data: bytes) -> int | None:
    with Image.open(io.BytesIO(data)) as image:
        image.load()
        return image.getexif().get(ORIENTATION)


def main() -> int:
    profile = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    text = PngImagePlugin.PngInfo()
    text.add_text("Creation Time", SECRET.decode())
    text.add_itxt("XML:com.adobe.xmp", SECRET.decode())

    cases = {
        "JPEG": build("JPEG", comment=SECRET, icc_profile=profile),
        "progressive JPEG": build("JPEG", progressive=True),
        "JPEG with restart markers": build("JPEG", restart_marker_blocks=2),
        "PNG": build("PNG", pnginfo=text, icc_profile=profile),
        "lossy WebP": build("WEBP", xmp=SECRET, icc_profile=profile),
        "lossless WebP": build("WEBP", lossless=True),
    }
    for name, original in cases.items():
        cleaned = verify(name, original)
        check(orientation_of(cleaned) is None, f"{name}: upright photo has no rotation")
        verify(f"{name} with data after the end", original + SECRET)

    for kind in ("JPEG", "PNG", "WEBP"):
        cleaned = verify(f"rotated {kind}", build(kind, orientation=6))
        check(orientation_of(cleaned) == 6, f"rotated {kind}: rotation kept")

    with Image.open(io.BytesIO(strip_metadata(cases["JPEG"]))) as image:
        check(image.info.get("icc_profile") == profile, "colour profile kept")

    for name, damaged in (
        ("JPEG junk", b"\xff\xd8\xff\xe0" + b"junk" * 50),
        ("JPEG without a picture", b"\xff\xd8\xff\xd9"),
        ("cut-off PNG", cases["PNG"][:40]),
        ("cut-off WebP", cases["lossy WebP"][:30]),
        ("text file", b"hello"),
    ):
        try:
            strip_metadata(damaged)
        except UnreadableImage:
            check(True, f"{name} is rejected")
        else:
            check(False, f"{name} is rejected")

    print(f"\n{len(failures)} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
