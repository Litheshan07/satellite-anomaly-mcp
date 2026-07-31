export interface TelemetryFrame {
  // Original & Python integrated features
  gyro?: number;
  star_tracker?: number;
  battery_voltage?: number;
  temperature?: number;
  wheel_current?: number;
  radiation_flux?: number;
  saa_flag?: number | boolean;
  ecc_errors?: number;
  watchdog_resets?: number;

  // Legacy field support for backwards compatibility in MCP calls
  bus_voltage?: number;
  battery_temp?: number;
  tumbling_rate?: number;
  gyro_star_residual?: number;
  seu_counter?: number;
  is_saa_crossing?: boolean;

  timestamp?: string;
  satellite_id?: string;
}

export interface DetailedTelemetry {
  gyro: number;
  star_tracker: number;
  battery_voltage: number;
  temperature: number;
  wheel_current: number;
  radiation_flux: number;
  saa_flag: number;
  ecc_errors: number;
  watchdog_resets: number;
  satellite_id: string;
  timestamp: string;
}

export interface EvaluationResult {
  class: 'NOMINAL' | 'SENSOR_FAULT' | 'SPACE_WEATHER' | 'BATTERY_FAILURE' | 'THERMAL_FAILURE' | 'SATELLITE_TUMBLING' | 'REACTION_WHEEL_FAILURE' | 'MEMORY_CORRUPTION';
  severity: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  action: 'CONTINUE_MISSION' | 'LOG_AND_CONTINUE' | 'SWITCH_TO_REDUNDANT_SENSOR' | 'REBOOT_COMPUTER' | 'SAFE_MODE';
  confidence: number;
  health_score: number;
  reason: string;
  timestamp: string;
  telemetry: DetailedTelemetry;
  features?: {
    gyro_mean: number;
    gyro_std: number;
    voltage_mean: number;
    voltage_std: number;
    gyro_residual: number;
  };
}

export interface SafetyThresholds {
  min_battery_voltage: number;
  max_temperature: number;
  max_tumbling_limit: number;
  max_wheel_current: number;
  max_ecc_errors: number;
  min_radiation_flux_space_weather: number;
  max_gyro_residual: number;
}

export const DEFAULT_THRESHOLDS: SafetyThresholds = {
  min_battery_voltage: 18.0,
  max_temperature: 80.0,
  max_tumbling_limit: 5.0,
  max_wheel_current: 5.0,
  max_ecc_errors: 20,
  min_radiation_flux_space_weather: 50,
  max_gyro_residual: 1.0
};
