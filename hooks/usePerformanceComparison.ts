'use client';

/**
 * Hook for managing baseline vs optimized performance comparison
 * Handles baseline capture, optimization execution, and comparative analysis
 */

import { useState, useCallback, useEffect } from 'react';
import { 
  exportResults,
  exportAsJSON,
  exportAsCSV,
  exportAsExcel,
  exportAsHTML
} from '@/lib/utils/resultsExporter';
import { 
  PlantParameters, 
  SimulationResults, 
  OptimizationResult 
} from '@/lib/simulation/types';
import { usePlantStore } from '@/lib/store/plantStore';
import { 
  PerformanceReport, 
  generatePerformanceReport 
} from '@/lib/simulation/performanceAnalysis';
import { usePSOOptimization } from './usePSOOptimization';
import { useOptimization } from './useOptimization';
import { simulationManager } from '@/lib/simulation/centralizedSimulationManager';
import { exportEnhancedResults, EnhancedExportOptions } from '@/lib/utils/enhancedResultsExporter';

export interface UsePerformanceComparisonReturn {
  // Baseline management
  baselineResults: SimulationResults | null;
  baselineParameters: PlantParameters | null;
  hasBaseline: boolean;
  captureBaseline: () => void;
  clearBaseline: () => void;

  // Optimization results
  optimizedResults: SimulationResults | null;
  optimizedParameters: PlantParameters | null;
  performanceReport: PerformanceReport | null;
  hasComparison: boolean;
  generateComparison: () => void;
  exportComparison: (format: 'json' | 'csv' | 'excel' | 'html') => void;
  exportEnhancedComparison: (options: EnhancedExportOptions) => void;

  // Optimization control
  isOptimizing: boolean;
  optimizationProgress: number;
  optimizationMethod: 'pso' | 'genetic' | 'gradient';
  setOptimizationMethod: (method: 'pso' | 'genetic' | 'gradient') => void;
  runOptimization: () => Promise<void>;

  // Actions
  resetComparison: () => void;
  applyOptimizedParameters: () => void;
}

/**
 * Hook to manage performance comparison between baseline and optimized plant states
 */
export function usePerformanceComparison(): UsePerformanceComparisonReturn {
  const store = usePlantStore();
  
  // Current simulation state
  const currentResults = usePlantStore((state) => state.simulationResults);
  const currentParameters = usePlantStore((state) => state.parameters);
  const isPlantRunning = usePlantStore((state) => state.isPlantRunning);
  
  // Baseline state
  const [baselineResults, setBaselineResults] = useState<SimulationResults | null>(null);
  const [baselineParameters, setBaselineParameters] = useState<PlantParameters | null>(null);
  
  // Optimization state
  const [optimizedResults, setOptimizedResults] = useState<SimulationResults | null>(null);
  const [optimizedParameters, setOptimizedParameters] = useState<PlantParameters | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState(0);
  const [optimizationMethod, setOptimizationMethod] = useState<'pso' | 'genetic' | 'gradient'>('pso');
  
  // Performance analysis
  const [performanceReport, setPerformanceReport] = useState<PerformanceReport | null>(null);
  
  // Optimization hooks
  const psoOptimization = usePSOOptimization();
  const generalOptimization = useOptimization();

  // Computed states
  const hasBaseline = baselineResults !== null && baselineParameters !== null;
  const hasComparison = hasBaseline && optimizedResults !== null && optimizedParameters !== null;

  // Event-driven baseline capture is handled in the useEffect below
  // This old state-based approach is removed since we now use the event system

  // Listen for simulation completion events to capture baseline
  useEffect(() => {
    const handleSimulationCompleted = (event: any) => {
      console.log('[PerformanceComparison] Simulation completed event received:', event);
      
      if (!hasBaseline && event.payload?.results) {
        console.log('[PerformanceComparison] Auto-capturing baseline from simulation event...');
        setBaselineResults({ ...event.payload.results });
        setBaselineParameters({ ...currentParameters });
      }
    };

    // Subscribe to simulation events from centralized manager
    // Access the global simulation manager instance directly
    if (typeof simulationManager !== 'undefined' && simulationManager.addEventListener) {
      simulationManager.addEventListener('simulation_completed', handleSimulationCompleted);
    }

    // Cleanup subscription
    return () => {
      if (typeof simulationManager !== 'undefined' && simulationManager.removeEventListener) {
        simulationManager.removeEventListener('simulation_completed', handleSimulationCompleted);
      }
    };
  }, [hasBaseline, currentParameters]);

  /**
   * Capture current simulation state as baseline
   */
  const captureBaseline = useCallback(() => {
    if (currentResults && currentParameters) {
      setBaselineResults({ ...currentResults });
      setBaselineParameters({ ...currentParameters });
      
      // Clear previous comparison when new baseline is captured
      setOptimizedResults(null);
      setOptimizedParameters(null);
      setPerformanceReport(null);
    }
  }, [currentResults, currentParameters]);

  /**
   * Clear baseline state
   */
  const clearBaseline = useCallback(() => {
    setBaselineResults(null);
    setBaselineParameters(null);
    setOptimizedResults(null);
    setOptimizedParameters(null);
    setPerformanceReport(null);
  }, []);

  /**
   * Run optimization based on selected method
   */
  const runOptimization = useCallback(async () => {
    if (!currentParameters) return;

    setIsOptimizing(true);
    setOptimizationProgress(0);

    try {
      switch (optimizationMethod) {
        case 'pso':
          // Run PSO optimization
          const psoConfig = {
            maxIterations: 50,
            populationSize: 30,
          };
          
          // Simulate progress updates
          const progressInterval = setInterval(() => {
            setOptimizationProgress(prev => Math.min(prev + 2, 95));
          }, 100);

          await psoOptimization.startOptimization(psoConfig);
          clearInterval(progressInterval);
          setOptimizationProgress(100);
          
          // Get results from store after optimization completes
          setTimeout(() => {
            const optimizedParams = store.optimizationState.bestParameters;
            if (optimizedParams) {
              setOptimizedParameters(optimizedParams);
              store.updateParameters(optimizedParams);
              store.runSimulation();
              
              setTimeout(() => {
                const newResults = store.simulationResults;
                if (newResults) {
                  setOptimizedResults({ ...newResults });
                }
                setIsOptimizing(false);
              }, 500);
            } else {
              setIsOptimizing(false);
            }
          }, 1000);
          break;

        case 'genetic':
          // Run Genetic Algorithm optimization
          const gaProgressInterval = setInterval(() => {
            setOptimizationProgress(prev => Math.min(prev + 1.5, 95));
          }, 100);

          await generalOptimization.startOptimization('efficiency');
          clearInterval(gaProgressInterval);
          setOptimizationProgress(100);
          
          // Get results from store after optimization completes
          setTimeout(() => {
            const optimizedParams = store.optimizationState.bestParameters;
            if (optimizedParams) {
              setOptimizedParameters(optimizedParams);
              store.updateParameters(optimizedParams);
              store.runSimulation();
              
              setTimeout(() => {
                const newResults = store.simulationResults;
                if (newResults) {
                  setOptimizedResults({ ...newResults });
                }
                setIsOptimizing(false);
              }, 500);
            } else {
              setIsOptimizing(false);
            }
          }, 1000);
          break;

        case 'gradient':
          // Run Gradient-based optimization
          const gradientProgressInterval = setInterval(() => {
            setOptimizationProgress(prev => Math.min(prev + 1, 95));
          }, 50);

          await generalOptimization.startOptimization('efficiency');
          clearInterval(gradientProgressInterval);
          setOptimizationProgress(100);
          
          // Get results from store after optimization completes
          setTimeout(() => {
            const optimizedParams = store.optimizationState.bestParameters;
            if (optimizedParams) {
              setOptimizedParameters(optimizedParams);
              store.updateParameters(optimizedParams);
              store.runSimulation();
              
              setTimeout(() => {
                const newResults = store.simulationResults;
                if (newResults) {
                  setOptimizedResults({ ...newResults });
                }
                setIsOptimizing(false);
              }, 500);
            } else {
              setIsOptimizing(false);
            }
          }, 1000);
          break;

        default:
          throw new Error(`Unsupported optimization method: ${optimizationMethod}`);
      }
    } catch (error) {
      console.error('Optimization failed:', error);
      setIsOptimizing(false);
      setOptimizationProgress(0);
    }
  }, [currentParameters, optimizationMethod, psoOptimization, generalOptimization, store]);

  /**
   * Generate performance comparison report
   */
  const generateComparison = useCallback(() => {
    if (!hasBaseline || !optimizedResults || !optimizedParameters) {
      return;
    }

    const report = generatePerformanceReport(
      baselineResults!,
      optimizedResults,
      baselineParameters!,
      optimizedParameters,
      optimizationMethod.toUpperCase(),
      0 // Would be populated by optimization algorithm
    );

    setPerformanceReport(report);
  }, [
    hasBaseline,
    optimizedResults,
    optimizedParameters,
    baselineResults,
    baselineParameters,
    optimizationMethod,
  ]);

  /**
   * Export comparison data in various formats
   */
  const exportComparison = useCallback((format: 'json' | 'csv' | 'excel' | 'html') => {
    if (!performanceReport) {
      throw new Error('No performance report available for export');
    }

    exportResults(performanceReport, { format });
  }, [performanceReport]);

  /**
   * Export enhanced comparison data with runtime tracking
   */
  const exportEnhancedComparison = useCallback((options: EnhancedExportOptions) => {
    if (!hasComparison) {
      throw new Error('No comparison data available for export');
    }

    // Create enhanced export data for comparison
    const state = simulationManager.getState();
    const comparisonData = {
      timestamp: Date.now(),
      baseline: {
        results: baselineResults!,
        parameters: baselineParameters!,
        runtime: {
          plantRuntime: baselineResults!.plantRuntime,
          plantRuntimeFormatted: baselineResults!.plantRuntimeFormatted,
        }
      },
      optimized: {
        results: optimizedResults!,
        parameters: optimizedParameters!,
        runtime: {
          plantRuntime: optimizedResults!.plantRuntime,
          plantRuntimeFormatted: optimizedResults!.plantRuntimeFormatted,
        }
      },
      current: {
        results: state.results,
        parameters: state.parameters,
        runtime: {
          plantRuntime: state.totalRuntime,
          plantRuntimeFormatted: state.plantRuntime,
          currentSessionRuntime: state.currentSessionRuntime,
          generation: state.generation,
          isPlantRunning: state.isPlantRunning,
        }
      },
      comparison: performanceReport,
      metadata: {
        exportTimestamp: Date.now(),
        optimizationMethod,
        exportOptions: options,
      }
    };

    // Export using enhanced system
    exportEnhancedResults(options);
  }, [hasComparison, baselineResults, baselineParameters, optimizedResults, optimizedParameters, performanceReport, optimizationMethod]);

  /**
   * Apply optimized parameters to current simulation
   */
  const applyOptimizedParameters = useCallback(() => {
    if (optimizedParameters) {
      store.updateParameters(optimizedParameters);
      store.runSimulation();
    }
  }, [optimizedParameters, store]);

  /**
   * Reset all comparison data
   */
  const resetComparison = useCallback(() => {
    clearBaseline();
    setOptimizationProgress(0);
  }, [clearBaseline]);

  // Auto-generate comparison when optimized results are available
  useEffect(() => {
    if (hasBaseline && optimizedResults && optimizedParameters) {
      generateComparison();
    }
  }, [hasBaseline, optimizedResults, optimizedParameters, generateComparison]);

  return {
    // Baseline management
    baselineResults,
    baselineParameters,
    hasBaseline,
    captureBaseline,
    clearBaseline,

    // Optimization results
    optimizedResults,
    optimizedParameters,
    isOptimizing,
    optimizationProgress,
    optimizationMethod,
    setOptimizationMethod,

    // Comparative analysis
    performanceReport,
    hasComparison,
    generateComparison,
    exportComparison,
    exportEnhancedComparison,

    // Actions
    runOptimization,
    resetComparison,
    applyOptimizedParameters,
  };
}

