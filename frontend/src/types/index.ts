export interface Direction {
  direction: string;
  vehicle_count: number;
  queue_length: number;
  average_speed_kmh: number;
  occupancy: number;
  density_veh_km: number;
  congestion_score: number;
  forecast_5min: number;
  forecast_10min: number;
  forecast_15min: number;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
}

export type Level = 'quiet' | 'normal' | 'rush';

export interface Decision {
  current_phase: string;
  recommended_phase: string;
  recommended_green_sec: number;
  reason: string;
  expected_queue_reduction: number;
  switched: boolean;
  ns_priority_score: number;
  ew_priority_score: number;
}

export interface IntersectionState {
  sim_time: number;
  level: Level;
  current_phase: 'NS' | 'EW';
  changing: boolean;
  active_green_sec: number;
  directions: Record<string, Direction>;
  decision: Decision;
}

export interface RunResult {
  avg_waiting_time_sec: number;
  avg_queue_length: number;
  throughput: number;
  avg_speed_kmh: number;
  total_stops: number;
}

export interface Comparison {
  scenario: string;
  fixed: RunResult;
  tuned: RunResult;
  adaptive: RunResult;
  less_waiting_than_fixed_pct: number;
  less_waiting_than_tuned_pct: number;
}

export interface Benchmarks {
  seeds: number;
  duration_sec: number;
  rows: {
    scenario: string;
    fixed: RunResult;
    tuned: RunResult;
    adaptive_no_forecast: RunResult;
    adaptive: RunResult;
    less_waiting_than_tuned_pct: number;
    runs_better_than_tuned: number;
  }[];
}

export interface ForecastCheck {
  rows: { minute: number; actual: Record<string, number>; forecast: Record<string, number> }[];
  model_mae: number;
  no_change_guess_mae: number;
}

export interface Scores { mae: number; rmse: number; r2_score: number }
export type Metrics = Record<string, { model: Scores; no_change_guess: Scores; num_train: number; num_test: number }>;
export type Importance = Record<string, Record<string, number>>;
