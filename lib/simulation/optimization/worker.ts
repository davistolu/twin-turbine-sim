/**
 * Web Worker for genetic algorithm optimization
 * Runs GA in background thread without blocking main UI
 */

import { optimize, createPopulation, runGeneration, objectiveMaxEfficiency, objectiveMinHeatRate } from '@/lib/simulation/optimization/genetic';
import { PlantParameters } from '@/lib/simulation/types';

let isRunning = false;

self.onmessage = (event: MessageEvent) => {
  const { action, parameters, objective, populationSize, generations, mutationRate, crossoverRate } = event.data;

  if (action === 'start') {
    isRunning = true;

    try {
      // Select objective function
      const objectiveFunc = objective === 'heatRate' ? objectiveMinHeatRate : objectiveMaxEfficiency;

      // Create initial population
      let population = createPopulation(populationSize);

      // Run generations
      for (let gen = 0; gen < generations && isRunning; gen++) {
        population = runGeneration(
          population,
          populationSize,
          mutationRate,
          crossoverRate,
          objectiveFunc
        );

        // Send progress update every 5 generations
        if (gen % 5 === 0) {
          self.postMessage({
            progress: ((gen + 1) / generations) * 100,
            generation: gen + 1,
            fitness: population.bestFitness,
            parameters: null, // Not done yet
          });
        }
      }

      // Send final result
      if (isRunning) {
        self.postMessage({
          progress: 100,
          generation: generations,
          fitness: population.bestFitness,
          parameters: population.individuals[0].parameters, // Best individual
        });
      }

      isRunning = false;
    } catch (error) {
      console.error('[Worker] Optimization error:', error);
      self.postMessage({ error: String(error) });
      isRunning = false;
    }
  } else if (action === 'stop') {
    isRunning = false;
  }
};
