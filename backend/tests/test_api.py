"""Quick checks of the main API answers.

Those that need the database or the map images are skipped where these are
missing, for example on GitHub.
"""
import pytest

DEFAULT_POINT = {"latitude": 15.171959704548176, "longitude": 76.41946871647215}
OUTSIDE_POINT = {"latitude": 15.246654, "longitude": 76.28981}


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


@pytest.mark.parametrize("path, params", [
    ("/api/environment/spatial-sample", {**DEFAULT_POINT, "year": 1999}),
    ("/api/environment/spatial-sample", {"latitude": 95, "longitude": 76, "year": 2025}),
    ("/api/environment/spatial-sample", {"year": 2025}),
])
def test_wrong_input_is_refused(client, path, params):
    assert client.get(path, params=params).status_code in (400, 422)


def test_search_lists_present_leases_first(client, database):
    response = client.get("/api/search", params={"q": "iron"})
    assert response.status_code == 200

    categories = [item["category"] for item in response.json()["results"]]
    leases = [name for name in categories if name.endswith("_mining_lease")]
    assert leases[0] == "present_mining_lease"
    # False (present) sorts before True (expired)
    expired = [name == "expired_mining_lease" for name in leases]
    assert expired == sorted(expired)


def test_context_names_the_nearest_mine(client, database):
    response = client.get("/api/environment/context", params=DEFAULT_POINT)
    assert response.status_code == 200

    mine = response.json()["nearest_mine"]
    assert mine["name"]
    assert mine["lease_status"] in ("present", "expired")
    assert mine["distance_km"] >= 0


def test_context_inside_a_present_lease(client, database):
    found = client.get("/api/search", params={"q": "JAISING"}).json()["results"][0]
    mine = client.get("/api/environment/context", params={
        "latitude": found["latitude"],
        "longitude": found["longitude"],
    }).json()["nearest_mine"]

    assert mine["name"] == found["title"]
    assert mine["lease_status"] == "present"
    assert mine["distance_km"] == 0


@pytest.mark.parametrize("metric", ["ndvi", "bsi"])
def test_change_rasters_line_up(client, rasters, metric):
    response = client.get("/api/environment/change-alignment", params={
        "metric": metric, "baseline_year": 2000, "year": 2025,
    })
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["aligned"] is True


def test_sample_inside_the_study_area(client, rasters):
    samples = client.get("/api/environment/spatial-sample", params={
        **DEFAULT_POINT, "year": 2025,
    }).json()["rasters"]

    assert all(sample["available"] for sample in samples.values())
    assert all(1 <= sample["value"] <= 5 for name, sample in samples.items() if name != "lst")


def test_sample_outside_the_study_area_has_no_data(client, rasters):
    samples = client.get("/api/environment/spatial-sample", params={
        **OUTSIDE_POINT, "year": 2025,
    }).json()["rasters"]

    assert not any(sample["available"] for sample in samples.values())
    assert all(sample["value"] is None for sample in samples.values())
