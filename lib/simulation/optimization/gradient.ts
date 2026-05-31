/**
 * Gradient-based optimization algorithms
 * Uses numerical gradients for parameter optimization
 */

import { PlantParameters, SimulationResults } from '../types';
import { simulatePlant } from '../simulationEngine';
import { DEFAULT_PARAMETERS, PARAMETER_LIMITS } from '@/lib/constants';
import { constrainParameters } from '../utils';

export interface GradientConfig {
  maxIterations: number;
  learningRate: number;
  tolerance: number;
  stepSize: number; // For numerical gradient calculation
  bounds: {
    min: Partial<PlantParameters>;
    max: Partial<PlantParameters>;
  };
}

// Default gradient configuration
export const DEFAULT_GRADIENT_CONFIG: GradientConfig = {
  maxIterations: 200,
  learningRate: 0.01,
  tolerance: 1e-6,
  stepSize: 0.001, // Small step for numerical differentiation
  bounds: {
    min: {
      fuelFlowRate: PARAMETER_LIMITS.fuelFlowRate.min,
      excessAirFactor: PARAMETER_LIMITS.excessAirFactor.min,
      feedwaterFlow: PARAMETER_LIMITS.feedwaterFlow.min,
      steamPressure: PARAMETER_LIMITS.steamPressure.min,
      steamTemperature: PARAMETER_LIMITS.steamTemperature.min,
      turbineSpeed: PARAMETER_LIMITS.turbineSpeed.min,
      pumpSpeed: PARAMETER_LIMITS.pumpSpeed.min,
      mainSteamValveOpening: PARAMETER_LIMITS.mainSteamValveOpening.min,
      bypassValveOpening: PARAMETER_LIMITS.bypassValveOpening.min,
      coolingWaterFlow: PARAMETER_LIMITS.coolingWaterFlow.min,
      coolingWaterTemp: PARAMETER_LIMITS.coolingWaterTemp.min,
    },
    max: {
      fuelFlowRate: PARAMETER_LIMITS.fuelFlowRate.max,
      excessAirFactor: PARAMETER_LIMITS.excessAirFactor.max,
      feedwaterFlow: PARAMETER_LIMITS.feedwaterFlow.max,
      steamPressure: PARAMETER_LIMITS.steamPressure.max,
      steamTemperature: PARAMETER_LIMITS.steamTemperature.max,
      turbineSpeed: PARAMETER_LIMITS.turbineSpeed.max,
      pumpSpeed: PARAMETER_LIMITS.pumpSpeed.max,
      mainSteamValveOpening: PARAMETER_LIMITS.mainSteamValveOpening.max,
      bypassValveOpening: PARAMETER_LIMITS.bypassValveOpening.max,
      coolingWaterFlow: PARAMETER_LIMITS.coolingWaterFlow.max,
      coolingWaterTemp: PARAMETER_LIMITS.coolingWaterTemp.max,
    },
  },
};

/**
 * Calculate numerical gradient using central difference
 */
export function calculateNumericalGradient(
  params: PlantParameters,
  objectiveFunction: (results: SimulationResults) => number,
  config: GradientConfig
): Partial<PlantParameters> {
  const gradient: Partial<PlantParameters> = {};
  const baseResults = simulatePlant(params);
  const baseFitness = objectiveFunction(baseResults);

  const keys = Object.keys(config.bounds.min) as (keyof PlantParameters)[];

  keys.forEach((key) => {
    const currentValue = params[key];
    
    // Only perform gradient calculations on numeric values
    if (typeof currentValue === 'number') {
      const step = config.stepSize * ((config.bounds.max as any)[key] - (config.bounds.min as any)[key]);

      // Forward difference
      const paramsPlus = { ...params };
      (paramsPlus as any)[key] = currentValue + step;
      const constrainedPlus = constrainParameters(paramsPlus) as PlantParameters;
      const resultsPlus = simulatePlant(constrainedPlus);
      const fitnessPlus = objectiveFunction(resultsPlus);

      // Backward difference
      const paramsMinus = { ...params };
      (paramsMinus as any)[key] = currentValue - step;
      const constrainedMinus = constrainParameters(paramsMinus) as PlantParameters;
      const resultsMinus = simulatePlant(constrainedMinus);
      const fitnessMinus = objectiveFunction(resultsMinus);

      // Central difference gradient
      (gradient as any)[key] = (fitnessPlus - fitnessMinus) / (2 * step);
    } else {
      // For boolean/undefined values, set gradient to 0
      (gradient as any)[key] = 0;
    }
  });

  return gradient;
}

/**
 * Gradient Ascent optimization (for maximization)
 */
export function gradientAscent(
  initialParams: PlantParameters = DEFAULT_PARAMETERS,
  config: Partial<GradientConfig> = {},
  objectiveFunction: (results: SimulationResults) => number = (results) => results.efficiency,
  onProgress?: (iteration: number, fitness: number, params: PlantParameters) => void
): {
  bestParameters: PlantParameters;
  bestFitness: number;
  iterations: number;
  converged: boolean;
} {
  const finalConfig = { ...DEFAULT_GRADIENT_CONFIG, ...config };
  
  let currentParams = { ...initialParams };
  let currentFitness = objectiveFunction(simulatePlant(currentParams));
  let bestParams = { ...currentParams };
  let bestFitness = currentFitness;
  let converged = false;

  for (let iteration = 0; iteration < finalConfig.maxIterations; iteration++) {
    // Calculate gradient
    const gradient = calculateNumericalGradient(currentParams, objectiveFunction, finalConfig);

    // Update parameters using gradient ascent
    const newParams = { ...currentParams };
    const keys = Object.keys(gradient) as (keyof PlantParameters)[];
    
    keys.forEach((key) => {
      const gradValue = (gradient as any)[key] || 0;
      const currentValue = currentParams[key];
      
      // Only update numeric parameters
      if (typeof currentValue === 'number') {
        (newParams as any)[key] = currentValue + finalConfig.learningRate * gradValue;
      }
      // Boolean/undefined parameters remain unchanged
    });

    // Constrain parameters
    const constrainedParams = constrainParameters(newParams) as PlantParameters;
    const newFitness = objectiveFunction(simulatePlant(constrainedParams));

    // Check convergence
    const fitnessChange = Math.abs(newFitness - currentFitness);
    if (fitnessChange < finalConfig.tolerance) {
      converged = true;
      break;
    }

    // Update current
    currentParams = constrainedParams;
    currentFitness = newFitness;

    // Update best
    if (newFitness > bestFitness) {
      bestFitness = newFitness;
      bestParams = { ...constrainedParams };
    }

    // Report progress
    if (onProgress && iteration % 20 === 0) {
      onProgress(iteration, currentFitness, currentParams);
    }
  }

  return {
    bestParameters: bestParams,
    bestFitness,
    iterations: converged ? finalConfig.maxIterations : finalConfig.maxIterations,
    converged,
  };
}

/**
 * Adam optimizer (adaptive moment estimation)
 */
export function adamOptimizer(
  initialParams: PlantParameters = DEFAULT_PARAMETERS,
  config: Partial<GradientConfig> = {},
  objectiveFunction: (results: SimulationResults) => number = (results) => results.efficiency,
  onProgress?: (iteration: number, fitness: number, params: PlantParameters) => void
): {
  bestParameters: PlantParameters;
  bestFitness: number;
  iterations: number;
  converged: boolean;
} {
  const finalConfig = { ...DEFAULT_GRADIENT_CONFIG, ...config };
  
  // Adam hyperparameters
  const beta1 = 0.9;
  const beta2 = 0.999;
  const epsilon = 1e-8;
  
  let currentParams = { ...initialParams };
  let currentFitness = objectiveFunction(simulatePlant(currentParams));
  let bestParams = { ...currentParams };
  let bestFitness = currentFitness;
  let converged = false;

  // Initialize moment estimates
  const m: Partial<PlantParameters> = {};
  const v: Partial<PlantParameters> = {};
  const keys = Object.keys(finalConfig.bounds.min) as (keyof PlantParameters)[];
  
  keys.forEach((key) => {
    (m as any)[key] = 0;
    (v as any)[key] = 0;
  });

  for (let iteration = 0; iteration < finalConfig.maxIterations; iteration++) {
    // Calculate gradient
    const gradient = calculateNumericalGradient(currentParams, objectiveFunction, finalConfig);

    // Update biased first and second moment estimates
    keys.forEach((key) => {
      const gradValue = (gradient as any)[key] || 0;
      (m as any)[key] = beta1 * ((m as any)[key] || 0) + (1 - beta1) * gradValue;
      (v as any)[key] = beta2 * ((v as any)[key] || 0) + (1 - beta2) * gradValue * gradValue;
    });

    // Bias-corrected estimates
    const t = iteration + 1;
    const mHat: Partial<PlantParameters> = {};
    const vHat: Partial<PlantParameters> = {};
    
    keys.forEach((key) => {
      (mHat as any)[key] = ((m as any)[key] || 0) / (1 - Math.pow(beta1, t));
      (vHat as any)[key] = ((v as any)[key] || 0) / (1 - Math.pow(beta2, t));
    });

    // Update parameters
    const newParams = { ...currentParams };
    keys.forEach((key) => {
      const mHatValue = (mHat as any)[key] || 0;
      const vHatValue = (vHat as any)[key] || 0;
      const update = finalConfig.learningRate * mHatValue / (Math.sqrt(vHatValue) + epsilon);
      const currentValue = currentParams[key];
      if (typeof currentValue === 'number') {
        (newParams as any)[key] = currentValue + update;
      }
    });

    // Constrain parameters
    const constrainedParams = constrainParameters(newParams) as PlantParameters;
    const newFitness = objectiveFunction(simulatePlant(constrainedParams));

    // Check convergence
    const fitnessChange = Math.abs(newFitness - currentFitness);
    if (fitnessChange < finalConfig.tolerance) {
      converged = true;
      break;
    }

    // Update current
    currentParams = constrainedParams;
    currentFitness = newFitness;

    // Update best
    if (newFitness > bestFitness) {
      bestFitness = newFitness;
      bestParams = { ...constrainedParams };
    }

    // Report progress
    if (onProgress && iteration % 20 === 0) {
      onProgress(iteration, currentFitness, currentParams);
    }
  }

  return {
    bestParameters: bestParams,
    bestFitness,
    iterations: converged ? finalConfig.maxIterations : finalConfig.maxIterations,
    converged,
  };
}

/**
 * Simulated Annealing optimization
 */
export function simulatedAnnealing(
  initialParams: PlantParameters = DEFAULT_PARAMETERS,
  config: Partial<GradientConfig> & { initialTemp?: number; coolingRate?: number } = {},
  objectiveFunction: (results: SimulationResults) => number = (results) => results.efficiency,
  onProgress?: (iteration: number, fitness: number, params: PlantParameters, temperature: number) => void
): {
  bestParameters: PlantParameters;
  bestFitness: number;
  iterations: number;
  finalTemperature: number;
} {
  const finalConfig = { ...DEFAULT_GRADIENT_CONFIG, ...config };
  const initialTemp = config.initialTemp || 100.0;
  const coolingRate = config.coolingRate || 0.95;
  
  let currentParams = { ...initialParams };
  let currentFitness = objectiveFunction(simulatePlant(currentParams));
  let bestParams = { ...currentParams };
  let bestFitness = currentFitness;
  let temperature = initialTemp;

  for (let iteration = 0; iteration < finalConfig.maxIterations; iteration++) {
    // Generate neighbor solution
    const newParams = { ...currentParams };
    const keys = Object.keys(finalConfig.bounds.min) as (keyof PlantParameters)[];
    
    // Random perturbation
    keys.forEach((key) => {
      const range = (finalConfig.bounds.max as any)[key] - (finalConfig.bounds.min as any)[key];
      const perturbation = (Math.random() - 0.5) * range * 0.1 * temperature / initialTemp;
      const currentValue = currentParams[key];
      if (typeof currentValue === 'number') {
        (newParams as any)[key] = currentValue + perturbation;
      }
    });

    // Constrain parameters
    const constrainedParams = constrainParameters(newParams) as PlantParameters;
    const newFitness = objectiveFunction(simulatePlant(constrainedParams));

    // Accept or reject
    const delta = newFitness - currentFitness;
    const acceptProbability = delta > 0 ? 1.0 : Math.exp(delta / temperature);
    
    if (Math.random() < acceptProbability) {
      currentParams = constrainedParams;
      currentFitness = newFitness;
    }

    // Update best
    if (newFitness > bestFitness) {
      bestFitness = newFitness;
      bestParams = { ...constrainedParams };
    }

    // Cool down
    temperature *= coolingRate;

    // Report progress
    if (onProgress && iteration % 20 === 0) {
      onProgress(iteration, currentFitness, currentParams, temperature);
    }
  }

  return {
    bestParameters: bestParams,
    bestFitness,
    iterations: finalConfig.maxIterations,
    finalTemperature: temperature,
  };
}
