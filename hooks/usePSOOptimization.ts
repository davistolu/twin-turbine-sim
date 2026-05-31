'use client';

/**
 * Enhanced PSO Optimization Hook
 * Integrates Particle Swarm Optimization with the digital twin simulation
 * Provides real-time optimization with progress tracking and visualization
 */

import { useCallback, useRef, useState } from 'react';
import { PlantParameters, SimulationResults } from '@/lib/simulation/types';
import { simulatePlant } from '@/lib/simulation/simulationEngine';
import { 
  optimizePSO, 
  DEFAULT_PSO_CONFIG,
  objectiveMaxEfficiency,
  objectiveMinHeatRate,
  objectiveMinSpecificFuelConsumption,
  objectiveMaxPowerOutput,
  objectiveMinCO2Emissions,
  objectiveMaxProfit,
  objectiveMinOperatingCost,
  objectiveMaxAvailability,
  objectiveMinMaintenanceCost,
  objectiveEfficiencyEmissionsBalance,
  objectiveProfitEnvironmentalBalance,
  objectiveOptimalLoadFollowing,
  SwarmConfig,
  Particle
} from '@/lib/simulation/optimization/pso';
import { usePlantStore } from '@/lib/store/plantStore';

export interface OptimizationProgress {
  iteration: number;
  bestFitness: number;
  currentEfficiency: number;
  currentHeatRate: number;
  currentPowerOutput: number;
  improvement: number;
  convergenceRate: number;
  estimatedTimeRemaining: number;
}

export interface OptimizationMetrics {
  totalIterations: number;
  convergenceHistory: number[];
  bestParameters: PlantParameters | null;
  optimizationTime: number;
  efficiencyImprovement: number;
  heatRateReduction: number;
}

export interface UsePSOOptimizationReturn {
  // Optimization control
  isOptimizing: boolean;
  startOptimization: (config?: Partial<SwarmConfig>) => Promise<void>;
  stopOptimization: () => void;
  resetOptimization: () => void;
  
  // Progress tracking
  progress: OptimizationProgress | null;
  metrics: OptimizationMetrics | null;
  
  // Real-time swarm data
  swarmParticles: Particle[];
  globalBest: PlantParameters | null;
  
  // Objective functions
  currentObjective: string | null;
  objectiveFunctions: {
    maximizeEfficiency: () => void;
    minimizeHeatRate: () => void;
    minimizeFuelConsumption: () => void;
    maximizePowerOutput: () => void;
    minimizeCO2Emissions: () => void;
    maximizeProfit: () => void;
    minimizeOperatingCost: () => void;
    maximizeAvailability: () => void;
    minimizeMaintenanceCost: () => void;
    efficiencyEmissionsBalance: () => void;
    profitEnvironmentalBalance: () => void;
    optimalLoadFollowing: () => void;
    customObjective: (objective: (results: SimulationResults) => number) => void;
  };
}

/**
 * Enhanced PSO optimization hook with real-time tracking
 */
export function usePSOOptimization(): UsePSOOptimizationReturn {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [progress, setProgress] = useState<OptimizationProgress | null>(null);
  const [metrics, setMetrics] = useState<OptimizationMetrics | null>(null);
  const [swarmParticles, setSwarmParticles] = useState<Particle[]>([]);
  const [globalBest, setGlobalBest] = useState<PlantParameters | null>(null);
  const [currentObjectiveName, setCurrentObjectiveName] = useState<string | null>(null);
  
  const optimizationStartTime = useRef<number>(0);
  const convergenceHistory = useRef<number[]>([]);
  const previousBestFitness = useRef<number>(-Infinity);
  const currentObjective = useRef<(results: SimulationResults) => number>(objectiveMaxEfficiency);
  const abortController = useRef<AbortController | null>(null);
  
  const { updateParameters, simulationResults } = usePlantStore();

  /**
   * Calculate optimization progress metrics
   */
  const calculateProgress = useCallback((
    iteration: number,
    bestFitness: number,
    bestPosition: PlantParameters,
    maxIterations: number
  ): OptimizationProgress => {
    const bestResults = simulatePlant(bestPosition);
    const currentResults = simulationResults;
    
    // Calculate improvement
    const improvement = previousBestFitness.current > -Infinity 
      ? ((bestFitness - previousBestFitness.current) / Math.abs(previousBestFitness.current)) * 100
      : 0;
    
    // Calculate convergence rate (how quickly the swarm is converging)
    const convergenceRate = convergenceHistory.current.length > 1
      ? Math.abs(convergenceHistory.current[convergenceHistory.current.length - 1] - 
                 convergenceHistory.current[convergenceHistory.current.length - 2])
      : 0;
    
    // Estimate time remaining
    const elapsedTime = Date.now() - optimizationStartTime.current;
    const avgTimePerIteration = elapsedTime / (iteration + 1);
    const estimatedTimeRemaining = avgTimePerIteration * (maxIterations - iteration);
    
    return {
      iteration,
      bestFitness,
      currentEfficiency: bestResults.efficiency,
      currentHeatRate: bestResults.heatRate,
      currentPowerOutput: bestResults.powerOutput,
      improvement,
      convergenceRate,
      estimatedTimeRemaining,
    };
  }, [simulationResults]);

  /**
   * Start PSO optimization with enhanced tracking
   */
  const startOptimization = useCallback(async (config: Partial<SwarmConfig> = {}) => {
    if (isOptimizing) return;
    
    setIsOptimizing(true);
    optimizationStartTime.current = Date.now();
    convergenceHistory.current = [];
    previousBestFitness.current = -Infinity;
    
    // Create abort controller for cancellation
    abortController.current = new AbortController();
    
    const { startOptimization: storeStartOptimization, updateOptimizationProgress, setOptimizationResults } = usePlantStore.getState();
    storeStartOptimization();
    
    try {
      const finalConfig = { ...DEFAULT_PSO_CONFIG, ...config };
      
      // Run optimization with progress callback
      const result = optimizePSO(
        finalConfig,
        currentObjective.current,
        (iteration, bestFitness, bestPosition) => {
          if (abortController.current?.signal.aborted) {
            return;
          }
          
          // Update convergence history
          convergenceHistory.current.push(bestFitness);
          
          // Calculate progress
          const progressData = calculateProgress(
            iteration,
            bestFitness,
            bestPosition,
            finalConfig.maxIterations
          );
          
          setProgress(progressData);
          setGlobalBest(bestPosition);
          
          // Update store progress
          const progressPercent = (iteration / finalConfig.maxIterations) * 100;
          updateOptimizationProgress(progressPercent, iteration, bestFitness);
          
          // Update swarm particles for visualization (sample)
          if (iteration % 5 === 0) {
            // This would need to be exposed from the PSO module
            // For now, we'll create a representative sample
            const sampleParticles: Particle[] = [];
            for (let i = 0; i < Math.min(10, finalConfig.swarmSize); i++) {
              sampleParticles.push({
                position: bestPosition,
                velocity: {},
                bestPosition: bestPosition,
                bestFitness,
                currentFitness: bestFitness,
              });
            }
            setSwarmParticles(sampleParticles);
          }
        }
      );
      
      const optimizationResult = result as {
        bestParameters: PlantParameters;
        bestFitness: number;
        iterations: number;
      };
      
      // Calculate final metrics
      const optimizationTime = Date.now() - optimizationStartTime.current;
      const baselineResults = simulationResults;
      const optimizedResults = simulatePlant(optimizationResult.bestParameters);
      
      const efficiencyImprovement = baselineResults 
        ? ((optimizedResults.efficiency - baselineResults.efficiency) / baselineResults.efficiency) * 100
        : 0;
      
      const heatRateReduction = baselineResults
        ? ((baselineResults.heatRate - optimizedResults.heatRate) / baselineResults.heatRate) * 100
        : 0;
      
      const finalMetrics: OptimizationMetrics = {
        totalIterations: optimizationResult.iterations,
        convergenceHistory: [...convergenceHistory.current],
        bestParameters: optimizationResult.bestParameters,
        optimizationTime,
        efficiencyImprovement,
        heatRateReduction,
      };
      
      setMetrics(finalMetrics);
      setOptimizationResults(optimizationResult.bestParameters, optimizationResult.bestFitness);
      updateParameters(optimizationResult.bestParameters);
      
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
      setCurrentObjectiveName(null); // Reset selected objective
      abortController.current = null;
    }
  }, [isOptimizing, calculateProgress, updateParameters, simulationResults]);

  /**
   * Stop optimization
   */
  const stopOptimization = useCallback(() => {
    if (abortController.current) {
      abortController.current.abort();
    }
    setIsOptimizing(false);
    setCurrentObjectiveName(null); // Reset selected objective
    usePlantStore.getState().stopOptimization();
  }, []);

  /**
   * Reset optimization state
   */
  const resetOptimization = useCallback(() => {
    stopOptimization();
    setProgress(null);
    setMetrics(null);
    setSwarmParticles([]);
    setGlobalBest(null);
    convergenceHistory.current = [];
    previousBestFitness.current = -Infinity;
    usePlantStore.getState().resetOptimization();
  }, [stopOptimization]);

  /**
   * Objective function selectors
   */
  const objectiveFunctions = {
    maximizeEfficiency: () => {
      currentObjective.current = objectiveMaxEfficiency;
      setCurrentObjectiveName('maximizeEfficiency');
    },
    minimizeHeatRate: () => {
      currentObjective.current = objectiveMinHeatRate;
      setCurrentObjectiveName('minimizeHeatRate');
    },
    minimizeFuelConsumption: () => {
      currentObjective.current = objectiveMinSpecificFuelConsumption;
      setCurrentObjectiveName('minimizeFuelConsumption');
    },
    maximizePowerOutput: () => {
      currentObjective.current = objectiveMaxPowerOutput;
      setCurrentObjectiveName('maximizePowerOutput');
    },
    minimizeCO2Emissions: () => {
      currentObjective.current = objectiveMinCO2Emissions;
      setCurrentObjectiveName('minimizeCO2Emissions');
    },
    maximizeProfit: () => {
      currentObjective.current = objectiveMaxProfit;
      setCurrentObjectiveName('maximizeProfit');
    },
    minimizeOperatingCost: () => {
      currentObjective.current = objectiveMinOperatingCost;
      setCurrentObjectiveName('minimizeOperatingCost');
    },
    maximizeAvailability: () => {
      currentObjective.current = objectiveMaxAvailability;
      setCurrentObjectiveName('maximizeAvailability');
    },
    minimizeMaintenanceCost: () => {
      currentObjective.current = objectiveMinMaintenanceCost;
      setCurrentObjectiveName('minimizeMaintenanceCost');
    },
    efficiencyEmissionsBalance: () => {
      currentObjective.current = objectiveEfficiencyEmissionsBalance;
      setCurrentObjectiveName('efficiencyEmissionsBalance');
    },
    profitEnvironmentalBalance: () => {
      currentObjective.current = objectiveProfitEnvironmentalBalance;
      setCurrentObjectiveName('profitEnvironmentalBalance');
    },
    optimalLoadFollowing: () => {
      currentObjective.current = objectiveOptimalLoadFollowing;
      setCurrentObjectiveName('optimalLoadFollowing');
    },
    customObjective: (objective: (results: SimulationResults) => number) => {
      currentObjective.current = objective;
      setCurrentObjectiveName('custom');
    },
  };

  return {
    isOptimizing,
    startOptimization,
    stopOptimization,
    resetOptimization,
    progress,
    metrics,
    swarmParticles,
    globalBest,
    currentObjective: currentObjectiveName,
    objectiveFunctions,
  };
}

/**
 * Hook for accessing optimization results and history
 */
export function useOptimizationResults() {
  const { optimizationState, baselineResults, simulationResults } = usePlantStore();
  
  const improvement = baselineResults && simulationResults ? {
    efficiency: ((simulationResults.efficiency - baselineResults.efficiency) / baselineResults.efficiency) * 100,
    heatRate: ((baselineResults.heatRate - simulationResults.heatRate) / baselineResults.heatRate) * 100,
    powerOutput: ((simulationResults.powerOutput - baselineResults.powerOutput) / baselineResults.powerOutput) * 100,
    fuelConsumption: ((baselineResults.fuelConsumption - simulationResults.fuelConsumption) / baselineResults.fuelConsumption) * 100,
  } : null;
  
  return {
    optimizationState,
    baselineResults,
    currentResults: simulationResults,
    improvement,
  };
}

/**
 * Hook for real-time optimization monitoring
 */
export function useOptimizationMonitor() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [monitoringData, setMonitoringData] = useState<SimulationResults[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const startMonitoring = useCallback(() => {
    if (isMonitoring) return;
    
    setIsMonitoring(true);
    intervalRef.current = setInterval(() => {
      const results = usePlantStore.getState().simulationResults;
      if (results) {
        setMonitoringData(prev => [...prev.slice(-100), results]);
      }
    }, 1000); // Update every second
  }, [isMonitoring]);
  
  const stopMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsMonitoring(false);
  }, []);
  
  const clearMonitoringData = useCallback(() => {
    setMonitoringData([]);
  }, []);
  
  return {
    isMonitoring,
    monitoringData,
    startMonitoring,
    stopMonitoring,
    clearMonitoringData,
  };
}
