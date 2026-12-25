import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)
API = "/api/v1"


def test_live_state_has_four_approaches_and_a_decision():
    state = client.get(f"{API}/intersections/main/state").json()
    assert set(state["directions"]) == {"NORTH", "SOUTH", "EAST", "WEST"}
    assert state["decision"]["recommended_phase"] in ("NS", "EW")
    assert 10 <= state["decision"]["recommended_green_sec"] <= 90
    assert "Recommended green" in state["decision"]["reason"]


def test_forecasts_come_from_three_different_models():
    rows = client.get(f"{API}/predictions").json()
    assert len(rows) == 4
    for r in rows:
        for h in (5, 10, 15):
            assert 0 <= r[f"forecast_{h}min"] <= 100
    # They used to be the 5-minute forecast times 1.05 and 1.10
    ratios = {round(r["forecast_10min"] / r["forecast_5min"], 2) for r in rows}
    assert ratios != {1.05}


def test_forecast_check_compares_with_what_happened():
    check = client.get(f"{API}/predictions/check").json()
    assert len(check["rows"]) >= 20
    minutes = [r["minute"] for r in check["rows"]]
    assert minutes == sorted(minutes)
    assert set(check["rows"][0]["actual"]) == set(check["rows"][0]["forecast"])


def test_traffic_level_can_be_changed():
    assert client.put(f"{API}/intersections/main/level?level=rush").json()["level"] == "rush"
    assert client.get(f"{API}/intersections/main/state").json()["level"] == "rush"
    assert client.put(f"{API}/intersections/main/level?level=huge").status_code == 422
    client.put(f"{API}/intersections/main/level?level=normal")


def test_metrics_are_reported_for_every_horizon():
    metrics = client.get(f"{API}/predictions/metrics").json()
    for h in (5, 10, 15):
        assert set(metrics[f"horizon_{h}min"]["model"]) == {"mae", "rmse", "r2_score"}


def test_dashboard_script_is_served_as_javascript():
    page = client.get("/").text
    script = page.split('src="')[1].split('"')[0]
    assert client.get(script).headers["content-type"].startswith("text/javascript")


def test_comparison_really_simulates():
    url = f"{API}/simulation/compare?scenario=balanced&duration_sec=900"
    first, again, other = (client.get(f"{url}&seed={s}").json() for s in (1, 1, 2))
    assert first == again
    assert first["fixed"] != other["fixed"]


@pytest.mark.parametrize("query", ["scenario=typo", "duration_sec=5", "duration_sec=999999", "seed=-1"])
def test_wrong_input_is_refused(query):
    assert client.get(f"{API}/simulation/compare?{query}").status_code == 422
