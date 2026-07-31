import { NitroServer } from '../../sdk/nitrostack.js';
import { TelemetryFrame, EvaluationResult, DEFAULT_THRESHOLDS } from '../../config/thresholds.js';
import { telemetryStore } from '../../db/telemetryStore.js';
import {
  SlidingWindowBuffer,
  MockClassifier,
  calculateHealthScore,
  normalizeTelemetry,
  hardSafetyCheck
} from './telemetry.engine.js';

const windowBuffer = new SlidingWindowBuffer(5);
const mockClassifier = new MockClassifier();

export function registerTelemetryModule(server: NitroServer) {
  server.registerTool({
    name: 'evaluate_telemetry',
    description: 'Evaluates satellite telemetry frame through hard safety envelope, ML classifier, and sliding window buffer.',
    parameters: {
      type: 'object',
      properties: {
        gyro: { type: 'number', description: 'Gyroscope angular rate (deg/s)' },
        star_tracker: { type: 'number', description: 'Star Tracker reference rate (deg/s)' },
        battery_voltage: { type: 'number', description: 'Main battery bus voltage (V)' },
        temperature: { type: 'number', description: 'Battery/component temperature (°C)' },
        wheel_current: { type: 'number', description: 'Reaction wheel current draw (A)' },
        radiation_flux: { type: 'number', description: 'High-energy particle radiation flux (MeV)' },
        saa_flag: { type: 'number', description: '1 if satellite is in South Atlantic Anomaly, 0 otherwise' },
        ecc_errors: { type: 'number', description: 'Error-Correcting Code memory bitflips' },
        watchdog_resets: { type: 'number', description: 'Command & Data Handling processor resets' },
        satellite_id: { type: 'string', description: 'Satellite identifier' }
      }
    },
    handler: async (args: TelemetryFrame) => {
      const timestamp = new Date().toISOString();
      const telemetry = normalizeTelemetry(args);

      // Add to sliding window buffer
      windowBuffer.push(telemetry);
      const stats = windowBuffer.getStats();

      // 1. Stage 1: Hard Safety Envelope
      const hardSafety = hardSafetyCheck(telemetry);
      if (hardSafety) {
        const result: EvaluationResult = {
          class: hardSafety.class,
          severity: hardSafety.severity,
          action: hardSafety.action,
          confidence: 1.0,
          health_score: calculateHealthScore(telemetry),
          reason: hardSafety.reason,
          timestamp,
          telemetry
        };
        telemetryStore.recordEvaluation(result);
        return result;
      }

      // 2. Stage 2: Hardware Specific Rule Checks
      if (telemetry.wheel_current > DEFAULT_THRESHOLDS.max_wheel_current) {
        const result: EvaluationResult = {
          class: 'REACTION_WHEEL_FAILURE',
          severity: 'HIGH',
          action: 'SAFE_MODE',
          confidence: 0.95,
          health_score: calculateHealthScore(telemetry),
          reason: `Reaction wheel current overload (${telemetry.wheel_current}A > ${DEFAULT_THRESHOLDS.max_wheel_current}A)`,
          timestamp,
          telemetry
        };
        telemetryStore.recordEvaluation(result);
        return result;
      }

      if (telemetry.ecc_errors > DEFAULT_THRESHOLDS.max_ecc_errors) {
        const result: EvaluationResult = {
          class: 'MEMORY_CORRUPTION',
          severity: 'HIGH',
          action: 'REBOOT_COMPUTER',
          confidence: 0.92,
          health_score: calculateHealthScore(telemetry),
          reason: `Memory ECC error counter exceeded limit (${telemetry.ecc_errors} > ${DEFAULT_THRESHOLDS.max_ecc_errors})`,
          timestamp,
          telemetry
        };
        telemetryStore.recordEvaluation(result);
        return result;
      }

      // 3. Stage 3: ML Feature Extraction & Classifier Prediction
      const gyroResidual = Math.abs(telemetry.gyro - telemetry.star_tracker);
      const featureVector = [
        stats.gyroMean,
        stats.gyroStd,
        stats.voltageMean,
        stats.voltageStd,
        gyroResidual,
        telemetry.wheel_current,
        telemetry.radiation_flux,
        telemetry.saa_flag,
        telemetry.ecc_errors,
        telemetry.watchdog_resets
      ];

      const prediction = mockClassifier.predict(featureVector);
      const probabilities = mockClassifier.predictProba(featureVector);
      const confidence = Math.round(Math.max(...probabilities) * 100) / 100;
      const healthScore = calculateHealthScore(telemetry);

      let result: EvaluationResult;

      if (prediction === 3) {
        result = {
          class: 'SPACE_WEATHER',
          severity: 'LOW',
          action: 'LOG_AND_CONTINUE',
          confidence,
          health_score: healthScore,
          reason: 'Radiation flux spike detected in SAA zone. Safe-mode avoided.',
          timestamp,
          telemetry,
          features: {
            gyro_mean: stats.gyroMean,
            gyro_std: stats.gyroStd,
            voltage_mean: stats.voltageMean,
            voltage_std: stats.voltageStd,
            gyro_residual: gyroResidual
          }
        };
      } else if (prediction === 1) {
        result = {
          class: 'SENSOR_FAULT',
          severity: 'MEDIUM',
          action: 'SWITCH_TO_REDUNDANT_SENSOR',
          confidence,
          health_score: healthScore,
          reason: `Gyro vs Star Tracker residual exceeded noise threshold (${gyroResidual.toFixed(2)} > ${DEFAULT_THRESHOLDS.max_gyro_residual})`,
          timestamp,
          telemetry,
          features: {
            gyro_mean: stats.gyroMean,
            gyro_std: stats.gyroStd,
            voltage_mean: stats.voltageMean,
            voltage_std: stats.voltageStd,
            gyro_residual: gyroResidual
          }
        };
      } else {
        result = {
          class: 'NOMINAL',
          severity: 'NONE',
          action: 'CONTINUE_MISSION',
          confidence,
          health_score: healthScore,
          reason: 'Telemetry within normal operating range',
          timestamp,
          telemetry,
          features: {
            gyro_mean: stats.gyroMean,
            gyro_std: stats.gyroStd,
            voltage_mean: stats.voltageMean,
            voltage_std: stats.voltageStd,
            gyro_residual: gyroResidual
          }
        };
      }

      telemetryStore.recordEvaluation(result);
      return result;
    }
  });
}
