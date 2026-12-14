"""Shared watchlist and sign-in.

The database tests run inside a transaction that is undone at the end, so
saved places are never touched. They are skipped without the database.
"""
import contextlib

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import main
import set_admin_password
import watchlist
from migrate import apply_migrations

PASSWORD = "a test password"
SETTINGS = (watchlist.password_hasher.hash(PASSWORD), "test secret")

PLACE = {
    "metric": "NDVI", "baselineYear": 2000, "year": 2025,
    "latitude": 15.17196, "longitude": 76.419469, "change": -2,
    "status": "Degradation", "severity": "High",
}


def no_database():
    raise AssertionError("the database must not be used here")


def make_client(connect=no_database):
    app = FastAPI()
    app.include_router(watchlist.create_router(connect))
    # https: the session cookie is sent over secure connections only
    return TestClient(app, base_url="https://testserver")


def sign_in(client, password=PASSWORD):
    return client.post("/api/auth/login", json={"password": password})


@pytest.fixture
def configured(monkeypatch):
    monkeypatch.setattr(watchlist, "load_settings", lambda: SETTINGS)


@pytest.fixture
def stored(configured, database):
    """Client with an empty watchlist table, undone after the test."""
    connection = main.get_db_connection()

    try:
        apply_migrations(connection)
        connection.execute("DELETE FROM analytics.watchlist")
        yield make_client(lambda: contextlib.nullcontext(connection))
    finally:
        connection.rollback()
        connection.close()


# ------------------------------------------------------------
# Without the database
# ------------------------------------------------------------

def test_not_configured(monkeypatch):
    monkeypatch.setattr(watchlist, "load_settings", lambda: None)
    client = make_client()

    assert client.get("/api/auth/me").json() == {"configured": False, "signedIn": False}
    assert client.get("/api/watchlist").status_code == 503
    assert sign_in(client).status_code == 503
    assert client.post("/api/watchlist", json=PLACE).status_code == 503


def test_changes_need_a_session(configured):
    client = make_client()

    assert client.post("/api/watchlist", json=PLACE).status_code == 401
    assert client.patch("/api/watchlist/x", json={"note": "a"}).status_code == 401
    assert client.delete("/api/watchlist/x").status_code == 401


def test_changes_must_be_json(configured):
    client = make_client()
    sign_in(client)
    form = {"content-type": "text/plain"}

    assert client.post("/api/watchlist", content="{}", headers=form).status_code == 415
    assert client.post("/api/auth/login", content="{}", headers=form).status_code == 415


def test_sign_in_and_out(configured):
    client = make_client()
    response = sign_in(client)
    cookie = response.headers["set-cookie"].lower()

    assert response.status_code == 200
    for part in ("httponly", "secure", "samesite=strict", "path=/api", "max-age=43200"):
        assert part in cookie
    assert client.get("/api/auth/me").json()["signedIn"] is True

    client.post("/api/auth/logout", json={})
    assert client.get("/api/auth/me").json()["signedIn"] is False


def test_wrong_password_and_limit(configured):
    client = make_client()

    for _ in range(watchlist.LOGIN_TRIES):
        assert sign_in(client, "wrong").status_code == 401

    # Even the right password has to wait now
    assert sign_in(client).status_code == 429


def test_limit_is_per_address_and_ends():
    limit = watchlist.LoginLimit()

    assert all(limit.allow("a", now=100) for _ in range(watchlist.LOGIN_TRIES))
    assert not limit.allow("a", now=159)
    assert limit.allow("b", now=159)
    assert limit.allow("a", now=161)


def test_sessions_cannot_be_forged_or_outlive_the_password():
    session = watchlist.make_session(SETTINGS, now=1000)
    expires, signature = session.split(".")
    later = 1000 + watchlist.SESSION_SECONDS

    assert watchlist.is_valid_session(session, SETTINGS, now=1001)
    assert not watchlist.is_valid_session(session, SETTINGS, now=later)
    assert not watchlist.is_valid_session(f"{int(expires) + 1}.{signature}", SETTINGS, now=1001)
    assert not watchlist.is_valid_session(session, ("new hash", SETTINGS[1]), now=1001)

    for bad in (None, "", ".", "x.y", f"{expires}.", "²." + signature, f"{expires}.é"):
        assert not watchlist.is_valid_session(bad, SETTINGS, now=1001)


@pytest.mark.parametrize("change", [
    {"metric": "LST"}, {"latitude": 91}, {"longitude": "x"}, {"year": 3},
    {"note": "x" * 2001}, {"inspectionStatus": "Deleted"}, {"status": None},
])
def test_wrong_values_are_refused(configured, change):
    client = make_client()
    sign_in(client)
    assert client.post("/api/watchlist", json={**PLACE, **change}).status_code == 422


def test_password_script_keeps_the_other_settings(tmp_path, monkeypatch):
    env = tmp_path / ".env"
    env.write_text("DB_NAME=minetwin\nDB_PASSWORD=p'a$s=1\n", encoding="utf-8")
    monkeypatch.setattr(watchlist, "ENV_FILE", env)

    set_admin_password.save("first password", env)
    first_hash, first_secret = watchlist.load_settings()
    set_admin_password.save("second password", env)
    second_hash, second_secret = watchlist.load_settings()
    text = env.read_text(encoding="utf-8")

    assert text.startswith("DB_NAME=minetwin\nDB_PASSWORD=p'a$s=1\n")
    assert text.count(watchlist.HASH_NAME) == 1
    assert "password" not in text.replace("PASSWORD", "")
    assert first_secret == second_secret
    assert first_hash != second_hash
    assert watchlist.password_hasher.verify(second_hash, "second password")


# ------------------------------------------------------------
# With the database
# ------------------------------------------------------------

def test_add_change_and_remove(stored):
    assert stored.get("/api/watchlist").json() == {"items": []}
    sign_in(stored)

    added = stored.post("/api/watchlist", json=PLACE).json()
    assert added["id"] == "ndvi-2025-15.17196-76.41947"
    assert added["inspectionStatus"] == "Open"
    assert added["change"] == -2
    assert added["createdAt"]

    url = f"/api/watchlist/{added['id']}"
    stored.patch(url, json={"note": "'; DROP TABLE x; --"})
    changed = stored.patch(url, json={"inspectionStatus": "Closed"}).json()
    assert changed["note"] == "'; DROP TABLE x; --"
    assert changed["inspectionStatus"] == "Closed"

    # Anyone can read it
    stored.cookies.clear()
    assert [item["id"] for item in stored.get("/api/watchlist").json()["items"]] == [added["id"]]

    sign_in(stored)
    assert stored.delete(url).status_code == 200
    assert stored.patch(url, json={"note": "x"}).status_code == 404
    assert stored.get("/api/watchlist").json() == {"items": []}


def test_same_place_is_saved_once(stored):
    sign_in(stored)
    stored.post("/api/watchlist", json={**PLACE, "note": "first"})
    again = stored.post("/api/watchlist", json={**PLACE, "note": "second"})

    assert again.status_code == 200
    assert again.json()["note"] == "first"
    assert len(stored.get("/api/watchlist").json()["items"]) == 1


def test_import_keeps_the_saved_date(stored):
    sign_in(stored)
    item = stored.post(
        "/api/watchlist", json={**PLACE, "createdAt": "2026-01-02T03:04:05.000Z"}
    ).json()
    assert item["createdAt"].startswith("2026-01-02T")


def test_full_list(stored, monkeypatch):
    monkeypatch.setattr(watchlist, "MAX_ITEMS", 1)
    sign_in(stored)
    stored.post("/api/watchlist", json=PLACE)
    assert stored.post("/api/watchlist", json={**PLACE, "year": 2020}).status_code == 409
