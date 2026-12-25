"""Shapes of the API responses. FastAPI checks every reply against them."""

from typing import Literal

from pydantic import BaseModel

Scenario = Literal["low", "balanced", "north_heavy", "east_heavy", "peak_hour", "surge", "uneven", "changing"]
Level = Literal["quiet", "normal", "rush"]


class Direction(BaseModel):
    direction: str
    vehicle_count: int
    queue_length: int
    average_speed_kmh: float
    occupancy: float
    density_veh_km: float
    congestion_score: float
    forecast_5min: float
    forecast_10min: float
    forecast_15min: float
    risk_level: str


class Decision(BaseModel):
    sim_time: float
    current_phase: str
    recommended_phase: str
    recommended_green_sec: float
    next_phase: str
    reason: str
    expected_queue_reduction: float
    switched: bool
    ns_priority_score: float
    ew_priority_score: float


class IntersectionState(BaseModel):
    sim_time: int
    level: Level
    current_phase: str
    changing: bool
    active_green_sec: int
    directions: dict[str, Direction]
    decision: Decision


class RunResult(BaseModel):
    avg_waiting_time_sec: float
    avg_queue_length: float
    throughput: int
    avg_speed_kmh: float
    total_stops: int


class Comparison(BaseModel):
    scenario: str
    seed: int
    duration_sec: int
    fixed: RunResult
    tuned: RunResult
    adaptive: RunResult
    less_waiting_than_fixed_pct: float
    less_waiting_than_tuned_pct: float


class CheckRow(BaseModel):
    minute: int
    actual: dict[str, float]
    forecast: dict[str, float]


class ForecastCheck(BaseModel):
    rows: list[CheckRow]
    model_mae: float
    no_change_guess_mae: float
