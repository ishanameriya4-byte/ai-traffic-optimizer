"""
ml/training/train.py

Trains one XGBoost model for each horizon (5, 10 and 15 minutes) and measures the error
on simulated runs the models have never seen.

Every score is also compared with a simple guess, "congestion stays as it is now". A model
is only useful if it beats that guess.

Usage:
    python -m ml.training.train
"""

from __future__ import annotations

import json

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor

from ml.prediction.predictor import FEATURE_NAMES, HORIZONS, MODELS_DIR, model_path
from ml.prediction.synthetic_data import DATASET, generate_traffic_dataset


def scores(actual, predicted) -> dict:
    return {
        "mae": round(float(mean_absolute_error(actual, predicted)), 2),
        "rmse": round(float(np.sqrt(mean_squared_error(actual, predicted))), 2),
        "r2_score": round(float(r2_score(actual, predicted)), 3),
    }


def train_models() -> dict:
    if DATASET.exists():
        data = pd.read_csv(DATASET)
    else:
        data = generate_traffic_dataset()
        DATASET.parent.mkdir(parents=True, exist_ok=True)
        data.to_csv(DATASET, index=False)

    # Split by run, not by row. Rows a minute apart look alike, so a random split would
    # put near-copies of the training rows in the test set and make the error look too low.
    test_runs = data["run"] >= data["run"].max() * 0.8
    train, test = data[~test_runs], data[test_runs]
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    metrics, importance = {}, {}
    for h in HORIZONS:
        target = f"target_congestion_{h}min"
        model = XGBRegressor(n_estimators=250, learning_rate=0.04, max_depth=4, subsample=0.8,
                             colsample_bytree=0.8, min_child_weight=20, random_state=42)
        model.fit(train[FEATURE_NAMES].to_numpy(), train[target])
        model.save_model(model_path(h))
        metrics[f"horizon_{h}min"] = {
            "model": scores(test[target], model.predict(test[FEATURE_NAMES].to_numpy())),
            "no_change_guess": scores(test[target], test["congestion_score_current"]),
            # The same errors for each kind of lights
            "by_lights": {kind: {"model": scores(part[target], model.predict(part[FEATURE_NAMES].to_numpy())),
                                 "no_change_guess": scores(part[target], part["congestion_score_current"])}
                          for kind, part in test.groupby("controller")},
            "test_runs": int(test["run"].nunique()), "num_train": len(train), "num_test": len(test),
        }
        importance[f"horizon_{h}min"] = {
            name: round(float(v), 3) for name, v in zip(FEATURE_NAMES, model.feature_importances_)}

    (MODELS_DIR / "training_metrics.json").write_text(json.dumps(metrics, indent=2))
    (MODELS_DIR / "feature_importance.json").write_text(json.dumps(importance, indent=2))
    return metrics


if __name__ == "__main__":
    for name, result in train_models().items():
        print(name)
        for who in ("model", "no_change_guess"):
            print(f"  {who:16}", result[who])
            for kind, part in result["by_lights"].items():
                print(f"    {kind:14}", part[who])
