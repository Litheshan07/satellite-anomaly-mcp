import { TelemetryFrame, EvaluationResult } from '../config/thresholds.js';

class TelemetryStore {
  private history: EvaluationResult[] = [];
  private currentTelemetry: TelemetryFrame = {
    bus_voltage: 28.0,
    battery_temp: 22.5,
    tumbling_rate: 0.02,
    gyro_star_residual: 0.05,
    seu_counter: 0,
    is_saa_crossing: false,
    timestamp: new Date().toISOString(),
    satellite_id: 'SAT-ALPHA-1'
  };

  public getCurrentTelemetry(): TelemetryFrame {
    return { ...this.currentTelemetry };
  }

  public recordEvaluation(result: EvaluationResult): void {
    this.history.unshift(result);
    if (this.history.length > 100) {
      this.history.pop();
    }
    this.currentTelemetry = { ...result.telemetry };
  }

  public getHistory(limit: number = 10): EvaluationResult[] {
    return this.history.slice(0, limit);
  }

  public getAnomalyEvents(): EvaluationResult[] {
    return this.history.filter(item => item.decision !== 'NOMINAL');
  }
}

export const telemetryStore = new TelemetryStore();
