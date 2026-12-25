"""
simulation/queue_model.py

A small traffic simulation of one four-way junction, in plain Python (no SUMO needed).

Each approach has one lane. Cars arrive at random, drive 300 m to the stop line and
queue there. While their light is green, one car leaves every 2 seconds. Changing the
light costs 5 seconds (3 s yellow + 2 s all red) when nobody moves.

Everything the dashboard, the forecast models and the benchmarks use comes from here.
"""

from __future__ import annotations

from collections import deque

import numpy as np

from ml.features.congestion import CongestionEstimator
from ml.optimization.heuristic_optimizer import DirectionState, HeuristicOptimizer, SignalDecision, TrafficState

APPROACHES = ["NORTH", "SOUTH", "EAST", "WEST"]
GREEN_FOR = {"NS": ("NORTH", "SOUTH"), "EW": ("EAST", "WEST")}

ROAD_M = 300.0
FREE_SPEED_KMH = 50.0
DRIVE_SEC = round(ROAD_M / (FREE_SPEED_KMH / 3.6))  # time to reach the stop line
CAR_LENGTH_M = 7.5                                  # car plus gap, when queued
SEC_PER_CAR = 2                                     # one car leaves every 2 s on green
CHANGE_SEC = 5                                      # yellow + all red
FIXED_GREEN_SEC = 45
MIN_GREEN_SEC = 10

# Cars per hour on each approach: north, south, east, west
SCENARIOS = {
    "low":         (50, 50, 50, 50),
    "balanced":    (200, 200, 200, 200),
    "north_heavy": (500, 200, 150, 150),
    "east_heavy":  (150, 150, 500, 200),
    "peak_hour":   (500, 400, 400, 300),
    "surge":       (250, 200, 200, 150),   # north and south double after 5 minutes
    "uneven":      (450, 100, 300, 50),
    "changing":    (420, 300, 420, 300),   # the rush moves from north/south to east/west
}


def scenario_rate(name: str):
    """Return a function giving cars per hour on each approach at time t."""
    base = np.array(SCENARIOS[name], dtype=float)
    if name == "surge":
        return lambda t: base * ([2, 2, 1, 1] if t >= 300 else 1)
    if name == "changing":
        return lambda t: base + np.array([300, 200, -300, -200]) * np.sin(2 * np.pi * t / 3600)
    return lambda t: base


def tuned_greens(rate, duration_sec: int = 3600) -> dict[str, int]:
    """Best fixed green times for the average traffic, from Webster's formula.

    This is how engineers time ordinary fixed lights: a short cycle for light traffic, a
    longer one for heavy traffic, and more green for the busier side.
    """
    average = np.mean([rate(t) for t in range(0, duration_sec, 60)], axis=0)
    most_per_hour = 3600 / SEC_PER_CAR
    load = {"NS": max(average[:2]) / most_per_hour, "EW": max(average[2:]) / most_per_hour}
    lost = 2 * CHANGE_SEC
    cycle = (1.5 * lost + 5) / (1 - min(0.9, sum(load.values())))
    share = (np.clip(cycle, 30, 180) - lost) / sum(load.values())
    return {phase: max(MIN_GREEN_SEC, round(share * y)) for phase, y in load.items()}


class Junction:
    """The junction, one second at a time."""

    def __init__(self, rate, controller: str = "adaptive", seed: int = 42, forecast=None):
        """controller is "fixed" (45 s each), "tuned" (Webster) or "adaptive"."""
        self.rate = rate
        self.controller = controller
        self.rng = np.random.default_rng(seed)
        self.forecast = forecast          # optional: junction -> {approach: score in 5 min}
        self.optimizer = HeuristicOptimizer()
        self.greens = tuned_greens(rate) if controller == "tuned" else dict.fromkeys(GREEN_FOR, FIXED_GREEN_SEC)
        self.estimator = CongestionEstimator()

        self.time = 0
        self.phase = "NS"
        self.green_sec = 0                # how long the current light has been green
        self.change_left = 0              # seconds of yellow/all red left
        self.decision: SignalDecision | None = None
        self.predicted = dict.fromkeys(APPROACHES, None)

        self.driving = {a: deque() for a in APPROACHES}   # time each car reaches the line
        self.queue = {a: deque() for a in APPROACHES}     # time each car joined the queue
        self.next_free = dict.fromkeys(APPROACHES, 0)     # when the next car may leave
        self.recent = {a: deque(maxlen=60) for a in APPROACHES}      # last minute of readings
        self.arrivals = {a: deque(maxlen=600) for a in APPROACHES}   # last 10 minutes

        self.waits: list[int] = []        # waiting time of every car that has left
        self.stops = 0
        self.queue_total = 0

    # ── One second ────────────────────────────────────────────────

    def step(self):
        arrivals = self.rng.poisson(np.asarray(self.rate(self.time)) / 3600.0)
        for approach, count in zip(APPROACHES, arrivals):
            self.arrivals[approach].append(int(count))
            self.driving[approach].extend([self.time + DRIVE_SEC] * int(count))

        moving = GREEN_FOR[self.phase] if self.change_left == 0 else ()
        for a in APPROACHES:
            while self.driving[a] and self.driving[a][0] <= self.time:
                self.driving[a].popleft()
                self.queue[a].append(self.time)
            if a in moving and self.queue[a] and self.time >= self.next_free[a]:
                wait = self.time - self.queue[a].popleft()
                self.waits.append(wait)
                self.stops += wait > 0
                self.next_free[a] = self.time + SEC_PER_CAR
            self.recent[a].append(self._reading(a))
            self.queue_total += len(self.queue[a])

        if self.change_left:
            self.change_left -= 1
        else:
            self.green_sec += 1
            self._control()
        self.time += 1

    def run(self, seconds: int) -> "Junction":
        for _ in range(int(seconds)):
            self.step()
        return self

    # ── Signals ───────────────────────────────────────────────────

    def _control(self):
        if self.forecast and self.time % 30 == 0:
            self.predicted = self.forecast(self)
        if self.controller != "adaptive":
            switch = self.green_sec >= self.greens[self.phase]
        else:
            self.decision = self.optimizer.optimize(self.state(), self.phase, self.green_sec)
            switch = self.decision.switched
        if switch:
            self.phase = "EW" if self.phase == "NS" else "NS"
            self.green_sec = 0
            self.change_left = CHANGE_SEC

    # ── Measurements ──────────────────────────────────────────────

    def _reading(self, a: str) -> tuple:
        """count, queue, speed, occupancy, density, wait of the first car, congestion score"""
        queued, driving = len(self.queue[a]), len(self.driving[a])
        count = queued + driving
        speed = FREE_SPEED_KMH * driving / count if count else FREE_SPEED_KMH
        density = count / (ROAD_M / 1000)
        occupancy = min(1.0, queued * CAR_LENGTH_M / ROAD_M)
        wait = self.time - self.queue[a][0] if queued else 0
        score = self.estimator.score_direction(DirectionState(
            a, queue_length=queued, average_speed_kmh=speed, occupancy=occupancy, density_veh_km=density))
        return count, queued, speed, occupancy, density, wait, score

    def congestion(self, a: str) -> float:
        """Congestion score 0-100, averaged over the last minute."""
        return float(np.mean([r[6] for r in self.recent[a]])) if self.recent[a] else 0.0

    def features(self, a: str) -> list[float]:
        """Inputs of the forecast models: last-minute averages, recent arrivals, kind of lights."""
        average = np.mean(self.recent[a], axis=0)
        arrivals = list(self.arrivals[a])
        return [*map(float, average), float(sum(arrivals[-300:])), float(sum(arrivals[-600:-300])),
                float(self.controller == "adaptive")]

    def state(self) -> TrafficState:
        """Current state, in the form the signal optimiser takes."""
        state = TrafficState(sim_time=self.time)
        for a in APPROACHES:
            count, queued, speed, occupancy, density, wait, score = self._reading(a)
            predicted = self.predicted[a]
            setattr(state, a.lower(), DirectionState(
                a, vehicle_count=count, queue_length=queued, average_speed_kmh=speed,
                occupancy=occupancy, density_veh_km=density, waiting_time_sec=wait,
                congestion_score=score, predicted_score_5min=score if predicted is None else predicted))
        return state

    def results(self) -> dict:
        """Averages for the whole run. Cars still queued count too, so nothing is hidden."""
        waits = self.waits + [self.time - t for a in APPROACHES for t in self.queue[a]]
        mean_wait = float(np.mean(waits)) if waits else 0.0
        return {
            "avg_waiting_time_sec": round(mean_wait, 1),
            "avg_queue_length": round(self.queue_total / max(1, self.time), 1),
            "throughput": len(self.waits),
            "avg_speed_kmh": round(ROAD_M / (DRIVE_SEC + mean_wait) * 3.6, 1),
            "total_stops": int(self.stops),
        }


def run_scenario(scenario: str, controller: str, seed: int = 42, duration_sec: int = 3600, forecast=None) -> dict:
    return Junction(scenario_rate(scenario), controller, seed, forecast).run(duration_sec).results()
