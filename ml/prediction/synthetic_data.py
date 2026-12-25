"""
ml/prediction/synthetic_data.py

Makes the training data by running the junction simulation many times with random demand.
Half of the runs use fixed lights and half use adaptive lights, so the models see heavy
jams as well as smooth traffic.
Each row is one approach at one moment: what could be measured then (the features), and
the congestion score 5, 10 and 15 minutes later (the targets).

Usage:
    python -m ml.prediction.synthetic_data
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

from ml.prediction.predictor import FEATURE_NAMES, HORIZONS
from simulation.queue_model import APPROACHES, Junction

ROOT = Path(__file__).resolve().parent.parent.parent
DATASET = ROOT / "datasets" / "processed" / "synthetic_traffic_dataset.csv"

RUN_SEC = 2 * 3600
SAMPLE_SEC = 60
WARM_UP_SEC = 600   # the features look back 10 minutes


def random_demand(rng: np.random.Generator):
    """Cars per hour that rise and fall smoothly, with one or two rush periods."""
    base = rng.uniform(80, 420, 4)
    peaks = [(rng.uniform(0, RUN_SEC), rng.uniform(500, 1500), rng.uniform(0, 700, 4))
             for _ in range(rng.integers(1, 3))]

    def rate(t):
        extra = sum(size * np.exp(-((t - centre) / width) ** 2) for centre, width, size in peaks)
        return base + extra

    return rate


def generate_traffic_dataset(num_runs: int = 200, seed: int = 42) -> pd.DataFrame:
    rows = []
    for run in range(num_runs):
        rng = np.random.default_rng([seed, run])
        junction = Junction(random_demand(rng), "adaptive" if run % 2 else "fixed", seed=int(rng.integers(1_000_000)))
        samples = {}
        for second in range(RUN_SEC):
            junction.step()
            if junction.time % SAMPLE_SEC == 0:
                samples[junction.time] = {a: (junction.features(a), junction.congestion(a)) for a in APPROACHES}
        last = RUN_SEC - max(HORIZONS) * 60
        for t in range(WARM_UP_SEC, last + 1, SAMPLE_SEC):
            for a in APPROACHES:
                row = {"run": run, "controller": junction.controller, "time_sec": t, "direction": a}
                row.update(zip(FEATURE_NAMES, samples[t][a][0]))
                row.update({f"target_congestion_{h}min": samples[t + h * 60][a][1] for h in HORIZONS})
                rows.append(row)
    return pd.DataFrame(rows).round(3)


if __name__ == "__main__":
    data = generate_traffic_dataset()
    DATASET.parent.mkdir(parents=True, exist_ok=True)
    data.to_csv(DATASET, index=False)
    print(f"Saved {len(data)} rows from {data['run'].nunique()} simulated runs to {DATASET.name}")
