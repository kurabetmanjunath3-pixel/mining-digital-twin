"""Shared inspection watchlist, and the sign-in that protects its edits.

Anyone can read the list. Changes need a session cookie, which
POST /api/auth/login gives for the password set with set_admin_password.py.
Until that script has been run, the list is "not configured" and the website
keeps each visitor's watchlist in their own browser, as before.
"""
import hashlib
import hmac
import os
import threading
import time
from collections import deque
from datetime import datetime
from pathlib import Path
from typing import Literal

import psycopg
from argon2 import PasswordHasher
from argon2.exceptions import Argon2Error, InvalidHashError
from dotenv import dotenv_values
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from psycopg.rows import dict_row
from pydantic import BaseModel, ConfigDict, Field

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
HASH_NAME = "WATCHLIST_ADMIN_PASSWORD_HASH"
SECRET_NAME = "SESSION_SECRET"

COOKIE = "minetwin_session"
SESSION_SECONDS = 12 * 60 * 60

LOGIN_TRIES = 5
LOGIN_TRIES_ALL = 60
LOGIN_WINDOW_SECONDS = 60

MAX_ITEMS = 1000

# 19 MB for each check (OWASP setting): the server has little memory
password_hasher = PasswordHasher(
    time_cost=2, memory_cost=19456, parallelism=1
)

# One password check at a time, for the same reason
_password_lock = threading.Lock()


# ============================================================
# PASSWORD AND SESSION
# ============================================================

def load_settings():
    """Password hash and session secret, or None before the setup.

    Read from .env on each use, so that a new password works at once.
    """
    values = {**os.environ, **dotenv_values(ENV_FILE)}
    password_hash = values.get(HASH_NAME)
    secret = values.get(SECRET_NAME)

    if not password_hash or not secret:
        return None

    return password_hash, secret


def require_settings():
    settings = load_settings()

    if settings is None:
        raise HTTPException(503, "The shared watchlist is not configured.")

    return settings


def _sign(expires, settings):
    password_hash, secret = settings

    # With the hash in the key, a new password ends all earlier sessions
    key = f"{secret}:{password_hash}".encode()

    return hmac.new(key, str(expires).encode(), hashlib.sha256).hexdigest()


def make_session(settings, now=None):
    expires = int(now or time.time()) + SESSION_SECONDS
    return f"{expires}.{_sign(expires, settings)}"


def is_valid_session(cookie, settings, now=None):
    expires, _, signature = (cookie or "").partition(".")

    if not (expires.isascii() and expires.isdigit()) or len(expires) > 12:
        return False

    return (
        hmac.compare_digest(
            signature.encode(), _sign(int(expires), settings).encode()
        )
        and int(expires) > (now or time.time())
    )


class LoginLimit:
    """Counts sign-in tries of the last minute, per address and in total."""

    def __init__(self):
        self._lock = threading.Lock()
        self._tries = deque()

    def allow(self, address, now=None):
        now = now or time.monotonic()

        with self._lock:
            while (
                self._tries
                and self._tries[0][0] <= now - LOGIN_WINDOW_SECONDS
            ):
                self._tries.popleft()

            own = sum(1 for _, other in self._tries if other == address)

            if own >= LOGIN_TRIES or len(self._tries) >= LOGIN_TRIES_ALL:
                return False

            self._tries.append((now, address))
            return True


def require_json(request: Request):
    """Other websites cannot send JSON here without the browser asking first."""
    content_type = request.headers.get("content-type", "")

    if content_type.split(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "Send JSON.")


def require_session(request: Request):
    settings = require_settings()

    if not is_valid_session(request.cookies.get(COOKIE), settings):
        raise HTTPException(401, "Sign in to change the watchlist.")


# ============================================================
# DATA
# ============================================================

InspectionStatus = Literal["Open", "Monitoring", "Closed"]


class Login(BaseModel):
    password: str = Field(min_length=1, max_length=200)


class NewItem(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    metric: Literal["NDVI", "BSI"]
    baselineYear: int = Field(ge=1900, le=2100)
    year: int = Field(ge=1900, le=2100)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    change: float | None = None
    status: str = Field(max_length=100)
    severity: str = Field(max_length=100)
    inspectionStatus: InspectionStatus = "Open"
    note: str = Field("", max_length=2000)
    leaseRef: str | None = Field(None, max_length=100)
    createdAt: datetime | None = None


class ItemChange(BaseModel):
    inspectionStatus: InspectionStatus | None = None
    note: str | None = Field(None, max_length=2000)


COLUMNS = """
    id, metric, baseline_year AS "baselineYear", year, latitude, longitude,
    change, status, severity, inspection_status AS "inspectionStatus", note,
    lease_ref AS "leaseRef", created_by AS "createdBy",
    created_at AS "createdAt", updated_at AS "updatedAt"
"""


def item_id(item):
    return (
        f"{item.metric.lower()}-{item.year}"
        f"-{item.latitude:.5f}-{item.longitude:.5f}"
    )


def clean(text):
    # PostgreSQL text cannot hold this character
    return None if text is None else text.replace("\x00", "")


# ============================================================
# ROUTES
# ============================================================

def create_router(connect):
    """connect: function that opens a database connection."""
    router = APIRouter(prefix="/api")
    login_limit = LoginLimit()

    def run(query, values=()):
        try:
            with connect() as connection:
                with connection.cursor(row_factory=dict_row) as cursor:
                    cursor.execute(query, values)
                    return cursor.fetchall()
        except psycopg.Error as exc:
            print(f"Watchlist database error: {exc}")
            raise HTTPException(
                503, "The watchlist is not available right now."
            ) from exc

    @router.get("/auth/me")
    def me(request: Request, response: Response):
        response.headers["Cache-Control"] = "no-store"
        settings = load_settings()

        return {
            "configured": settings is not None,
            "signedIn": settings is not None and is_valid_session(
                request.cookies.get(COOKIE), settings
            ),
        }

    @router.post("/auth/login", dependencies=[Depends(require_json)])
    def login(body: Login, request: Request, response: Response):
        password_hash, _ = settings = require_settings()

        if not login_limit.allow(request.client.host):
            raise HTTPException(
                429,
                "Too many tries. Wait a minute and try again.",
                headers={"Retry-After": str(LOGIN_WINDOW_SECONDS)},
            )

        try:
            with _password_lock:
                password_hasher.verify(password_hash, body.password)
        except (Argon2Error, InvalidHashError) as exc:
            raise HTTPException(401, "Wrong password.") from exc

        response.set_cookie(
            COOKIE,
            make_session(settings),
            max_age=SESSION_SECONDS,
            path="/api",
            httponly=True,
            secure=True,
            samesite="strict",
        )
        return {"signedIn": True}

    @router.post("/auth/logout", dependencies=[Depends(require_json)])
    def logout(response: Response):
        response.delete_cookie(
            COOKIE, path="/api", httponly=True, secure=True, samesite="strict"
        )
        return {"signedIn": False}

    @router.get("/watchlist")
    def list_items(response: Response):
        response.headers["Cache-Control"] = "no-store"
        require_settings()

        return {"items": run(
            f"SELECT {COLUMNS} FROM analytics.watchlist "
            "ORDER BY created_at, id"
        )}

    writes = [Depends(require_json), Depends(require_session)]

    @router.post("/watchlist", dependencies=writes)
    def add_item(item: NewItem):
        # Saving the same place again keeps the first entry and its note
        rows = run(
            f"""
            WITH added AS (
                INSERT INTO analytics.watchlist (
                    id, metric, baseline_year, year, latitude, longitude,
                    change, status, severity, inspection_status, note,
                    lease_ref, created_at
                )
                SELECT %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                       COALESCE(%s, now())
                WHERE (SELECT count(*) FROM analytics.watchlist) < %s
                ON CONFLICT (id) DO NOTHING
                RETURNING *
            )
            SELECT {COLUMNS} FROM added
            UNION ALL
            SELECT {COLUMNS} FROM analytics.watchlist WHERE id = %s
            """,
            (
                item_id(item), item.metric, item.baselineYear, item.year,
                item.latitude, item.longitude, item.change,
                clean(item.status), clean(item.severity),
                item.inspectionStatus, clean(item.note),
                clean(item.leaseRef), item.createdAt, MAX_ITEMS,
                item_id(item),
            ),
        )

        if not rows:
            raise HTTPException(
                409, f"The watchlist is full ({MAX_ITEMS} places)."
            )

        return rows[0]

    @router.patch("/watchlist/{id}", dependencies=writes)
    def change_item(id: str, change: ItemChange):
        rows = run(
            f"""
            UPDATE analytics.watchlist SET
                inspection_status = COALESCE(%s, inspection_status),
                note = COALESCE(%s, note),
                updated_at = now()
            WHERE id = %s
            RETURNING {COLUMNS}
            """,
            (change.inspectionStatus, clean(change.note), clean(id)),
        )

        if not rows:
            raise HTTPException(404, "This place is no longer on the list.")

        return rows[0]

    # A browser never sends DELETE for another website without asking first
    @router.delete(
        "/watchlist/{id}", dependencies=[Depends(require_session)]
    )
    def remove_item(id: str):
        run(
            "DELETE FROM analytics.watchlist WHERE id = %s RETURNING id",
            (clean(id),),
        )
        return {"removed": True}

    return router
