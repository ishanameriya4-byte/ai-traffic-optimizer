"""
ml/prediction/predictor.py

Loads the three trained XGBoost models and forecasts the congestion score of an
approach 5, 10 and 15 minutes ahead. Each horizon has its own model.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from xgboost import Booster, DMatrix

ROOT = Path(__file__).resolve().parent.parent.parent
MODELS_DIR = ROOT / "experiments" / "results" / "models"

HORIZONS = [5, 10, 15]

# Same order as Junction.features(). The first seven are averages over the last minute.
FEATURE_NAMES = [
    "vehicle_count", "queue_length", "average_speed_kmh", "occupancy", "density_veh_km",
    "waiting_time_sec", "congestion_score_current", "arrivals_last_5min", "arrivals_previous_5min",
    "adaptive_lights",
]


def model_path(horizon: int, models_dir: Path = MODELS_DIR) -> Path:
    return models_dir / f"xgboost_horizon_{horizon}min.json"


class CongestionPredictor:
    def __init__(self, models_dir: Path = MODELS_DIR):
        self.models = {}
        for h in HORIZONS:
            path = model_path(h, models_dir)
            if not path.exists():
                raise FileNotFoundError(f"{path} is missing. Run: python -m ml.training.train")
            # One thread: we only predict four rows at a time, so more threads slow it down
            self.models[h] = Booster({"nthread": 1}, model_file=str(path))

    def predict(self, features: list[list[float]]) -> list[dict[int, float]]:
        """One {5: score, 10: score, 15: score} per row of features."""
        rows = DMatrix(np.asarray(features, dtype=float))
        by_horizon = {h: np.clip(m.predict(rows), 0, 100) for h, m in self.models.items()}
        return [{h: round(float(by_horizon[h][i]), 1) for h in HORIZONS} for i in range(len(features))]
