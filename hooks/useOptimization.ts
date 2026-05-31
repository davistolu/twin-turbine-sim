'use client';

/**
 * Hook for managing the optimization process
 * Communicates with Web Worker for GA computation
 */

import { useEffect, useRef, useCallback } from 'react';
import { usePlantStore } from '@/lib/store/plantStore';
import { PlantParameters } from '@/lib/simulation/types';

export interface UseOptimizationReturn {
  isRunning: boolean;
  progress: number;
  currentGeneration: number;
  bestFitness: number;
  bestParameters: PlantParameters | null;
  startOptimization: (objective?: 'efficiency' | 'heatRate') => void;
  stopOptimization: () => void;
  resetOptimization: () => void;
}

/**
 * Hook to manage optimization with Web Worker
 */
export function useOptimization(): UseOptimizationReturn {
  const workerRef = useRef<Worker | null>(null);
  const store = usePlantStore();
  const optimizationState = store.optimizationState;

  // Initialize Web Worker
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        workerRef.current = new Worker(
          new URL('@/lib/simulation/optimization/worker.ts', import.meta.url),
          { type: 'module' }
        );

        workerRef.current.onmessage = (event) => {
          const { progress, generation, fitness, parameters } = event.data;

          if (parameters) {
            // Optimization complete
            store.setOptimizationResults(parameters, fitness);
          } else {
            // Progress update
            store.updateOptimizationProgress(progress, generation, fitness);
          }
        };

        workerRef.current.onerror = (error) => {
          console.error('[Optimization] Worker error:', error);
          store.stopOptimization();
        };
      } catch (error) {
        console.error('[Optimization] Failed to create worker:', error);
      }
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, [store]);

  const startOptimization = useCallback(
    (objective: 'efficiency' | 'heatRate' = 'efficiency') => {
      if (!workerRef.current || optimizationState.isRunning) return;

      store.startOptimization();

      const currentParams = store.parameters;
      workerRef.current.postMessage({
        action: 'start',
        parameters: currentParams,
        objective,
        populationSize: 40,
        generations: 75,
        mutationRate: 0.1,
        crossoverRate: 0.8,
      });
    },
    [store, optimizationState.isRunning]
  );

  const stopOptimization = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ action: 'stop' });
    }
    store.stopOptimization();
  }, [store]);

  const resetOptimization = useCallback(() => {
    store.resetOptimization();
  }, [store]);

  return {
    isRunning: optimizationState.isRunning,
    progress: optimizationState.progress,
    currentGeneration: optimizationState.currentGeneration,
    bestFitness: optimizationState.bestFitness,
    bestParameters: optimizationState.bestParameters,
    startOptimization,
    stopOptimization,
    resetOptimization,
  };
}

/**
 * Simple version without Web Worker (fallback)
 * For development/testing purposes
 */
export function useOptimizationFallback(): UseOptimizationReturn {
  const store = usePlantStore();
  const optimizationState = store.optimizationState;

  const startOptimization = useCallback(
    (objective: 'efficiency' | 'heatRate' = 'efficiency') => {
      store.startOptimization();

      // Simulate optimization progress
      let gen = 0;
      const interval = setInterval(() => {
        gen++;
        const progress = (gen / 50) * 100;
        const fitness = Math.random() * 100;

        if (gen >= 50) {
          clearInterval(interval);
          const optimized = {
            ...store.parameters,
            fuelFlowRate: 33,
            airToFuelRatio: 1.22,
            steamPressure: 160,
            steamTemperature: 520,
          };
          store.setOptimizationResults(optimized, 42.5);
        } else {
          store.updateOptimizationProgress(progress, gen, fitness);
        }
      }, 200);
    },
    [store]
  );

  const stopOptimization = useCallback(() => {
    store.stopOptimization();
  }, [store]);

  const resetOptimization = useCallback(() => {
    store.resetOptimization();
  }, [store]);

  return {
    isRunning: optimizationState.isRunning,
    progress: optimizationState.progress,
    currentGeneration: optimizationState.currentGeneration,
    bestFitness: optimizationState.bestFitness,
    bestParameters: optimizationState.bestParameters,
    startOptimization,
    stopOptimization,
    resetOptimization,
  };
}
