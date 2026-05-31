/**
 * Preset scenarios for quick testing and demonstration
 * Each scenario represents a different operating condition
 */

import { PlantParameters } from './types';
import { DEFAULT_PARAMETERS } from '@/lib/constants';

export interface Scenario {
  name: string;
  description: string;
  parameters: Partial<PlantParameters>;
  expectedEfficiency: number; // %
  expectedHeatRate: number; // BTU/kWh
  difficulty: 'easy' | 'medium' | 'hard';
}

/**
 * Normal operation - well-balanced, efficient operation
 * This is what a well-tuned plant at steady state looks like
 */
export const SCENARIO_NORMAL: Scenario = {
  name: 'Normal Operation',
  description: 'Well-tuned plant at steady state with balanced efficiency',
  parameters: {
    fuelFlowRate: 35,
    excessAirFactor: 1.2,
    feedwaterFlow: 80,
    steamPressure: 150,
    steamTemperature: 500,
    turbineSpeed: 85,
    pumpSpeed: 80,
    mainSteamValveOpening: 95,
    bypassValveOpening: 5,
    coolingWaterFlow: 250,
    coolingWaterTemp: 25,
  },
  expectedEfficiency: 38.5,
  expectedHeatRate: 8850,
  difficulty: 'easy',
};

/**
 * Low efficiency - unoptimized parameters leading to poor performance
 * High fuel consumption, poor combustion conditions
 */
export const SCENARIO_LOW_EFFICIENCY: Scenario = {
  name: 'Low Efficiency',
  description: 'Unoptimized parameters: poor combustion, high losses',
  parameters: {
    fuelFlowRate: 50, // Too high
    excessAirFactor: 0.95, // Suboptimal combustion
    feedwaterFlow: 60, // Too low, starvation
    steamPressure: 100, // Low pressure reduces power
    steamTemperature: 350, // Low temperature reduces efficiency
    turbineSpeed: 50, // Operating far from optimal
    pumpSpeed: 45,
    mainSteamValveOpening: 60, // Restricted flow
    bypassValveOpening: 30, // High bypass losses
    coolingWaterFlow: 150, // Inadequate cooling
    coolingWaterTemp: 32, // Warm inlet water
  },
  expectedEfficiency: 28.5,
  expectedHeatRate: 11800,
  difficulty: 'hard',
};

/**
 * High load - plant running at maximum output
 * High fuel, high speeds, but efficiency drops at extremes
 */
export const SCENARIO_HIGH_LOAD: Scenario = {
  name: 'High Load Operation',
  description: 'Plant running at maximum output, reduced efficiency',
  parameters: {
    fuelFlowRate: 85, // Maximum fuel
    excessAirFactor: 1.15,
    feedwaterFlow: 180, // High flow
    steamPressure: 280, // Maximum pressure
    steamTemperature: 580, // Maximum temperature
    turbineSpeed: 95, // Near max
    pumpSpeed: 95,
    mainSteamValveOpening: 100, // Wide open
    bypassValveOpening: 0, // No bypass
    coolingWaterFlow: 450, // High cooling demand
    coolingWaterTemp: 28,
  },
  expectedEfficiency: 35.5,
  expectedHeatRate: 9600,
  difficulty: 'medium',
};

/**
 * Fault state - plant with component degradation
 * Simulates bearing wear, tube fouling, valve leakage
 */
export const SCENARIO_FAULT_STATE: Scenario = {
  name: 'Fault State',
  description: 'Plant degradation: fouling, leaks, bearing wear',
  parameters: {
    fuelFlowRate: 40,
    excessAirFactor: 1.0, // Poor combustion due to fouling
    feedwaterFlow: 70, // Reduced flow due to partial blockage
    steamPressure: 140, // Lower due to scale buildup
    steamTemperature: 470, // Lower due to heat transfer fouling
    turbineSpeed: 75, // Bearing friction reducing speed
    pumpSpeed: 70,
    mainSteamValveOpening: 85, // Valve leakage
    bypassValveOpening: 15, // Increased bypass
    coolingWaterFlow: 220, // Tube fouling
    coolingWaterTemp: 30, // Hot outlet = poor heat transfer
  },
  expectedEfficiency: 32.0,
  expectedHeatRate: 10650,
  difficulty: 'hard',
};

/**
 * Optimized state - parameters tuned for maximum efficiency
 * Result of running the genetic algorithm optimizer
 */
export const SCENARIO_OPTIMIZED: Scenario = {
  name: 'Optimized State',
  description: 'GA-optimized parameters for maximum efficiency',
  parameters: {
    fuelFlowRate: 33, // Slightly lower than normal
    excessAirFactor: 1.22, // Optimal combustion
    feedwaterFlow: 82, // Balanced flow
    steamPressure: 160, // Slightly higher for more power extraction
    steamTemperature: 520, // Optimized superheat
    turbineSpeed: 88, // Optimal operating point
    pumpSpeed: 82,
    mainSteamValveOpening: 98, // Nearly full
    bypassValveOpening: 2, // Minimal bypass
    coolingWaterFlow: 260, // Adequate cooling
    coolingWaterTemp: 24, // Cool inlet water
  },
  expectedEfficiency: 41.2,
  expectedHeatRate: 8280,
  difficulty: 'easy',
};

/**
 * All available scenarios
 */
export const ALL_SCENARIOS: Scenario[] = [
  SCENARIO_NORMAL,
  SCENARIO_LOW_EFFICIENCY,
  SCENARIO_HIGH_LOAD,
  SCENARIO_FAULT_STATE,
  SCENARIO_OPTIMIZED,
];

/**
 * Get scenario by name
 */
export function getScenarioByName(name: string): Scenario | undefined {
  return ALL_SCENARIOS.find((s) => s.name === name);
}

/**
 * Get all scenario names
 */
export function getScenarioNames(): string[] {
  return ALL_SCENARIOS.map((s) => s.name);
}

/**
 * Create custom scenario
 */
export function createCustomScenario(
  name: string,
  description: string,
  parameters: Partial<PlantParameters>,
  expectedEfficiency: number,
  expectedHeatRate: number
): Scenario {
  return {
    name,
    description,
    parameters,
    expectedEfficiency,
    expectedHeatRate,
    difficulty: 'medium',
  };
}

/**
 * Get random scenario
 */
export function getRandomScenario(): Scenario {
  return ALL_SCENARIOS[Math.floor(Math.random() * ALL_SCENARIOS.length)];
}

/**
 * Compare two scenarios side by side
 */
export function compareScenarios(scenario1: Scenario, scenario2: Scenario) {
  return {
    scenario1,
    scenario2,
    efficiencyDifference: scenario2.expectedEfficiency - scenario1.expectedEfficiency,
    heatRateDifference: scenario2.expectedHeatRate - scenario1.expectedHeatRate,
    improvementPercent:
      ((scenario1.expectedEfficiency - scenario2.expectedEfficiency) /
        scenario1.expectedEfficiency) *
      100,
  };
}
