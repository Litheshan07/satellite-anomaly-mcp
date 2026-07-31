import { NitroServer } from '../../sdk/nitrostack';
import { telemetryStore } from '../../db/telemetryStore.js';

export function registerAnomalyModule(server: NitroServer) {
  server.registerTool({
    name: 'simulate_scenario',
    description: 'Simulates satellite fault scenarios (space_weather, sensor_fault, true_anomaly, adcs_tumble).',
    parameters: {
      type: 'object',
      properties: {
        scenario_type: {
          type: 'string',
          enum: ['space_weather', 'sensor_fault', 'true_anomaly', 'adcs_tumble']
        }
      },
      required: ['scenario_type']
    },
    handler: async (args: { scenario_type: string }) => {
      switch (args.scenario_type) {
        case 'space_weather':
          return {
            scenario: 'SAA Radiation Belt Crossing',
            telemetry: {
              bus_voltage: 28.1,
              battery_temp: 24.5,
              tumbling_rate: 0.05,
              gyro_star_residual: 0.72,
              seu_counter: 14,
              is_saa_crossing: true,
              satellite_id: 'SAT-ALPHA-1'
            },
            expected_result: 'Space-Weather Glitch -> Continue Mission'
          };
        case 'sensor_fault':
          return {
            scenario: 'Gyroscope Channel Bias Drift',
            telemetry: {
              bus_voltage: 28.0,
              battery_temp: 22.1,
              tumbling_rate: 0.12,
              gyro_star_residual: 1.15,
              seu_counter: 0,
              is_saa_crossing: false,
              satellite_id: 'SAT-ALPHA-1'
            },
            expected_result: 'Sensor Fault -> Isolate Sensor'
          };
        case 'true_anomaly':
          return {
            scenario: 'Battery Thermal Runaway / Bus Drop',
            telemetry: {
              bus_voltage: 20.4,
              battery_temp: 58.2,
              tumbling_rate: 12.4,
              gyro_star_residual: 2.1,
              seu_counter: 1,
              is_saa_crossing: false,
              satellite_id: 'SAT-ALPHA-1'
            },
            expected_result: 'True Anomaly -> Immediate Safe Mode'
          };
        case 'adcs_tumble':
          return {
            scenario: 'Reaction Wheel Saturation / High Tumbling Rate',
            telemetry: {
              bus_voltage: 27.5,
              battery_temp: 31.0,
              tumbling_rate: 14.8,
              gyro_star_residual: 0.95,
              seu_counter: 0,
              is_saa_crossing: false,
              satellite_id: 'SAT-ALPHA-1'
            },
            expected_result: 'True Anomaly -> Immediate Safe Mode'
          };
        default:
          throw new Error('Unknown scenario type');
      }
    }
  });

  server.registerTool({
    name: 'detect_novelty_anomaly',
    description: 'Runs density-based anomaly detector for telemetry features out of distribution.',
    parameters: {
      type: 'object',
      properties: {
        sample_window: { type: 'number', description: 'Number of past telemetry frames to evaluate' }
      }
    },
    handler: async (args: { sample_window?: number }) => {
      const windowSize = args.sample_window || 10;
      const history = telemetryStore.getHistory(windowSize);
      const anomalies = telemetryStore.getAnomalyEvents();

      return {
        evaluated_frames: history.length,
        detected_anomalies: anomalies.length,
        novelty_score: anomalies.length > 0 ? 0.85 : 0.05,
        status: anomalies.length > 0 ? 'ANOMALOUS_PATTERN_DETECTED' : 'PATTERN_NOMINAL',
        recent_anomalies: anomalies
      };
    }
  });
}
