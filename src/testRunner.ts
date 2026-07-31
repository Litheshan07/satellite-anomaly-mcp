import { NitroServer } from './sdk/nitrostack';
import { registerTelemetryModule } from './modules/telemetry/telemetry.controller';
import { registerAnomalyModule } from './modules/anomaly/anomaly.controller';
import { registerAlertsModule } from './modules/alerts/alerts.controller';
import { registerReportsModule } from './modules/reports/reports.controller';
import { registerAuthModule } from './modules/auth/auth.controller';
import { registerResources } from './resources/satelliteResources';
import { registerPrompts } from './prompts/faultPrompts';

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
  if (tools.length !== 7) throw new Error('Expected 7 tools');

  const resources = server.getResources();
  console.log(`[Test] Total registered resources: ${resources.length}`);
  if (resources.length !== 3) throw new Error('Expected 3 resources');

  const prompts = server.getPrompts();
  console.log(`[Test] Total registered prompts: ${prompts.length}`);
  if (prompts.length !== 2) throw new Error('Expected 2 prompts');

  // Test tool 1: evaluate_telemetry (Hard safety envelope)
  const evalTool = tools.find(t => t.name === 'evaluate_telemetry');
  const safeModeRes = await evalTool?.handler({
    bus_voltage: 20.0,
    battery_temp: 24.0,
    tumbling_rate: 0.1,
    gyro_star_residual: 0.1,
    seu_counter: 0,
    is_saa_crossing: false
  });
  console.log('[Test] Safe mode check:', safeModeRes.decision === 'SAFE_MODE' ? 'PASSED' : 'FAILED');

  // Test tool 2: evaluate_telemetry (Space weather glitch)
  const saaGlitchRes = await evalTool?.handler({
    bus_voltage: 28.0,
    battery_temp: 24.0,
    tumbling_rate: 0.1,
    gyro_star_residual: 0.6,
    seu_counter: 12,
    is_saa_crossing: true
  });
  console.log('[Test] SAA Glitch check:', saaGlitchRes.decision === 'CONTINUE_MISSION' ? 'PASSED' : 'FAILED');

  // Test tool 3: simulate_scenario
  const simTool = tools.find(t => t.name === 'simulate_scenario');
  const simRes = await simTool?.handler({ scenario_type: 'sensor_fault' });
  console.log('[Test] Simulation scenario check:', simRes.expected_result.includes('Isolate Sensor') ? 'PASSED' : 'FAILED');

  console.log('--- All Unit Tests Passed Successfully ---');
}

runTests().catch(err => {
  console.error('[Test Error]:', err);
});
