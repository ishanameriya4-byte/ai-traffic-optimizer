"""
Compares four ways of controlling the lights in every scenario and saves the averages.

- fixed: 45 seconds of green for each side
- tuned: the best fixed times for the average traffic (Webster's formula)
- adaptive_no_forecast: the rule-based optimiser, without the forecast models
- adaptive: the same optimiser with the 5-minute forecast

Each scenario is run with 20 random seeds, one hour each. All controllers get the same cars.

Usage:
    python -m experiments.run_benchmarks
"""

import json

import numpy as np

from backend.app.services.simulation_service import forecast_5min, less_waiting_pct
from ml.prediction.predictor import ROOT
from simulation.queue_model import SCENARIOS, run_scenario

SEEDS = range(20)
CONTROLLERS = {
    "fixed": ("fixed", None),
    "tuned": ("tuned", None),
    "adaptive_no_forecast": ("adaptive", None),
    "adaptive": ("adaptive", forecast_5min),
}


def average(results: list[dict]) -> dict:
    return {key: round(float(np.mean([r[key] for r in results])), 1) for key in results[0]}


def main():
    rows = []
    for scenario in SCENARIOS:
        runs = {name: [run_scenario(scenario, controller, seed, 3600, forecast) for seed in SEEDS]
                for name, (controller, forecast) in CONTROLLERS.items()}
        row = {name: average(results) for name, results in runs.items()}
        rows.append({
            "scenario": scenario, **row,
            "less_waiting_than_tuned_pct": less_waiting_pct(row["tuned"], row["adaptive"]),
            "runs_better_than_tuned": sum(a["avg_waiting_time_sec"] < t["avg_waiting_time_sec"]
                                          for a, t in zip(runs["adaptive"], runs["tuned"])),
        })
        waits = "  ".join(f"{name} {row[name]['avg_waiting_time_sec']}" for name in CONTROLLERS)
        print(f"{scenario:12} {waits}  better in {rows[-1]['runs_better_than_tuned']}/{len(SEEDS)}")
    path = ROOT / "experiments" / "results" / "benchmarks.json"
    path.write_text(json.dumps({"seeds": len(SEEDS), "duration_sec": 3600, "rows": rows}, indent=2))


if __name__ == "__main__":
    main()
