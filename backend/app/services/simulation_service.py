"""
backend/app/services/simulation_service.py

Keeps one simulated junction running for the dashboard, and runs the comparisons between
fixed-time and adaptive signals.
"""

from __future__ import annotations

import threading
import time
from collections import deque
from functools import lru_cache

import numpy as np

from ml.prediction.predictor import CongestionPredictor
from simulation.queue_model import APPROACHES, Junction, run_scenario

SPEED = 10            # the live junction runs 10x faster than real time
MAX_CATCH_UP = 600    # after a long pause, simulate at most this many seconds
WARM_UP_SEC = 900     # the forecasts look back 10 minutes

predictor = CongestionPredictor()


def forecast_all(junction: Junction) -> dict[str, dict[int, float]]:
    rows = predictor.predict([junction.features(a) for a in APPROACHES])
    return dict(zip(APPROACHES, rows))


def forecast_5min(junction: Junction) -> dict[str, float]:
    """The part of the forecast that the signal optimiser uses."""
    return {a: f[5] for a, f in forecast_all(junction).items()}


LEVELS = {"quiet": 0.5, "normal": 1.0, "rush": 1.4}


def risk_level(score: float) -> str:
    return "SEVERE" if score > 75 else "HIGH" if score > 50 else "MODERATE" if score > 25 else "LOW"


class LiveJunction:
    """One junction that keeps running. Every simulated minute it writes down the congestion
    and the 5-minute forecast, so forecasts can be checked against what really happened."""

    def __init__(self):
        self.lock = threading.Lock()
        self.level = "normal"
        self.history = deque(maxlen=65)       # one entry per simulated minute
        self.junction = Junction(self._demand, "adaptive", seed=7, forecast=forecast_5min)
        self.junction.run(WARM_UP_SEC)
        self._advance(1800)
        self.updated = time.monotonic()

    def _demand(self, t: float) -> np.ndarray:
        """Cars per hour: a rush on north/south, then one on east/west, every 90 minutes."""
        wave = np.sin(2 * np.pi * t / 5400)
        cars = np.array([420 + 240 * wave, 320 + 160 * wave, 400 - 220 * wave, 300 - 160 * wave])
        return cars * LEVELS[self.level]

    def _advance(self, seconds: int):
        for _ in range(seconds):
            self.junction.step()
            if self.junction.time % 60 == 0:
                self.history.append({
                    "minute": self.junction.time // 60,
                    "actual": {a: round(self.junction.congestion(a), 1) for a in APPROACHES},
                    "forecast": forecast_5min(self.junction),
                })

    def _catch_up(self):
        due = int((time.monotonic() - self.updated) * SPEED)
        if due > 0:
            self._advance(min(due, MAX_CATCH_UP))
            self.updated = time.monotonic()

    def set_level(self, level: str):
        with self.lock:
            self._catch_up()
            self.level = level

    def forecast_check(self) -> dict:
        """What the model said 5 minutes earlier, next to what happened."""
        with self.lock:
            self._catch_up()
            entries = {e["minute"]: e for e in self.history}
        rows, model_errors, guess_errors = [], [], []
        for minute, entry in entries.items():
            earlier = entries.get(minute - 5)
            if not earlier:
                continue
            rows.append({"minute": minute, "actual": entry["actual"], "forecast": earlier["forecast"]})
            for a in APPROACHES:
                model_errors.append(abs(earlier["forecast"][a] - entry["actual"][a]))
                guess_errors.append(abs(earlier["actual"][a] - entry["actual"][a]))
        return {
            "rows": rows,
            "model_mae": round(float(np.mean(model_errors)), 1),
            "no_change_guess_mae": round(float(np.mean(guess_errors)), 1),
        }

    def state(self) -> dict:
        with self.lock:
            self._catch_up()
            j = self.junction
            forecasts, state = forecast_all(j), j.state()
            directions = {}
            for a in APPROACHES:
                d = state.get(a)
                directions[a] = {
                    "direction": a,
                    "vehicle_count": d.vehicle_count,
                    "queue_length": d.queue_length,
                    "average_speed_kmh": round(d.average_speed_kmh, 1),
                    "occupancy": round(d.occupancy, 2),
                    "density_veh_km": round(d.density_veh_km, 1),
                    "congestion_score": round(j.congestion(a), 1),
                    "forecast_5min": forecasts[a][5],
                    "forecast_10min": forecasts[a][10],
                    "forecast_15min": forecasts[a][15],
                    "risk_level": risk_level(max(forecasts[a].values())),
                }
            return {
                "sim_time": j.time,
                "level": self.level,
                "current_phase": j.phase,
                "changing": j.change_left > 0,
                "active_green_sec": j.green_sec,
                "directions": directions,
                "decision": j.decision.to_dict(),
            }


live = LiveJunction()


@lru_cache(maxsize=64)
def compare(scenario: str, seed: int, duration_sec: int) -> dict:
    """Run the same cars (same seed) through each way of controlling the lights."""
    def run(controller, forecast=None):
        return run_scenario(scenario, controller, seed, duration_sec, forecast)

    fixed, tuned, adaptive = run("fixed"), run("tuned"), run("adaptive", forecast_5min)
    return {
        "scenario": scenario, "seed": seed, "duration_sec": duration_sec,
        "fixed": fixed, "tuned": tuned, "adaptive": adaptive,
        "less_waiting_than_fixed_pct": less_waiting_pct(fixed, adaptive),
        "less_waiting_than_tuned_pct": less_waiting_pct(tuned, adaptive),
    }


def less_waiting_pct(old: dict, new: dict) -> float:
    """How much shorter the average wait is, in percent. Negative means it got longer."""
    before, after = old["avg_waiting_time_sec"], new["avg_waiting_time_sec"]
    return round((before - after) / before * 100, 1) if before else 0.0
