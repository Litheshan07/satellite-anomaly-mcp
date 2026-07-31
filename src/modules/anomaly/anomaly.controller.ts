import { NitroServer } from '../../sdk/nitrostack.js';

export function registerAnomalyModule(server: NitroServer) {
  server.registerTool({
    name: 'simulate_scenario',
    description: 'Simulates satellite fault scenarios (NORMAL_OPERATION, SENSOR_FAULT, SPACE_WEATHER, BATTERY_FAILURE, THERMAL_FAILURE, SATELLITE_TUMBLING, REACTION_WHEEL_FAILURE, MEMORY_CORRUPTION).',
    parameters: {
      type: 'object',
      properties: {
        scenario_type: {
          type: 'string',
          enum: [
            'NORMAL_OPERATION',
            'SENSOR_FAULT',
            'SPACE_WEATHER',
            'BATTERY_FAILURE',
            'THERMAL_FAILURE',
            'SATELLITE_TUMBLING',
            'REACTION_WHEEL_FAILURE',
            'MEMORY_CORRUPTION'
          ]
        }
      },
      required: ['scenario_type']
    },
    handler: async (args: { scenario_type: string }) => {
      switch (args.scenario_type) {
        case 'NORMAL_OPERATION':
          return {
            scenario: 'NORMAL_OPERATION',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.2,
              battery_voltage: 28,
              temperature: 30,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'NOMINAL -> CONTINUE_MISSION'
          };
        case 'SENSOR_FAULT':
          return {
            scenario: 'SENSOR_FAULT',
            telemetry: {
              gyro: 2.5,
              star_tracker: 0.2,
              battery_voltage: 28,
              temperature: 30,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'SENSOR_FAULT -> SWITCH_TO_REDUNDANT_SENSOR'
          };
        case 'SPACE_WEATHER':
          return {
            scenario: 'SPACE_WEATHER',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.18,
              battery_voltage: 28,
              temperature: 35,
              wheel_current: 1.2,
              radiation_flux: 100,
              saa_flag: 1,
              ecc_errors: 5,
              watchdog_resets: 0
            },
            expected_result: 'SPACE_WEATHER -> LOG_AND_CONTINUE'
          };
        case 'BATTERY_FAILURE':
          return {
            scenario: 'BATTERY_FAILURE',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.2,
              battery_voltage: 14,
              temperature: 30,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'BATTERY_FAILURE -> SAFE_MODE'
          };
        case 'THERMAL_FAILURE':
          return {
            scenario: 'THERMAL_FAILURE',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.2,
              battery_voltage: 28,
              temperature: 95,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'THERMAL_FAILURE -> SAFE_MODE'
          };
        case 'SATELLITE_TUMBLING':
          return {
            scenario: 'SATELLITE_TUMBLING',
            telemetry: {
              gyro: 8.5,
              star_tracker: 8.4,
              battery_voltage: 28,
              temperature: 30,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'SATELLITE_TUMBLING -> SAFE_MODE'
          };
        case 'REACTION_WHEEL_FAILURE':
          return {
            scenario: 'REACTION_WHEEL_FAILURE',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.2,
              battery_voltage: 28,
              temperature: 30,
              wheel_current: 6.5,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 0,
              watchdog_resets: 0
            },
            expected_result: 'REACTION_WHEEL_FAILURE -> SAFE_MODE'
          };
        case 'MEMORY_CORRUPTION':
          return {
            scenario: 'MEMORY_CORRUPTION',
            telemetry: {
              gyro: 0.2,
              star_tracker: 0.2,
              battery_voltage: 28,
              temperature: 30,
              wheel_current: 1.2,
              radiation_flux: 5,
              saa_flag: 0,
              ecc_errors: 25,
              watchdog_resets: 4
            },
            expected_result: 'MEMORY_CORRUPTION -> REBOOT_COMPUTER'
          };
        default:
          throw new Error('Unknown scenario type');
      }
    }
  });
}
