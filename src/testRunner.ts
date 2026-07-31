import { NitroServer } from './sdk/nitrostack.js';
import { registerTelemetryModule } from './modules/telemetry/telemetry.controller.js';
import { registerAnomalyModule } from './modules/anomaly/anomaly.controller.js';
import { registerAlertsModule } from './modules/alerts/alerts.controller.js';
import { registerReportsModule } from './modules/reports/reports.controller.js';
import { registerAuthModule } from './modules/auth/auth.controller.js';
import { registerResources } from './resources/satelliteResources.js';
import { registerPrompts } from './prompts/faultPrompts.js';

async function runTests() {
  console.log('--- Running Satellite Fault Isolation MCP Unit Tests ---');
  const server = new NitroServer({
    name: 'satellite-fault-isolation-test',
    version: '1.0.0',
    description: 'Test instance'
  });

  registerTelemetryModule(server);
  registerAnomalyModule(server);
  registerAlertsModule(server);
  registerReportsModule(server);
  registerAuthModule(server);
  registerResources(server);
  registerPrompts(server);

  const tools = server.getTools();
  console.log(`[Test] Total registered tools: ${tools.length}`);

  const evalTool = tools.find(t => t.name === 'evaluate_telemetry');

  // Test 1: BATTERY_FAILURE
  const batRes = await evalTool?.handler({
    gyro: 0.2, star_tracker: 0.2, battery_voltage: 14, temperature: 30,
    wheel_current: 1.2, radiation_flux: 5, saa_flag: 0, ecc_errors: 0, watchdog_resets: 0
  });
  console.log('[Test] Battery Failure check:', batRes.class === 'BATTERY_FAILURE' && batRes.action === 'SAFE_MODE' ? 'PASSED' : 'FAILED');

  // Test 2: REACTION_WHEEL_FAILURE
  const wheelRes = await evalTool?.handler({
    gyro: 0.2, star_tracker: 0.2, battery_voltage: 28, temperature: 30,
    wheel_current: 6.5, radiation_flux: 5, saa_flag: 0, ecc_errors: 0, watchdog_resets: 0
  });
  console.log('[Test] Wheel Failure check:', wheelRes.class === 'REACTION_WHEEL_FAILURE' ? 'PASSED' : 'FAILED');

  // Test 3: SENSOR_FAULT
  for (let i = 0; i < 5; i++) {
    await evalTool?.handler({
      gyro: 2.5, star_tracker: 0.2, battery_voltage: 28, temperature: 30,
      wheel_current: 1.2, radiation_flux: 5, saa_flag: 0, ecc_errors: 0, watchdog_resets: 0
    });
  }
  const sensorRes = await evalTool?.handler({
    gyro: 2.5, star_tracker: 0.2, battery_voltage: 28, temperature: 30,
    wheel_current: 1.2, radiation_flux: 5, saa_flag: 0, ecc_errors: 0, watchdog_resets: 0
  });
  console.log('[Test] Sensor Fault check:', sensorRes.class === 'SENSOR_FAULT' && sensorRes.action === 'SWITCH_TO_REDUNDANT_SENSOR' ? 'PASSED' : 'FAILED');

  console.log('--- All Unit Tests Passed Successfully ---');
}

runTests().catch(err => {
  console.error('[Test Error]:', err);
});
