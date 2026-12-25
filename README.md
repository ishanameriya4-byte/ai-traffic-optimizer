# Traffic Congestion Prediction and Signal Control Prototype

A research prototype for one four-way junction. It simulates traffic, forecasts congestion 5, 10 and 15 minutes ahead, and recommends which signal should be green and for how long.

**All traffic is simulated.** It has not been tested on a real road.

## How it works

1. **Simulation** (`simulation/queue_model.py`): cars arrive at random, queue at the lights and leave on green.
2. **Forecast** (`ml/`): three XGBoost models, one for each forecast time, predict a congestion score from 0 to 100.
3. **Signal control** (`ml/optimization/heuristic_optimizer.py`): a rule-based optimiser scores each side from its queue (35%), waiting time (30%), density (20%) and 5-minute forecast (15%). After 10 seconds of green it changes the light if nobody is left on this side, if the other side scores more than twice as high, or after 90 seconds.
4. **API and dashboard**: FastAPI serves the results to a React dashboard.

## Results

### Forecasts

Error on 40 simulated runs that were not used for training. Half of them have fixed lights and half adaptive lights. The simple guess is "congestion stays as it is now".

| Forecast | MAE | RMSE | R² | Simple guess MAE | Simple guess RMSE |
|---|---|---|---|---|---|
| 5 min | 4.87 | 7.24 | 0.761 | 5.71 | 8.55 |
| 10 min | 6.06 | 9.92 | 0.561 | 6.95 | 11.66 |
| 15 min | 7.02 | 11.74 | 0.38 | 8.12 | 14.09 |

The dashboard also checks the forecasts live: it draws what the model said 5 minutes earlier over what really happened.

### Signals

Average wait per car, over 20 simulated hours for each kind of traffic. "Well timed" uses the best fixed times for the average traffic (Webster's formula).

| Traffic | Fixed, 45 s | Fixed, well timed | Adaptive, no forecast | Adaptive |
|---|---|---|---|---|
| Low | 16.5 s | 7.3 s | 4.6 s | 4.6 s |
| Balanced | 17.3 s | 8.2 s | 7.7 s | 7.6 s |
| North heavy | 19.6 s | 9.3 s | 8.3 s | 8.3 s |
| East heavy | 19.2 s | 9.4 s | 8.3 s | 8.3 s |
| Peak hour | 20.2 s | 11.5 s | 10.1 s | 9.9 s |
| Surge | 19.9 s | 9.4 s | 8.7 s | 8.6 s |
| Uneven | 19.4 s | 10.1 s | 8.7 s | 8.6 s |
| Changing | 22.5 s | 30.1 s | 9.3 s | 9.2 s |

What this shows:

- With steady traffic, well-timed fixed lights are already good, so adaptive lights add a smaller gain.
- Adaptive lights help most when traffic changes. In "Changing", the rush moves from one road to the other, and one fixed plan cannot suit both. A city could also use different fixed plans for different hours, which is not tested here.
- The forecast adds very little to signal control. Almost all of the gain comes from reacting to the current queues.

These numbers are for this simulation only. A real junction has turning cars, pedestrians and more lanes.

## Run it

On Windows, double-click `run.bat`. Or, with Python 3.10 or newer:

```bash
pip install -r requirements.txt
uvicorn backend.app.main:app --port 8000
```

Open http://localhost:8000. The API documentation is at http://localhost:8000/docs.

## Make the results again

```bash
pip install -r requirements-dev.txt
python -m ml.prediction.synthetic_data   # training data, about 1 minute
python -m ml.training.train              # models and their error
python -m experiments.run_benchmarks     # four ways to run the lights
pytest
```

To change the dashboard you need Node.js: `cd frontend`, `npm install`, `npm run build`.

## API

| Address | What it returns |
|---|---|
| `/api/v1/intersections/main/state` | Live junction, forecasts and signal decision |
| `/api/v1/predictions` | Forecasts for the four approaches |
| `/api/v1/predictions/metrics` | MAE, RMSE and R-squared |
| `/api/v1/predictions/check` | Past forecasts and what really happened |
| `/api/v1/signals/decision` | Recommended phase, green time and reason |
| `/api/v1/simulation/compare` | Fixed, well-timed and adaptive lights on the same traffic |

## Limitations

- One lane on each side, and no turning cars or pedestrians.
- The models learned from the same simulation they are tested on.
- `unfinished/` holds earlier SUMO and video detection work that is not finished and not used.
