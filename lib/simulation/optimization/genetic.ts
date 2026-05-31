/**
 * Genetic Algorithm for plant parameter optimization
 * Pure functions - can run in Web Worker
 */

import { PlantParameters } from '../types';
import { simulatePlant } from '../simulationEngine';
import { DEFAULT_PARAMETERS, PARAMETER_LIMITS } from '@/lib/constants';
import { clamp } from '../utils';

export interface Individual {
  parameters: PlantParameters;
  fitness: number;
}

export interface Population {
  individuals: Individual[];
  generation: number;
  bestFitness: number;
  averageFitness: number;
}

/**
 * Objective function - how good are these parameters?
 */
export type ObjectiveFunction = (
  result: any // SimulationResults
) => number;

/**
 * Maximize efficiency objective
 */
export const objectiveMaxEfficiency: ObjectiveFunction = (result) => {
  return result.efficiency;
};

/**
 * Minimize heat rate objective
 */
export const objectiveMinHeatRate: ObjectiveFunction = (result) => {
  // Invert heat rate (lower is better) so we can maximize
  const baseline = 9500;
  return Math.max(0, 100 * (1 - result.heatRate / baseline));
};

/**
 * Create initial random population
 */
export function createPopulation(size: number): Population {
  const individuals: Individual[] = [];

  for (let i = 0; i < size; i++) {
    const params = randomParameters();
    const result = simulatePlant(params);
    const fitness = objectiveMaxEfficiency(result);

    individuals.push({ parameters: params, fitness });
  }

  const sorted = individuals.sort((a, b) => b.fitness - a.fitness);
  const bestFitness = sorted[0].fitness;
  const avgFitness = sorted.reduce((sum, ind) => sum + ind.fitness, 0) / size;

  return {
    individuals: sorted,
    generation: 0,
    bestFitness,
    averageFitness: avgFitness,
  };
}

/**
 * Generate random valid parameters
 */
function randomParameters(): PlantParameters {
  const params: any = {};

  Object.entries(DEFAULT_PARAMETERS).forEach(([key, defaultValue]) => {
    const limits = (PARAMETER_LIMITS as any)[key];
    if (limits) {
      params[key] = Math.random() * (limits.max - limits.min) + limits.min;
    } else {
      params[key] = defaultValue;
    }
  });

  return params;
}

/**
 * Selection - tournament selection
 */
function selectParent(population: Individual[], tournamentSize: number = 3): Individual {
  let best = population[Math.floor(Math.random() * population.length)];

  for (let i = 1; i < tournamentSize; i++) {
    const candidate = population[Math.floor(Math.random() * population.length)];
    if (candidate.fitness > best.fitness) {
      best = candidate;
    }
  }

  return best;
}

/**
 * Crossover - blend two parents
 */
function crossover(parent1: PlantParameters, parent2: PlantParameters): PlantParameters {
  const child: any = {};

  Object.keys(parent1).forEach((key) => {
    // Random blend between parents
    const t = Math.random();
    const key_ = key as keyof PlantParameters;
    const val1 = parent1[key_];
    const val2 = parent2[key_];
    
    // Only perform arithmetic on numeric values
    if (typeof val1 === 'number' && typeof val2 === 'number') {
      child[key] = val1 * t + val2 * (1 - t);
    } else {
      // For boolean values, randomly pick one parent
      child[key] = Math.random() < 0.5 ? val1 : val2;
    }
  });

  return child;
}

/**
 * Mutation - random perturbation
 */
function mutate(params: PlantParameters, mutationRate: number = 0.1): PlantParameters {
  const mutated = { ...params };

  Object.entries(mutated).forEach(([key, value]) => {
    if (Math.random() < mutationRate) {
      if (typeof value === 'number') {
        const limits = (PARAMETER_LIMITS as any)[key];
        if (limits) {
          const range = limits.max - limits.min;
          const perturbation = (Math.random() - 0.5) * range * 0.2; // 20% of range
          (mutated as any)[key] = clamp(
            value + perturbation,
            limits.min,
            limits.max
          );
        }
      } else if (typeof value === 'boolean') {
        // For boolean values, randomly flip them
        (mutated as any)[key] = Math.random() < 0.5 ? !value : value;
      }
    }
  });

  return mutated;
}

/**
 * Run one generation of GA
 */
export function runGeneration(
  population: Population,
  populationSize: number = 30,
  mutationRate: number = 0.1,
  crossoverRate: number = 0.8,
  objective: ObjectiveFunction = objectiveMaxEfficiency
): Population {
  const { individuals } = population;
  const newIndividuals: Individual[] = [];

  // Elitism - keep top 10%
  const eliteSize = Math.ceil(populationSize * 0.1);
  newIndividuals.push(...individuals.slice(0, eliteSize));

  // Generate rest of population
  while (newIndividuals.length < populationSize) {
    let child: PlantParameters;

    if (Math.random() < crossoverRate) {
      // Crossover
      const parent1 = selectParent(individuals);
      const parent2 = selectParent(individuals);
      child = crossover(parent1.parameters, parent2.parameters);
    } else {
      // Clone from selection
      child = { ...selectParent(individuals).parameters };
    }

    // Mutation
    if (Math.random() < mutationRate) {
      child = mutate(child, mutationRate);
    }

    // Evaluate
    const result = simulatePlant(child);
    const fitness = objective(result);

    newIndividuals.push({ parameters: child, fitness });
  }

  // Sort by fitness
  const sorted = newIndividuals.sort((a, b) => b.fitness - a.fitness);
  const bestFitness = sorted[0].fitness;
  const avgFitness = sorted.reduce((sum, ind) => sum + ind.fitness, 0) / populationSize;

  return {
    individuals: sorted,
    generation: population.generation + 1,
    bestFitness,
    averageFitness: avgFitness,
  };
}

/**
 * Run complete optimization
 */
export function optimize(
  initialParams: PlantParameters,
  generations: number = 50,
  populationSize: number = 30,
  objective: ObjectiveFunction = objectiveMaxEfficiency,
  onProgress?: (population: Population) => void
): Individual {
  let population = createPopulation(populationSize);

  for (let i = 0; i < generations; i++) {
    population = runGeneration(population, populationSize, 0.1, 0.8, objective);

    if (onProgress) {
      onProgress(population);
    }
  }

  return population.individuals[0]; // Return best
}
