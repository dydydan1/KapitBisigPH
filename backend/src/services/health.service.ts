export interface HealthStatus {
  status: 'ok';
  service: string;
  uptimeSeconds: number;
  timestamp: string;
}

// Reports that the API process is running. It does not check a database,
// because no database is configured in Phase 1.
export function getHealthStatus(): HealthStatus {
  return {
    status: 'ok',
    service: 'kapit-bisig-api',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  };
}
