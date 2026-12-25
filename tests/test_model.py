import json

import pytest

from ml.features.congestion import CongestionEstimator
from ml.optimization.heuristic_optimizer import DirectionState, HeuristicOptimizer, TrafficState
from ml.prediction.predictor import FEATURE_NAMES, HORIZONS, MODELS_DIR, CongestionPredictor
from simulation.queue_model import CHANGE_SEC, Junction, SCENARIOS, run_scenario, scenario_rate, tuned_greens


def queues(north=0, south=0, east=0, west=0):
    return TrafficState(100, *(DirectionState(n, queue_length=q) for n, q in
                               [("NORTH", north), ("SOUTH", south), ("EAST", east), ("WEST", west)]))


def test_optimiser_gives_green_to_the_longer_queue():
    d = HeuristicOptimizer().optimize(queues(north=20, east=3), "EW", elapsed_green_sec=20)
    assert d.recommended_phase == "NS" and d.switched


def test_optimiser_does_not_switch_for_a_small_difference():
    d = HeuristicOptimizer().optimize(queues(north=6, east=5), "EW", elapsed_green_sec=20)
    assert not d.switched


def test_optimiser_switches_when_nobody_is_left_on_green():
    d = HeuristicOptimizer().optimize(queues(north=1), "EW", elapsed_green_sec=10)
    assert d.switched


def test_optimiser_keeps_the_minimum_green():
    d = HeuristicOptimizer().optimize(queues(north=20, east=3), "EW", elapsed_green_sec=5)
    assert d.recommended_phase == "EW" and not d.switched


def test_optimiser_does_not_hold_green_past_the_maximum():
    busy = queues(north=40, east=1)
    assert not HeuristicOptimizer().optimize(busy, "NS", elapsed_green_sec=60).switched
    assert HeuristicOptimizer().optimize(busy, "NS", elapsed_green_sec=90).switched
    nobody_waiting = queues(north=40)
    assert not HeuristicOptimizer().optimize(nobody_waiting, "NS", elapsed_green_sec=90).switched


def test_congestion_score_rises_with_the_queue():
    score = CongestionEstimator().score_direction
    empty = DirectionState("NORTH", average_speed_kmh=60)
    full = DirectionState("NORTH", queue_length=50, occupancy=1, density_veh_km=120)
    assert score(empty) == 0 and score(full) == 100


def test_no_car_is_lost():
    j = Junction(scenario_rate("peak_hour"), "adaptive", seed=3).run(600)
    arrived = sum(sum(a) for a in j.arrivals.values())
    inside = sum(len(q) for q in j.queue.values()) + sum(len(d) for d in j.driving.values())
    assert arrived == len(j.waits) + inside


def test_nobody_moves_while_the_light_changes():
    j = Junction(scenario_rate("peak_hour"), "fixed", seed=3)
    while j.change_left != CHANGE_SEC:
        j.step()
    left = len(j.waits)
    j.run(CHANGE_SEC)
    assert len(j.waits) == left


def test_tuned_lights_follow_the_traffic():
    quiet, busy_north = tuned_greens(scenario_rate("low")), tuned_greens(scenario_rate("north_heavy"))
    assert quiet == {"NS": 10, "EW": 10}
    assert busy_north["NS"] > busy_north["EW"]


@pytest.mark.parametrize("scenario", SCENARIOS)
def test_adaptive_waits_less_than_fixed_and_tuned(scenario):
    def wait(controller):   # average of 10 runs, because single runs vary a lot
        return sum(run_scenario(scenario, controller, seed)["avg_waiting_time_sec"] for seed in range(10)) / 10

    assert wait("adaptive") < wait("fixed")
    assert wait("adaptive") < wait("tuned")


def test_features_match_the_models():
    j = Junction(scenario_rate("balanced"), seed=1).run(900)
    row = j.features("NORTH")
    assert len(row) == len(FEATURE_NAMES)
    forecast = CongestionPredictor().predict([row])[0]
    assert set(forecast) == set(HORIZONS)


def test_models_beat_the_no_change_guess():
    metrics = json.loads((MODELS_DIR / "training_metrics.json").read_text())
    for m in metrics.values():
        assert m["model"]["mae"] < m["no_change_guess"]["mae"]
        assert m["model"]["rmse"] < m["no_change_guess"]["rmse"]
