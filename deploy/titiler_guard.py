"""TiTiler with an allow-list: it opens only files under TITILER_ALLOWED_ROOT.

Plain TiTiler opens whatever the public `?url=` parameter names, including
other files on the server and remote URLs. This check runs inside TiTiler, on
the parameters as the application itself decodes them, so repeated or
percent-encoded `url` parameters cannot get around it (an nginx rule could
miss those).

Run: uvicorn titiler_guard:app --app-dir deploy --host 127.0.0.1 --port 8000
"""

import os
from pathlib import Path

from starlette.responses import JSONResponse
from titiler.application.main import app

ALLOWED_ROOT = Path(
    os.environ.get(
        "TITILER_ALLOWED_ROOT",
        "/home/ubuntu/mining-digital-twin/Data",
    )
).resolve()

ALLOWED_METHODS = {"GET", "HEAD", "OPTIONS"}


def is_allowed(value: str) -> bool:
    """True only for a plain absolute path to something inside ALLOWED_ROOT."""
    if not value or "\x00" in value:
        return False

    normalized = value.replace("\\", "/").lower()

    # Remote URLs (https://, s3://, file://, zip+file://...), GDAL virtual
    # filesystems (/vsicurl/, /vsizip/...) and Windows network shares.
    if "://" in normalized or normalized.startswith(("/vsi", "//")):
        return False

    path = Path(value)

    # Also rejects GDAL driver prefixes (GTIFF_DIR:1:/...) and inline XML or
    # JSON datasets. A Windows drive path such as D:/... is absolute on Windows.
    if not path.is_absolute():
        return False

    try:
        # Resolves `..` and symbolic links before comparing.
        resolved = path.resolve()
    except (OSError, ValueError, RuntimeError):
        return False

    return resolved.is_relative_to(ALLOWED_ROOT)


@app.middleware("http")
async def raster_allow_list(request, call_next):
    if request.method not in ALLOWED_METHODS:
        return JSONResponse({"detail": "Method not allowed"}, status_code=405)

    for key, value in request.query_params.multi_items():
        if key.lower() == "url" and not is_allowed(value):
            return JSONResponse({"detail": "Raster not allowed"}, status_code=403)

    return await call_next(request)
