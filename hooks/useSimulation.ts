'use client';

/**
 * Hook for managing simulation lifecycle
 * Handles parameter changes, simulation runs, and state updates
 */

import { useCallback } from 'react';
import { usePlantStore, selectParameters, selectSimulationResults } from '@/lib/store/plantStore';
import { PlantParameters, SimulationResults } from '@/lib/simulation/types';

export interface UseSimulationReturn {
  parameters: PlantParameters;
  results: SimulationResults | null;
  updateParameter: (key: keyof PlantParameters, value: number) => void;
  updateParameters: (params: Partial<PlantParameters>) => void;
  runSimulation: () => void;
  resetParameters: () => void;
  captureBaseline: () => void;
  clearHistory: () => void;
}

/**
 * Hook to manage simulation parameters and execution
 */
export function useSimulation(): UseSimulationReturn {
  const parameters = usePlantStore(selectParameters);
  const results = usePlantStore(selectSimulationResults);

  const updateParameter = usePlantStore((state) => state.updateParameter);
  const updateParameters = usePlantStore((state) => state.updateParameters);
  const runSimulation = usePlantStore((state) => state.runSimulation);
  const resetParameters = usePlantStore((state) => state.resetParameters);
  const captureBaseline = usePlantStore((state) => state.captureBaseline);
  const clearHistory = usePlantStore((state) => state.clearHistory);

  return {
    parameters,
    results,
    updateParameter,
    updateParameters,
    runSimulation,
    resetParameters,
    captureBaseline,
    clearHistory,
  };
}

/**
 * Hook to access only parameters (prevents re-render on results change)
 */
export function useSimulationParameters(): {
  parameters: PlantParameters;
  update: (key: keyof PlantParameters, value: number) => void;
  updateMultiple: (params: Partial<PlantParameters>) => void;
  reset: () => void;
} {
  const parameters = usePlantStore(selectParameters);
  const update = usePlantStore((state) => state.updateParameter);
  const updateMultiple = usePlantStore((state) => state.updateParameters);
  const reset = usePlantStore((state) => state.resetParameters);

  return {
    parameters,
    update,
    updateMultiple,
    reset,
  };
}

/**
 * Hook to access only results (prevents re-render on parameter changes)
 */
export function useSimulationResults(): SimulationResults | null {
  return usePlantStore(selectSimulationResults);
}

/**
 * Hook with callbacks that don't trigger re-renders excessively
 */
export function useSimulationCallbacks() {
  const store = usePlantStore();

  const updateParameter = useCallback(
    (key: keyof PlantParameters, value: number) => {
      store.updateParameter(key, value);
    },
    [store]
  );

  const updateParameters = useCallback(
    (params: Partial<PlantParameters>) => {
      store.updateParameters(params);
    },
    [store]
  );

  const reset = useCallback(() => {
    store.resetParameters();
  }, [store]);

  const captureBaseline = useCallback(() => {
    store.captureBaseline();
  }, [store]);

  return {
    updateParameter,
    updateParameters,
    reset,
    captureBaseline,
  };
}

/**
 * Hook for batch parameter updates
 */
export function useBatchParameterUpdate() {
  const store = usePlantStore();

  const batchUpdate = useCallback(
    (updates: Partial<PlantParameters>) => {
      store.updateParameters(updates);
    },
    [store]
  );

  return batchUpdate;
}
