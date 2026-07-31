export interface TelemetryFrame {
  bus_voltage: number;
  battery_temp: number;
  tumbling_rate: number;
  gyro_star_residual: number;
  seu_counter: number;
  is_saa_crossing: boolean;
  timestamp?: string;
  satellite_id?: string;
}

export interface EvaluationResult {
  decision: 'NOMINAL' | 'CONTINUE_MISSION' | 'ISOLATE_SENSOR' | 'SAFE_MODE';
  reason: string;
  class: 'Nominal' | 'Space-Weather Glitch' | 'Sensor Fault' | 'True Anomaly';
  confidence: number;
  action: string;
  timestamp: string;
  telemetry: TelemetryFrame;
}

export interface SafetyThresholds {
  min_bus_voltage: number;
  max_battery_temp: number;
  max_tumbling_rate: number;
  max_gyro_residual: number;
  min_seu_saa_glitch: number;
}

export const DEFAULT_THRESHOLDS: SafetyThresholds = {
  min_bus_voltage: 22.0,
  max_battery_temp: 55.0,
  max_tumbling_rate: 10.0,
  max_gyro_residual: 0.8,
  min_seu_saa_glitch: 5
};
