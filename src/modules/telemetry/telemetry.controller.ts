import { NitroServer } from '../../sdk/nitrostack';
import { DEFAULT_THRESHOLDS, TelemetryFrame, EvaluationResult } from '../../config/thresholds.js';
import { telemetryStore } from '../../db/telemetryStore.js';

export function registerTelemetryModule(server: NitroServer) {
  server.registerTool({
    name: 'evaluate_telemetry',
    description: 'Evaluates satellite telemetry frame through safety envelope, space-weather filter, and sensor isolation.',
    parameters: {
      type: 'object',
      properties: {
        bus_voltage: { type: 'number', description: 'Main bus voltage (V)' },
        battery_temp: { type: 'number', description: 'Battery temperature (C)' },
        tumbling_rate: { type: 'number', description: 'ADCS tumbling rate (deg/s)' },
        gyro_star_residual: { type: 'number', description: 'Gyroscope vs Star Tracker residual' },
        seu_counter: { type: 'number', description: 'Single Event Upset counter' },
        is_saa_crossing: { type: 'boolean', description: 'Whether satellite is crossing South Atlantic Anomaly' },
        satellite_id: { type: 'string', description: 'Satellite ID designation' }
      },
      required: ['bus_voltage', 'battery_temp', 'tumbling_rate', 'gyro_star_residual', 'seu_counter', 'is_saa_crossing']
    },
    handler: async (args: TelemetryFrame) => {
      const timestamp = new Date().toISOString();
      const satId = args.satellite_id || 'SAT-ALPHA-1';
      let result: EvaluationResult;

      // 1. Hard Safety Envelope
      if (
        args.bus_voltage < DEFAULT_THRESHOLDS.min_bus_voltage ||
        args.battery_temp > DEFAULT_THRESHOLDS.max_battery_temp ||
        args.tumbling_rate > DEFAULT_THRESHOLDS.max_tumbling_rate
      ) {
        result = {
          decision: 'SAFE_MODE',
          reason: 'Hard Safety Limit Tripped',
          class: 'True Anomaly',
          confidence: 1.0,
          action: 'Immediate safing triggered by hardware envelope.',
          timestamp,
          telemetry: { ...args, timestamp, satellite_id: satId }
        };
      }
      // 2. Space Weather Corroboration
      else if (
        args.is_saa_crossing &&
        args.seu_counter > DEFAULT_THRESHOLDS.min_seu_saa_glitch &&
        args.gyro_star_residual > 0.5
      ) {
        result = {
          decision: 'CONTINUE_MISSION',
          reason: 'Space Weather Glitch Corroborated by SAA & SEU flux',
          class: 'Space-Weather Glitch',
          confidence: 0.94,
          action: 'Applied transient filter. Deweighted corrupted samples. Safe-mode avoided.',
          timestamp,
          telemetry: { ...args, timestamp, satellite_id: satId }
        };
      }
      // 3. Sensor Fault Isolation
      else if (args.gyro_star_residual > DEFAULT_THRESHOLDS.max_gyro_residual && !args.is_saa_crossing) {
        result = {
          decision: 'ISOLATE_SENSOR',
          reason: 'Single-channel gyro drift without cross-subsystem impact',
          class: 'Sensor Fault',
          confidence: 0.91,
          action: 'Switched to redundant Star Tracker ADCS mode. Deweighted primary gyro.',
          timestamp,
          telemetry: { ...args, timestamp, satellite_id: satId }
        };
      }
      // 4. Nominal
      else {
        result = {
          decision: 'NOMINAL',
          reason: 'Telemetry within normal operating range',
          class: 'Nominal',
          confidence: 0.99,
          action: 'Continue standard payload operations.',
          timestamp,
          telemetry: { ...args, timestamp, satellite_id: satId }
        };
      }

      telemetryStore.recordEvaluation(result);
      return result;
    }
  });
}
