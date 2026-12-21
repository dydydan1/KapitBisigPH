import type { HealthResponse } from '../types/api';
import { getJson } from './apiClient';

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return getJson<HealthResponse>('/health', signal);
}
