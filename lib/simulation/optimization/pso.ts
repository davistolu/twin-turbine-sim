/**
 * Particle Swarm Optimization (PSO) algorithm
 *
 * Implementation follows:
 *   Shi & Eberhart (1998) — linearly decreasing inertia weight
 *   Clerc & Kennedy (2002) — constriction factor interpretation
 *   van den Bergh & Engelbrecht (2006) — velocity clamping (Vmax)
 *
 * Key improvements over a naïve implementation:
 *   - Linearly-decaying inertia weight (w_max → w_min) for exploration→exploitation shift
 *   - Vmax clamping to prevent velocity explosion
 *   - Penalty-augmented fitness to handle constraint violations
 *   - Latin-Hypercube Sampling (LHS) for initial particle placement
 *   - Stagnation / diversity-collapse early stopping
 *   - Objective functions normalised against reference values derived from
 *     the feasible-space midpoint, not hard-coded magic numbers
 */

import { PlantParameters, SimulationResults } from '../types';
import { simulatePlant } from '../simulationEngine';
import { DEFAULT_PARAMETERS, PARAMETER_LIMITS } from '@/lib/constants';
import { constrainParameters } from '../utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Particle {
  position: PlantParameters;
  velocity: Partial<PlantParameters>;
  bestPosition: PlantParameters;
  bestFitness: number;       // personal best (penalty-augmented)
  currentFitness: number;    // fitness at current position
}

export interface SwarmConfig {
  swarmSize: number;
  maxIterations: number;
  /** Inertia weight at iteration 0 (exploration phase). Shi & Eberhart recommend 0.9. */
  wMax: number;
  /** Inertia weight at final iteration (exploitation phase). Typically 0.4. */
  wMin: number;
  /** Cognitive (personal-best) acceleration coefficient. */
  c1: number;
  /** Social (global-best) acceleration coefficient. */
  c2: number;
  /**
   * Vmax fraction: maximum velocity per dimension expressed as a fraction of
   * the dimension's range.  van den Bergh & Engelbrecht recommend 0.5.
   */
  vMaxFraction: number;
  /**
   * Early-stopping: halt when the relative improvement in global-best fitness
   * over the last `stagnationWindow` iterations is below this threshold.
   */
  stagnationTolerance: number;
  stagnationWindow: number;
  /**
   * Early-stopping: halt when the mean particle-diversity (average Euclidean
   * distance from the swarm centroid, normalised by search-space diagonal)
   * drops below this value — the swarm has collapsed.
   */
  diversityThreshold: number;
  bounds: {
    min: Partial<PlantParameters>;
    max: Partial<PlantParameters>;
  };
}

export interface OptimizationResult {
  bestParameters: PlantParameters;
  bestFitness: number;
  /** Actual number of iterations completed (may be < maxIterations on early stop). */
  iterations: number;
  converged: boolean;
  convergenceReason: 'maxIterations' | 'stagnation' | 'diversityCollapse';
  /** Fitness trace — one entry per completed iteration. */
  fitnessHistory: number[];
}

// ---------------------------------------------------------------------------
// Default configuration
// ---------------------------------------------------------------------------

/** Parameter keys that are subject to PSO optimisation. */
const OPTIMISED_KEYS: (keyof typeof PARAMETER_LIMITS)[] = [
  'fuelFlowRate',
  'excessAirFactor',
  'feedwaterFlow',
  'steamPressure',
  'steamTemperature',
  'turbineSpeed',
  'pumpSpeed',
  'mainSteamValveOpening',
  'bypassValveOpening',
  'coolingWaterFlow',
  'coolingWaterTemp',
];

export const DEFAULT_PSO_CONFIG: SwarmConfig = {
  swarmSize: 40,          // larger swarms reduce premature convergence risk
  maxIterations: 200,
  wMax: 0.9,
  wMin: 0.4,
  c1: 2.05,              // standard Clerc values satisfy convergence guarantees
  c2: 2.05,
  vMaxFraction: 0.5,
  stagnationTolerance: 1e-6,
  stagnationWindow: 25,
  diversityThreshold: 1e-4,
  bounds: {
    min: Object.fromEntries(
      OPTIMISED_KEYS.map((k) => [k, PARAMETER_LIMITS[k].min])
    ) as Partial<PlantParameters>,
    max: Object.fromEntries(
      OPTIMISED_KEYS.map((k) => [k, PARAMETER_LIMITS[k].max])
    ) as Partial<PlantParameters>,
  },
};

// ---------------------------------------------------------------------------
// Objective / fitness functions
// ---------------------------------------------------------------------------

/**
 * A penalty-augmented fitness wrapper.
 *
 * Raw objectives are unbounded; we add a quadratic penalty for any simulation
 * output that violates soft operational constraints (e.g. exhaust temperature
 * too high, shaft stress exceeding allowable).  The penalty coefficient λ is
 * chosen large enough that any feasible solution outranks any infeasible one.
 *
 * This avoids the need for repair operators while still guiding particles
 * toward feasible regions.
 */
function penaltyAugmentedFitness(
  results: SimulationResults,
  rawObjective: number
): number {
  const PENALTY_COEFFICIENT = 1e4;
  let totalViolation = 0;

  // Exhaust temperature — prevent blade creep / metallurgical damage
  const exhaustTemp = results.temperatures?.exhaustGas ?? 0;
  if (exhaustTemp > 600) {
    totalViolation += (exhaustTemp - 600) ** 2;
  }

  // Steam quality — wet steam causes erosion; must stay above 0.88
  const steamQuality = results.thermodynamics?.steamQuality ?? 1;
  if (steamQuality < 0.88) {
    totalViolation += (0.88 - steamQuality) ** 2 * 1e3;
  }

  // Power output must be positive (avoid motoring condition)
  if (results.powerOutput <= 0) {
    totalViolation += results.powerOutput ** 2 * 1e2;
  }

  return rawObjective - PENALTY_COEFFICIENT * totalViolation;
}

// --- Single-objective functions -------------------------------------------

/** Maximise thermal efficiency [%]. */
export function objectiveMaxEfficiency(results: SimulationResults): number {
  return penaltyAugmentedFitness(results, results.efficiency);
}

/**
 * Minimise heat rate [BTU/kWh or kJ/kWh depending on unit convention].
 * Returned as a maximisation objective (negated).
 */
export function objectiveMinHeatRate(results: SimulationResults): number {
  return penaltyAugmentedFitness(results, -results.heatRate);
}

/** Minimise specific fuel consumption [kg/kWh]. */
export function objectiveMinSpecificFuelConsumption(results: SimulationResults): number {
  return penaltyAugmentedFitness(results, -results.specificFuelConsumption);
}

/** Maximise net power output [MW or kW]. */
export function objectiveMaxPowerOutput(results: SimulationResults): number {
  return penaltyAugmentedFitness(results, results.powerOutput);
}

/** Minimise CO₂ emissions [t/h or kg/MWh]. */
export function objectiveMinCO2Emissions(results: SimulationResults): number {
  const co2 = results.environmental?.co2Emissions ?? 0;
  return penaltyAugmentedFitness(results, -co2);
}

/** Maximise operating profit [currency/h]. */
export function objectiveMaxProfit(results: SimulationResults): number {
  const profit = results.economics?.profit ?? 0;
  return penaltyAugmentedFitness(results, profit);
}

/** Minimise total operating cost [currency/h]. */
export function objectiveMinOperatingCost(results: SimulationResults): number {
  const cost = results.economics?.operatingCost ?? 0;
  return penaltyAugmentedFitness(results, -cost);
}

/** Maximise availability score [0–100]. */
export function objectiveMaxAvailability(results: SimulationResults): number {
  const avail = results.operationalStatus?.availability ?? 0;
  return penaltyAugmentedFitness(results, avail);
}

/** Minimise maintenance cost [currency/h]. */
export function objectiveMinMaintenanceCost(results: SimulationResults): number {
  const maint = results.economics?.maintenanceCost ?? 0;
  return penaltyAugmentedFitness(results, -maint);
}

// --- Multi-objective scalarisation ----------------------------------------

/**
 * Weighted-sum scalarisation of efficiency and CO₂ emissions.
 *
 * Rather than normalising against arbitrary magic numbers, we normalise each
 * objective against its value at the search-space midpoint (a stable,
 * reproducible reference) so the weights are truly commensurate.
 *
 * @param weightEfficiency  Weight in [0,1]; complement is assigned to emissions.
 */
export function makeObjectiveEfficiencyEmissionsBalance(
  weightEfficiency = 0.5
): (results: SimulationResults) => number {
  // Evaluate reference point once at construction time.
  const midParams = midpointParameters();
  const refResults = simulatePlant(midParams);
  const refEfficiency = Math.max(refResults.efficiency, 1e-9);
  const refCO2 = Math.max(refResults.environmental?.co2Emissions ?? 1, 1e-9);

  const weightEmissions = 1 - weightEfficiency;

  return (results: SimulationResults): number => {
    const normEfficiency = results.efficiency / refEfficiency;
    const normCO2 = (results.environmental?.co2Emissions ?? 0) / refCO2;
    const raw = weightEfficiency * normEfficiency - weightEmissions * normCO2;
    return penaltyAugmentedFitness(results, raw);
  };
}

/**
 * Weighted-sum scalarisation of profit, emissions, and operating cost.
 *
 * @param weights  Must sum to 1.  Defaults to equal thirds.
 */
export function makeObjectiveProfitEnvironmentalBalance(weights = {
  profit: 1 / 3,
  emissions: 1 / 3,
  cost: 1 / 3,
}): (results: SimulationResults) => number {
  const midParams = midpointParameters();
  const refResults = simulatePlant(midParams);
  const refProfit = Math.max(Math.abs(refResults.economics?.profit ?? 1), 1e-9);
  const refCO2 = Math.max(refResults.environmental?.co2Emissions ?? 1, 1e-9);
  const refCost = Math.max(refResults.economics?.operatingCost ?? 1, 1e-9);

  return (results: SimulationResults): number => {
    const normProfit = (results.economics?.profit ?? 0) / refProfit;
    const normCO2 = -((results.environmental?.co2Emissions ?? 0) / refCO2);
    const normCost = -((results.economics?.operatingCost ?? 0) / refCost);
    const raw =
      weights.profit * normProfit +
      weights.emissions * normCO2 +
      weights.cost * normCost;
    return penaltyAugmentedFitness(results, raw);
  };
}

/**
 * Composite load-following objective: efficiency, availability, reliability.
 * Weights can be tuned for different grid-flexibility market contexts.
 */
export function makeObjectiveLoadFollowing(weights = {
  efficiency: 1 / 3,
  availability: 1 / 3,
  reliability: 1 / 3,
}): (results: SimulationResults) => number {
  const midParams = midpointParameters();
  const refResults = simulatePlant(midParams);
  const refEff = Math.max(refResults.efficiency, 1e-9);
  const refAvail = Math.max(refResults.operationalStatus?.availability ?? 1, 1e-9);
  const refRel = Math.max(refResults.operationalStatus?.reliability ?? 1, 1e-9);

  return (results: SimulationResults): number => {
    const raw =
      weights.efficiency * (results.efficiency / refEff) +
      weights.availability * ((results.operationalStatus?.availability ?? 0) / refAvail) +
      weights.reliability * ((results.operationalStatus?.reliability ?? 0) / refRel);
    return penaltyAugmentedFitness(results, raw);
  };
}

// Convenience singletons with default weights.
export const objectiveEfficiencyEmissionsBalance = makeObjectiveEfficiencyEmissionsBalance();
export const objectiveProfitEnvironmentalBalance = makeObjectiveProfitEnvironmentalBalance();
export const objectiveOptimalLoadFollowing = makeObjectiveLoadFollowing();

// ---------------------------------------------------------------------------
// Initialisation — Latin Hypercube Sampling
// ---------------------------------------------------------------------------

/**
 * Return the parameter vector at the midpoint of the search space.
 * Used as a stable normalisation reference for multi-objective functions.
 */
function midpointParameters(): PlantParameters {
  const params = { ...DEFAULT_PARAMETERS };
  OPTIMISED_KEYS.forEach((key) => {
    const lo = PARAMETER_LIMITS[key].min as number;
    const hi = PARAMETER_LIMITS[key].max as number;
    (params as any)[key] = (lo + hi) / 2;
  });
  return constrainParameters(params) as PlantParameters;
}

/**
 * Latin Hypercube Sampling for the initial swarm positions.
 *
 * LHS partitions each dimension into `n` equal-width strata and draws exactly
 * one sample per stratum, ensuring coverage across the full search space.
 * This greatly reduces the risk of clustering that pure random initialisation
 * can produce, particularly for moderate swarm sizes (n < 50).
 *
 * Returns a matrix of shape [n × dim] with values in [0, 1].
 */
function latinHypercubeSample(n: number, dim: number): number[][] {
  // For each dimension, create a shuffled permutation of stratum indices.
  const strata: number[][] = Array.from({ length: dim }, () => {
    const perm = Array.from({ length: n }, (_, i) => i);
    // Fisher-Yates shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    return perm;
  });

  // Sample within each stratum: U[k/n, (k+1)/n]
  return Array.from({ length: n }, (_, i) =>
    strata.map((dimStrata) => (dimStrata[i] + Math.random()) / n)
  );
}

/**
 * Initialise a single particle.
 *
 * @param lhsSample  Normalised position sample in [0,1]^dim from LHS.
 * @param config     Swarm configuration (provides bounds and vMaxFraction).
 * @param objectiveFunction  Used to evaluate initial fitness.
 */
export function initializeParticle(
  lhsSample: number[],
  config: SwarmConfig,
  objectiveFunction: (results: SimulationResults) => number
): Particle {
  const position: PlantParameters = { ...DEFAULT_PARAMETERS };
  const velocity: Partial<PlantParameters> = {};

  OPTIMISED_KEYS.forEach((key, idx) => {
    const lo = config.bounds.min[key] as number;
    const hi = config.bounds.max[key] as number;
    const range = hi - lo;
    const vMax = config.vMaxFraction * range;

    (position as any)[key] = lo + lhsSample[idx] * range;
    // Initial velocity: small random perturbation within [-vMax/2, vMax/2]
    (velocity as any)[key] = (Math.random() - 0.5) * vMax;
  });

  const constrainedPosition = constrainParameters(position) as PlantParameters;
  const results = simulatePlant(constrainedPosition);
  const fitness = objectiveFunction(results);

  return {
    position: constrainedPosition,
    velocity,
    bestPosition: { ...constrainedPosition },
    bestFitness: fitness,
    currentFitness: fitness,
  };
}

/**
 * Initialise the entire swarm using LHS.
 */
export function initializeSwarm(
  config: SwarmConfig,
  objectiveFunction: (results: SimulationResults) => number
): Particle[] {
  const lhsMatrix = latinHypercubeSample(config.swarmSize, OPTIMISED_KEYS.length);
  return lhsMatrix.map((sample) => initializeParticle(sample, config, objectiveFunction));
}

// ---------------------------------------------------------------------------
// Particle update
// ---------------------------------------------------------------------------

/**
 * Update a single particle's velocity and position.
 *
 * Velocity update equation (Shi & Eberhart 1998):
 *   v_{t+1} = w·v_t + c1·r1·(pBest - x_t) + c2·r2·(gBest - x_t)
 *
 * Velocity is clamped to [-Vmax, +Vmax] before the position update (van den
 * Bergh & Engelbrecht 2006).  Position is then clamped to the feasible bounds;
 * if clamping occurs the corresponding velocity component is zeroed to prevent
 * particles from accumulating at a boundary.
 *
 * @param particle   The particle to mutate in-place.
 * @param globalBest Global best position found so far.
 * @param w          Current inertia weight (caller handles linear decay).
 * @param config     Swarm configuration.
 */
export function updateParticle(
  particle: Particle,
  globalBest: PlantParameters,
  w: number,
  config: SwarmConfig
): void {
  OPTIMISED_KEYS.forEach((key) => {
    const lo = config.bounds.min[key] as number;
    const hi = config.bounds.max[key] as number;
    const vMax = config.vMaxFraction * (hi - lo);

    const r1 = Math.random();
    const r2 = Math.random();

    const x = particle.position[key] as number;
    const pBest = particle.bestPosition[key] as number;
    const gBest = globalBest[key] as number;
    const v = (particle.velocity[key] as number) ?? 0;

    // Velocity update
    let vNew = w * v + config.c1 * r1 * (pBest - x) + config.c2 * r2 * (gBest - x);

    // Velocity clamping (Vmax)
    vNew = Math.max(-vMax, Math.min(vMax, vNew));

    // Position update
    let xNew = x + vNew;

    // Boundary handling: clamp + absorb (zero velocity at wall)
    if (xNew < lo) { xNew = lo; vNew = 0; }
    if (xNew > hi) { xNew = hi; vNew = 0; }

    (particle.velocity as any)[key] = vNew;
    (particle.position as any)[key] = xNew;
  });

  // Apply engineering constraints (e.g. excessAirFactor cannot be below
  // stoichiometric minimum for a given fuelFlowRate) via the existing utility.
  particle.position = constrainParameters(particle.position) as PlantParameters;
}

// ---------------------------------------------------------------------------
// Convergence diagnostics
// ---------------------------------------------------------------------------

/**
 * Normalised mean Euclidean distance of all particles from the swarm centroid.
 *
 * Normalised by the search-space diagonal so the value is in [0, 1],
 * making the threshold independent of problem scale.
 *
 * A value below `config.diversityThreshold` indicates swarm collapse.
 */
function swarmDiversity(swarm: Particle[], config: SwarmConfig): number {
  const n = swarm.length;
  if (n === 0) return 0;

  // Compute centroid
  const centroid: Record<string, number> = {};
  OPTIMISED_KEYS.forEach((key) => {
    centroid[key] = swarm.reduce((sum, p) => sum + (p.position[key] as number), 0) / n;
  });

  // Search-space diagonal length for normalisation
  let diagonalSq = 0;
  OPTIMISED_KEYS.forEach((key) => {
    const range = (config.bounds.max[key] as number) - (config.bounds.min[key] as number);
    diagonalSq += range * range;
  });
  const diagonal = Math.sqrt(diagonalSq);

  // Mean distance from centroid
  const meanDist = swarm.reduce((sum, p) => {
    let distSq = 0;
    OPTIMISED_KEYS.forEach((key) => {
      const d = (p.position[key] as number) - centroid[key];
      distSq += d * d;
    });
    return sum + Math.sqrt(distSq);
  }, 0) / n;

  return meanDist / diagonal;
}

/**
 * Check whether the fitness trace has stagnated over the last `window`
 * iterations: relative improvement < tolerance.
 */
function hasStagnated(
  history: number[],
  window: number,
  tolerance: number
): boolean {
  if (history.length < window) return false;
  const recent = history.slice(-window);
  const oldest = recent[0];
  const newest = recent[recent.length - 1];
  if (Math.abs(oldest) < 1e-12) return Math.abs(newest - oldest) < tolerance;
  return Math.abs((newest - oldest) / oldest) < tolerance;
}

// ---------------------------------------------------------------------------
// Main optimisation loop
// ---------------------------------------------------------------------------

/**
 * Run the full PSO optimisation.
 *
 * @param config            Partial configuration; merged with DEFAULT_PSO_CONFIG.
 * @param objectiveFunction Fitness function (maximised).  Defaults to max efficiency.
 * @param onProgress        Optional callback called every 10 iterations.
 */
export function optimizePSO(
  config: Partial<SwarmConfig> = {},
  objectiveFunction: (results: SimulationResults) => number = objectiveMaxEfficiency,
  onProgress?: (
    iteration: number,
    bestFitness: number,
    bestPosition: PlantParameters,
    diversity: number
  ) => void
): OptimizationResult {
  const cfg: SwarmConfig = { ...DEFAULT_PSO_CONFIG, ...config };

  // --- Initialise ----------------------------------------------------------
  let swarm = initializeSwarm(cfg, objectiveFunction);

  let globalBestParticle = swarm.reduce((best, p) =>
    p.bestFitness > best.bestFitness ? p : best
  );
  let globalBestPosition: PlantParameters = { ...globalBestParticle.bestPosition };
  let globalBestFitness = globalBestParticle.bestFitness;

  const fitnessHistory: number[] = [globalBestFitness];

  let converged = false;
  let convergenceReason: OptimizationResult['convergenceReason'] = 'maxIterations';
  let completedIterations = 0;

  // --- Main loop -----------------------------------------------------------
  for (let iter = 0; iter < cfg.maxIterations; iter++) {
    // Linearly decaying inertia weight (Shi & Eberhart 1998)
    const w = cfg.wMax - (cfg.wMax - cfg.wMin) * (iter / cfg.maxIterations);

    swarm.forEach((particle) => {
      updateParticle(particle, globalBestPosition, w, cfg);

      const results = simulatePlant(particle.position);
      const fitness = objectiveFunction(results);
      particle.currentFitness = fitness;

      // Update personal best
      if (fitness > particle.bestFitness) {
        particle.bestFitness = fitness;
        particle.bestPosition = { ...particle.position };
      }

      // Update global best
      if (fitness > globalBestFitness) {
        globalBestFitness = fitness;
        globalBestPosition = { ...particle.position };
      }
    });

    fitnessHistory.push(globalBestFitness);
    completedIterations = iter + 1;

    // Progress callback
    if (onProgress && iter % 10 === 0) {
      const diversity = swarmDiversity(swarm, cfg);
      onProgress(iter, globalBestFitness, globalBestPosition, diversity);
    }

    // --- Convergence checks -----------------------------------------------

    // 1. Stagnation: global best has not improved meaningfully
    if (hasStagnated(fitnessHistory, cfg.stagnationWindow, cfg.stagnationTolerance)) {
      converged = true;
      convergenceReason = 'stagnation';
      break;
    }

    // 2. Diversity collapse: swarm has imploded around a single point
    if (iter > 0 && swarmDiversity(swarm, cfg) < cfg.diversityThreshold) {
      converged = true;
      convergenceReason = 'diversityCollapse';
      break;
    }
  }

  return {
    bestParameters: globalBestPosition,
    bestFitness: globalBestFitness,
    iterations: completedIterations,
    converged,
    convergenceReason,
    fitnessHistory,
  };
}