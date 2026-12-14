"""Plain functions: no database or map images needed."""
import pytest

import main


@pytest.mark.parametrize("aqi, category", [
    (None, "Unavailable"),
    (0, "Good"),
    (50, "Good"),
    (51, "Moderate"),
    (100, "Moderate"),
    (101, "Unhealthy for Sensitive Groups"),
    (150, "Unhealthy for Sensitive Groups"),
    (151, "Unhealthy"),
    (200, "Unhealthy"),
    (201, "Very Unhealthy"),
    (300, "Very Unhealthy"),
    (301, "Hazardous"),
])
def test_aqi_category(aqi, category):
    assert main.get_aqi_category(aqi) == category


@pytest.mark.parametrize("code, description", [
    (0, "Clear sky"),
    (3, "Overcast"),
    (65, "Heavy rain"),
    (95, "Thunderstorm"),
    (1234, "Unknown"),
    (None, "Unknown"),
])
def test_weather_description(code, description):
    assert main.get_weather_description(code) == description


@pytest.mark.parametrize("file_name", ["NDVI_2000", "NDVI_2000.tif", "NDVI_2000.tiff"])
def test_raster_path_found_with_or_without_extension(tmp_path, file_name):
    (tmp_path / file_name).touch()
    assert main.resolve_raster_path(tmp_path / "NDVI_2000") == tmp_path / file_name


def test_raster_path_prefers_the_exact_name(tmp_path):
    (tmp_path / "NDVI_2000").touch()
    (tmp_path / "NDVI_2000.tif").touch()
    assert main.resolve_raster_path(tmp_path / "NDVI_2000") == tmp_path / "NDVI_2000"


def test_raster_path_missing(tmp_path):
    assert main.resolve_raster_path(tmp_path / "NDVI_2000") is None


@pytest.mark.parametrize("value, kept", [(1, True), (5, True), (0, False), (127, False), (255, False)])
def test_background_values_become_no_data(value, kept):
    sample = {"available": True, "value": value}
    main.drop_background(sample, lambda v: 1 <= v <= 5)

    assert sample["available"] is kept
    assert sample["value"] == (value if kept else None)


def test_missing_raster_sample(tmp_path):
    sample = main.sample_raster_at_point(tmp_path / "missing", 15.17, 76.41)
    assert sample["available"] is False
    assert sample["value"] is None
