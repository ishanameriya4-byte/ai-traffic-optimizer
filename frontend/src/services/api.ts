import { Benchmarks, Comparison, ForecastCheck, Importance, IntersectionState, Level, Metrics } from '../types';

// If the backend is down this throws, and the page says so. It never shows made-up numbers.
async function get<T>(path: string, method = 'GET'): Promise<T> {
  const res = await fetch(`/api/v1${path}`, { method });
  if (!res.ok) throw new Error(`The server answered with an error (${res.status})`);
  return res.json();
}

export const fetchState = () => get<IntersectionState>('/intersections/main/state');
export const setLevel = (level: Level) => get<IntersectionState>(`/intersections/main/level?level=${level}`, 'PUT');
export const fetchCheck = () => get<ForecastCheck>('/predictions/check');
export const fetchMetrics = () => get<Metrics>('/predictions/metrics');
export const fetchImportance = () => get<Importance>('/predictions/importance');
export const fetchBenchmarks = () => get<Benchmarks>('/experiments/benchmarks');
export const fetchComparison = (scenario: string, seed: number) =>
  get<Comparison>(`/simulation/compare?scenario=${scenario}&seed=${seed}`);
