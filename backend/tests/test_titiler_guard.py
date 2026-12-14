"""The tile server must open only files inside the Data folder.

TiTiler itself is replaced by an empty app, so it need not be installed.
"""
import importlib.util
import sys
import types
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

GUARD_FILE = Path(__file__).resolve().parents[2] / "deploy" / "titiler_guard.py"


@pytest.fixture
def data_root(tmp_path):
    root = tmp_path / "Data"
    (root / "COG").mkdir(parents=True)
    (root / "COG" / "NDVI_2025").touch()
    (tmp_path / ".env").touch()
    (tmp_path / "Data_private").mkdir()
    return root


@pytest.fixture
def guard(monkeypatch, data_root):
    app = FastAPI()

    @app.get("/cog/info")
    def info():
        return {"opened": True}

    fake = types.ModuleType("titiler.application.main")
    fake.app = app
    monkeypatch.setitem(sys.modules, "titiler", types.ModuleType("titiler"))
    monkeypatch.setitem(sys.modules, "titiler.application", types.ModuleType("titiler.application"))
    monkeypatch.setitem(sys.modules, "titiler.application.main", fake)
    monkeypatch.setenv("TITILER_ALLOWED_ROOT", str(data_root))

    spec = importlib.util.spec_from_file_location("titiler_guard_under_test", GUARD_FILE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_allows_a_raster_in_the_data_folder(guard, data_root):
    assert guard.is_allowed(str(data_root / "COG" / "NDVI_2025"))


def test_rejects_files_outside_the_data_folder(guard, data_root):
    assert not guard.is_allowed(str(data_root.parent / ".env"))
    assert not guard.is_allowed(str(data_root / ".." / ".env"))
    assert not guard.is_allowed(str(data_root / "COG" / ".." / ".." / ".env"))
    # Same beginning of the name, different folder
    assert not guard.is_allowed(str(data_root.parent / "Data_private" / "x"))


@pytest.mark.parametrize("value", [
    "",
    "/etc/passwd",
    "COG/NDVI_2025",
    "../.env",
    "https://example.com/a.tif",
    "file:///etc/passwd",
    "s3://bucket/a.tif",
    "/vsicurl/https://example.com/a.tif",
    "/VSIZIP/a.zip",
    "//server/share/a.tif",
    "\\\\server\\share\\a.tif",
    "GTIFF_DIR:1:/etc/passwd",
    "<VRTDataset/>",
])
def test_rejects_everything_else(guard, value):
    assert not guard.is_allowed(value)


def test_rejects_null_bytes(guard, data_root):
    assert not guard.is_allowed(str(data_root / "COG" / "NDVI_2025") + "\x00")


def test_requests(guard, data_root):
    client = TestClient(guard.app)
    good = str(data_root / "COG" / "NDVI_2025")
    bad = "/etc/passwd"

    assert client.get("/cog/info", params={"url": good}).status_code == 200
    assert client.get("/cog/info", params={"url": bad}).status_code == 403
    assert client.get("/cog/info", params=[("url", good), ("url", bad)]).status_code == 403
    assert client.get("/cog/info?%75rl=/etc/passwd").status_code == 403
    assert client.get("/cog/info?URL=/etc/passwd").status_code == 403
    assert client.post("/cog/info", params={"url": good}).status_code == 405
