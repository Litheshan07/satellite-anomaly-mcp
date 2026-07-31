export interface DashboardWidgetConfig {
  widgetId: string;
  title: string;
  type: 'TELEMETRY_GAUGE' | 'ANOMALY_TIMELINE' | 'ACTION_PANEL';
  refreshIntervalMs: number;
}

export const TELEMETRY_DASHBOARD_WIDGET: DashboardWidgetConfig = {
  widgetId: 'sat-telemetry-dashboard',
  title: 'Real-time Satellite Telemetry Health',
  type: 'TELEMETRY_GAUGE',
  refreshIntervalMs: 2000
};

export const ANOMALY_TIMELINE_WIDGET: DashboardWidgetConfig = {
  widgetId: 'sat-anomaly-timeline',
  title: 'Fault & SAA Radiation Event Stream',
  type: 'ANOMALY_TIMELINE',
  refreshIntervalMs: 5000
};
