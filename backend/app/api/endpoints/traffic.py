"""API of the dashboard: live junction, forecasts, signal decision and comparisons."""

import json

from fastapi import APIRouter, Query

from backend.app.schemas.traffic import (
    Comparison, Decision, Direction, ForecastCheck, IntersectionState, Level, Scenario,
)
from backend.app.services.simulation_service import compare, live
from ml.prediction.predictor import MODELS_DIR, ROOT

router = APIRouter()


def saved_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


@router.get("/intersections/main/state", response_model=IntersectionState)
def intersection_state():
    """The live junction: queues, forecasts for each approach, and the signal decision."""
    return live.state()


@router.get("/predictions", response_model=list[Direction])
def predictions():
    """Congestion forecasts 5, 10 and 15 minutes ahead for the four approaches."""
    return list(live.state()["directions"].values())


@router.put("/intersections/main/level", response_model=IntersectionState)
def set_traffic_level(level: Level):
    """Make the live junction quieter or busier."""
    live.set_level(level)
    return live.state()


@router.get("/predictions/check", response_model=ForecastCheck)
def forecast_check():
    """The last hour of the live junction: 5-minute forecasts and what really happened."""
    return live.forecast_check()


@router.get("/predictions/metrics")
def prediction_metrics():
    """MAE, RMSE and R-squared of each model on test runs, next to the no-change guess."""
    return saved_json(MODELS_DIR / "training_metrics.json")


@router.get("/predictions/importance")
def feature_importance():
    """How much each input matters to each model (XGBoost gain, adds up to 1)."""
    return saved_json(MODELS_DIR / "feature_importance.json")


@router.get("/signals/decision", response_model=Decision)
def signal_decision():
    """Which light should be green now, for how long, and why."""
    return live.state()["decision"]


@router.get("/simulation/compare", response_model=Comparison)
def run_comparison(scenario: Scenario = "balanced", seed: int = Query(42, ge=0, le=1_000_000),
                   duration_sec: int = Query(3600, ge=600, le=7200)):
    """Simulate the same traffic with 45-second, tuned fixed-time and adaptive signals."""
    return compare(scenario, seed, duration_sec)


@router.get("/experiments/benchmarks")
def benchmarks():
    """Saved averages for all scenarios, made by experiments/run_benchmarks.py."""
    return saved_json(ROOT / "experiments" / "results" / "benchmarks.json")
