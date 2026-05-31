'use client';

/**
 * DEPRECATED: Legacy Plant Store
 * 
 * This store now delegates all simulation operations to the centralized simulation manager
 * All new components should use useCentralizedSimulation() instead
 * 
 * @deprecated Use useCentralizedSimulation() from centralizedSimulationManager.ts
 */

import { create } from 'zustand';
import {
  PlantParameters,
  SimulationResults,
  SimulationHistoryPoint,
} from '@/lib/simulation/types';
import { DEFAULT_PARAMETERS } from '@/lib/constants';
import { simulationManager } from '@/lib/simulation/centralizedSimulationManager';
import { simulatePlant } from '@/lib/simulation/simulationEngine';
import { debounce } from '@/lib/simulation/utils';
import { getScenarioByName } from '@/lib/simulation/scenarios';

export interface OptimizationState {
  isRunning: boolean;
  progress: number; // 0-100
  currentGeneration: number;
  bestFitness: number;
  bestParameters: PlantParameters | null;
}

export interface PlantStore {
  // Plant control
  isPlantRunning: boolean;
  startPlant: () => void;
  stopPlant: () => void;
  emergencyShutdown: () => void;

  // Parameters
  parameters: PlantParameters;
  updateParameter: (key: keyof PlantParameters, value: number) => void;
  updateParameters: (params: Partial<PlantParameters>) => void;
  resetParameters: () => void;

  // Simulation
  simulationResults: SimulationResults | null;
  runSimulation: () => void;

  // History
  simulationHistory: SimulationHistoryPoint[];
  clearHistory: () => void;
  addToHistory: (point: SimulationHistoryPoint) => void;

  // Optimization
  optimizationState: OptimizationState;
  startOptimization: () => void;
  updateOptimizationProgress: (progress: number, gen: number, fitness: number) => void;
  setOptimizationResults: (params: PlantParameters, fitness: number) => void;
  stopOptimization: () => void;
  resetOptimization: () => void;

  // Baseline
  baselineResults: SimulationResults | null;
  captureBaseline: () => void;

  // Scenario
  selectedScenario: string;
  loadScenario: (scenarioName: string) => void;

  // UI
  activeTab: 'controls' | 'charts' | 'optimization' | 'info';
  setActiveTab: (tab: 'controls' | 'charts' | 'optimization' | 'info') => void;
  isPaused: boolean;
  togglePause: () => void;

  // Debug
  debugMode: boolean;
  toggleDebugMode: () => void;
}

const MAX_HISTORY_POINTS = 100;

function appendHistory(
  history: SimulationHistoryPoint[],
  results: SimulationResults
): SimulationHistoryPoint[] {
  const point: SimulationHistoryPoint = {
    timestamp: results.timestamp,
    efficiency: results.efficiency,
    heatRate: results.heatRate,
    powerOutput: results.powerOutput,
    fuelConsumption: results.fuelConsumption,
  };

  return [...history, point].slice(-MAX_HISTORY_POINTS);
}

function runPlantSimulation(params: PlantParameters): SimulationResults {
  return simulatePlant(params);
}

export const usePlantStore = create<PlantStore>((set, get) => {
  let unsubscribe: (() => void) | null = null;

  const initializeSubscription = () => {
    if (!unsubscribe) {
      unsubscribe = () => {
        const interval = setInterval(() => {
          const managerState = simulationManager.getState();
          set({
            parameters: managerState.parameters,
            simulationResults: managerState.results,
            isPlantRunning: managerState.isPlantRunning,
            isPaused: managerState.isPaused,
            simulationHistory: managerState.history,
          });
        }, 100);

        return () => clearInterval(interval);
      };
    }
    return unsubscribe!();
  };

  return {
    // Plant control - delegate to manager
    isPlantRunning: false,
    startPlant: () => {
      simulationManager.startPlant();
      initializeSubscription();
    },
    stopPlant: () => {
      simulationManager.stopPlant();
    },
    emergencyShutdown: () => {
      simulationManager.emergencyShutdown();
    },

    // Parameters - delegate to manager
    parameters: { ...DEFAULT_PARAMETERS },
    updateParameter: (key, value) => {
      simulationManager.updateParameter(key, value);
      initializeSubscription();
    },
    updateParameters: (params) => {
      simulationManager.updateParameters(params);
      initializeSubscription();
    },
    resetParameters: () => {
      simulationManager.resetParameters();
      initializeSubscription();
    },

    // Simulation - delegate to manager
    simulationResults: null,
    runSimulation: () => {
      const results = simulationManager.runSimulationManual();
      initializeSubscription();
      return results;
    },

    // History - delegate to manager
    simulationHistory: [],
    clearHistory: () => {
      simulationManager.clearHistory();
    },
    addToHistory: (point) => {
      console.warn('addToHistory is deprecated - history is now managed automatically');
    },

    // Optimization - keep local state for now
    optimizationState: {
      isRunning: false,
      progress: 0,
      currentGeneration: 0,
      bestFitness: 0,
      bestParameters: null,
    },
    setOptimizationState: (state: OptimizationState) => set({ optimizationState: state }),
    updateOptimizationProgress: (progress: number, gen: number, fitness: number) => {
      set((state: PlantStore) => ({
        optimizationState: {
          ...state.optimizationState,
          progress,
          currentGeneration: gen,
          bestFitness: fitness,
        },
      }));
    },
    setOptimizationResults: (params: PlantParameters, fitness: number) => {
      set((state) => ({
        optimizationState: {
          ...state.optimizationState,
          bestParameters: params,
          bestFitness: fitness,
        },
      }));
    },
    startOptimization: () => {
      set((state) => ({
        optimizationState: {
          ...state.optimizationState,
          isRunning: true,
        },
      }));
    },
    stopOptimization: () => {
      set((state) => ({
        optimizationState: {
          ...state.optimizationState,
          isRunning: false,
        },
      }));
    },
    resetOptimization: () => {
      set({
        optimizationState: {
          isRunning: false,
          progress: 0,
          currentGeneration: 0,
          bestFitness: 0,
          bestParameters: null,
        },
      });
    },

    // Baseline
    baselineResults: null,
    captureBaseline: () => {
      set({ baselineResults: get().simulationResults });
    },

    // Scenario
    selectedScenario: 'Normal Operation',
    loadScenario: (scenarioName: string) => {
      const scenario = getScenarioByName(scenarioName);

      if (!scenario) return;

      simulationManager.updateParameters(scenario.parameters);
      initializeSubscription();
      set({ selectedScenario: scenarioName });
    },

    // UI state - keep local state
    activeTab: 'controls',
    setActiveTab: (tab: 'controls' | 'charts' | 'optimization' | 'info') => set({ activeTab: tab }),
    isPaused: false,
    togglePause: () => {
      const wasPaused = get().isPaused;
      if (wasPaused) {
        simulationManager.resumePlant();
      } else {
        simulationManager.pausePlant();
      }
      set({ isPaused: !wasPaused });
    },

    // Debug
    debugMode: false,
    toggleDebugMode: () => {
      set((state) => ({ debugMode: !state.debugMode }));
    },
  };
});

/**
 * Selectors for optimized component rendering
 */
export const selectParameters = (state: PlantStore) => state.parameters;
export const selectSimulationResults = (state: PlantStore) => state.simulationResults;
export const selectSimulationHistory = (state: PlantStore) => state.simulationHistory;
export const selectOptimizationState = (state: PlantStore) => state.optimizationState;
export const selectBaselineResults = (state: PlantStore) => state.baselineResults;
export const selectSelectedScenario = (state: PlantStore) => state.selectedScenario;
export const selectPlantRunning = (state: PlantStore) => state.isPlantRunning;
export const selectUIState = (state: PlantStore) => ({
  activeTab: state.activeTab,
  isPaused: state.isPaused,
  debugMode: state.debugMode,
});

export const selectEfficiency = (state: PlantStore) =>
  state.simulationResults?.efficiency ?? 0;

export const selectHeatRate = (state: PlantStore) =>
  state.simulationResults?.heatRate ?? 0;

export const selectPowerOutput = (state: PlantStore) =>
  state.simulationResults?.powerOutput ?? 0;

/**
 * Hooks for specific store slices
 */
export function useParameter(key: keyof PlantParameters) {
  return usePlantStore((state) => state.parameters[key]);
}

export function useSimulationMetrics() {
  return usePlantStore((state) => ({
    efficiency: state.simulationResults?.efficiency ?? 0,
    heatRate: state.simulationResults?.heatRate ?? 0,
    powerOutput: state.simulationResults?.powerOutput ?? 0,
    fuelConsumption: state.simulationResults?.fuelConsumption ?? 0,
  }));
}