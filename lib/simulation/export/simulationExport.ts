/**
 * ============================================================================
 * Comprehensive Simulation Export System v2.0
 * ============================================================================
 *
 * Exports all relevant simulation data in a clean, reproducible, and
 * human-readable way. Designed for power plant / turbine digital twin
 * simulation pipelines.
 *
 * Supported output formats:
 *   CSV     – flat multi-section export for spreadsheets / data pipelines
 *   Excel   – multi-sheet .xlsx workbook with rich metadata
 *   JSON    – full structured dump for programmatic consumption
 *   MATLAB  – .m script that reconstructs data and generates comparison plots
 *   PDF     – human-readable text summary (jsPDF-ready)
 *   SVG     – vector plot export
 *   PNG     – raster plot export (canvas-based, requires OffscreenCanvas)
 *
 * Architecture:
 *   SimulationExporter      – main orchestrator class
 *   DataPreparer            – assembles the ExportData object
 *   MetricsCalculator       – derives performance / comparison / validation
 *   FormatWriters           – one static method per format
 *   ConvenienceFunctions    – quickExport, exportOptimization, exportSensitivity
 *
 * Usage:
 *   const exporter = new SimulationExporter();
 *   const result   = await exporter.exportSimulation(data, options);
 *
 * ============================================================================
 */

import {
  PlantParameters,
  SimulationResults,
  SimulationHistoryPoint,
  OptimizationResult,
} from '../types';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';

// ============================================================================
// SECTION 1 – TYPES & INTERFACES
// ============================================================================

// ── 1.1  Core identifiers ────────────────────────────────────────────────────

/** All recognised export formats */
export type ExportFormat = 'csv' | 'excel' | 'json' | 'mat' | 'pdf' | 'png' | 'svg';

/** High-level operating mode describing what kind of run produced the data */
export type OperatingMode =
  | 'baseline'
  | 'optimized'
  | 'validation'
  | 'sensitivity_test'
  | 'comparison'
  | 'monte_carlo'
  | 'load_following';

/** Direction of a performance change */
export type ImprovementDirection = 'positive' | 'negative' | 'neutral';

/** Overall result of a validation check */
export type ValidationStatus = 'pass' | 'fail' | 'warning' | 'not_performed';

// ── 1.2  Metadata ─────────────────────────────────────────────────────────────

/**
 * Comprehensive run-level metadata. Every export starts here – these fields
 * provide the provenance needed to reproduce or audit any result.
 */
export interface ExportMetadata {
  // Project / run identification
  projectName: string;
  projectId?: string;
  modelName: string;
  modelRevision: string;
  version: string;
  author?: string;
  organisation?: string;
  facility?: string;
  unitId?: string;

  // Timing
  exportTimestamp: string;          // ISO-8601
  exportTimestampUnix: number;      // ms since epoch
  simulationStartTime?: string;     // ISO-8601
  simulationStopTime?: string;      // ISO-8601
  totalSimulationDuration?: number; // seconds
  wallClockDuration?: number;       // seconds (actual compute time)

  // Solver configuration
  solverType: string;
  solverStepSize: number;           // seconds
  stepMode: 'fixed' | 'variable';
  absoluteTolerance?: number;
  relativeTolerance?: number;
  maxIterations?: number;

  // Scenario / test context
  scenarioName?: string;
  scenarioDescription?: string;
  testCaseId?: string;
  testSuiteName?: string;
  operatingMode: OperatingMode;

  // Tags / custom fields
  tags?: string[];
  customFields?: Record<string, string | number | boolean>;
}

// ── 1.3  Model configuration ──────────────────────────────────────────────────

/** Bounds on a numeric parameter */
export interface ParameterBound {
  min: number;
  max: number;
  initial: number;
  current: number;
  units: string;
  description?: string;
  isActive: boolean;              // false = held fixed during optimisation
}

/** A named constraint (equality or inequality) */
export interface ConstraintDefinition {
  type: 'inequality' | 'equality' | 'box';
  min?: number;
  max?: number;
  target?: number;               // for equality constraints
  tolerance?: number;
  units: string;
  description: string;
  isSafetyConstraint: boolean;
}

/** Physical / assumed constants used throughout the model */
export interface PhysicalConstant {
  value: number;
  units: string;
  description: string;
  source?: string;               // e.g. "NIST REFPROP 10.0"
  uncertainty?: number;          // ± absolute
}

/**
 * Complete snapshot of all model configuration at the time of export.
 */
export interface ModelConfiguration {
  // Plant parameters
  plantConfiguration: PlantParameters;

  // Control strategy
  controlStrategy: string;
  controllerParameters?: Record<string, number>;
  feedforwardEnabled: boolean;

  // Optimisation setup
  optimizationAlgorithm?: string;
  objectiveFunction?: string;
  objectiveWeights?: Record<string, number>;
  populationSize?: number;       // GA population
  generations?: number;          // GA generations
  mutationRate?: number;
  crossoverRate?: number;
  convergenceTolerance?: number;
  maxOptimisationIterations?: number;

  // Constraints and bounds
  constraints: Record<string, ConstraintDefinition>;
  parameterBounds: Record<string, ParameterBound>;

  // Operating environment
  boundaryConditions: Record<string, number | string>;
  loadConditions: Record<string, number | string>;
  disturbanceProfile?: Array<{ time: number; type: string; magnitude: number; duration: number }>;
  operatingSetpoints: Record<string, number>;
  fuelComposition?: Record<string, number>;   // mole fractions

  // Constants
  assumedConstants: Record<string, PhysicalConstant>;
}

// ── 1.4  Signal / time-series ─────────────────────────────────────────────────

/** Statistics computed from a signal's value array */
export interface SignalStatistics {
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  range: number;
  rms: number;
  integral?: number;             // area under curve (trapezoidal)
  finalValue?: number;
  initialValue?: number;
  settlingTime?: number;         // seconds to reach ±2 % of final value
}

/** A named, documented signal with its full time-series and statistics */
export interface SignalInfo {
  name: string;
  displayName: string;
  values: number[];
  timestamps?: number[];         // seconds; absent → use index × stepSize
  units: string;
  description: string;
  category: 'temperature' | 'pressure' | 'flow' | 'efficiency' | 'power' |
             'emissions' | 'economic' | 'control' | 'state' | 'other';
  sourceBlock?: string;
  subsystem?: string;
  sampleRate?: number;           // Hz
  isBaselineSignal: boolean;
  isOptimizedSignal: boolean;
  statistics?: SignalStatistics;
  qualityFlags?: Array<'saturated' | 'noisy' | 'estimated' | 'interpolated'>;
}

// ── 1.5  Performance metrics ──────────────────────────────────────────────────

/**
 * Comprehensive performance metrics derived from a single SimulationResults
 * snapshot. All optional fields are populated only when the underlying data
 * is available.
 */
export interface PerformanceMetrics {
  // Thermal efficiency
  averageEfficiency: number;       // %
  peakEfficiency: number;          // %
  minimumEfficiency: number;       // %
  netElectricalEfficiency?: number;
  rankineEfficiency?: number;
  carnot_efficiency?: number;      // theoretical upper bound

  // Heat rate (lower is better)
  heatRate: number;                // BTU / kWh
  heatRateMin: number;
  heatRateMax: number;
  heatRateStdDev?: number;

  // Power
  grossPowerOutput: number;        // kW
  netPowerOutput?: number;         // kW (gross minus auxiliaries)
  auxiliaryConsumption?: number;   // kW

  // Fuel / mass flows
  fuelConsumption: number;         // kg/s
  specificFuelConsumption: number; // kg/kWh
  airMassFlow?: number;            // kg/s
  steamMassFlow?: number;          // kg/s
  blowdownRate?: number;           // kg/s

  // Dynamic response (from step tests / ramp tests)
  stabilityIndex?: number;
  steadyStateError?: number;       // %
  riseTime?: number;               // s (10 %→90 % of step response)
  settlingTime?: number;           // s (±2 % band)
  overshoot?: number;              // %
  undershoot?: number;             // %
  responseTime?: number;           // s
  dampingRatio?: number;
  naturalFrequency?: number;       // rad/s

  // Environmental
  co2Intensity?: number;           // kg CO2 / kWh
  co2Emissions?: number;           // kg/hr
  noxEmissions?: number;           // kg/hr
  soxEmissions?: number;           // kg/hr
  particulateMatter?: number;      // kg/hr

  // Economic
  operatingCost?: number;          // $/hr
  fuelCost?: number;               // $/hr
  maintenanceCost?: number;        // $/hr
  revenue?: number;                // $/hr
  profit?: number;                 // $/hr
  lcoe?: number;                   // $/MWh  Levelised Cost of Energy
  capacityFactor?: number;         // fraction [0,1]
}

// ── 1.6  Comparison & validation ─────────────────────────────────────────────

/** Pairwise comparison between baseline and optimised values for one metric */
export interface ComparisonMetrics {
  metricName: string;
  units: string;
  baselineValue: number;
  optimizedValue: number;
  absoluteDifference: number;
  percentageChange: number;
  improvement: ImprovementDirection;
  significance: 'significant' | 'marginal' | 'negligible'; // threshold ±1 % / ±0.1 %
  confidenceInterval?: [number, number];
}

/** Result of a single sensitivity run (one parameter varied) */
export interface SensitivityPoint {
  parameterName: string;
  parameterValue: number;
  parameterDelta: number;       // fractional deviation from nominal
  outputName: string;
  outputValue: number;
  sensitivityCoefficient: number; // ∂output / ∂parameter (normalised)
}

/** Full validation dataset */
export interface ValidationData {
  theoreticalValues: Record<string, number>;
  simulatedValues: Record<string, number>;
  errorValues: Record<string, number>;            // simulated – theoretical
  relativeErrors: Record<string, number>;         // |error| / theoretical × 100
  sensitivityResults: SensitivityPoint[];
  parameterVariationResults: Record<string, Array<{ value: number; output: number }>>;
  modelAccuracyMetrics: {
    meanAbsoluteError: number;
    rootMeanSquaredError: number;
    rSquared: number;
    maxAbsoluteError: number;
    overallAccuracy: number;
  };
  validationStatus: ValidationStatus;
  validationNotes?: string[];
  correlationMatrix?: Record<string, Record<string, number>>;
  uncertaintyBounds?: Record<string, { lower: number; upper: number }>;
}

// ── 1.7  Top-level export container ───────────────────────────────────────────

/** The single object passed to every format writer */
export interface ExportData {
  metadata: ExportMetadata;
  modelConfiguration: ModelConfiguration;
  rawSignals: SignalInfo[];
  baselineResults?: PerformanceMetrics;
  optimizedResults?: PerformanceMetrics;
  comparison?: Record<string, ComparisonMetrics>;
  validation?: ValidationData;
  rawSimulationData?: {
    baseline?: SimulationResults;
    optimized?: SimulationResults;
    baselineParams?: PlantParameters;
    optimizedParams?: PlantParameters;
    history?: SimulationHistoryPoint[];
    optimizationResult?: OptimizationResult;
  };
  summary: ExportSummary;
}

export interface ExportSummary {
  description: string;
  signalsCount: number;
  metricsCount: number;
  keyResults: Record<string, number | string | null>;
  bestParameterSet?: PlantParameters;
  mainImprovement?: string;
  topImprovements: string[];          // sorted list of improvements
  topDegradations: string[];          // sorted list of degraded metrics
  notes: string[];
  warnings: string[];
  errors: string[];
  qualityScore?: number;              // 0-100 composite quality indicator
}

// ── 1.8  Export options ───────────────────────────────────────────────────────

export interface ExportOptions {
  formats: ExportFormat[];
  outputDirectory?: string;
  filenamePrefix?: string;
  includePlots?: boolean;
  includeRawData?: boolean;
  includeValidation?: boolean;
  includeSensitivity?: boolean;
  overwrite?: boolean;
  version?: string;

  // Filtering options
  signalFilter?: (signal: SignalInfo) => boolean;
  metricsFilter?: (metricKey: string) => boolean;

  // Format-specific options
  csvSeparator?: ',' | ';' | '\t';
  excelStyled?: boolean;             // apply column widths & bold headers
  jsonPrettyPrint?: boolean;
  jsonIndent?: number;
  svgWidth?: number;
  svgHeight?: number;
  pngWidth?: number;
  pngHeight?: number;
}

// ── 1.9  Export result ────────────────────────────────────────────────────────

export interface ExportResult {
  success: boolean;
  exportedFiles: string[];
  errors?: string[];
  warnings?: string[];
  durationMs: number;
  fileSizes?: Record<string, number>; // bytes
  summary: string;
}

// ============================================================================
// SECTION 2 – METRICS CALCULATOR
// ============================================================================

/**
 * Pure computation class: no I/O, no side effects.
 * All methods are static to allow tree-shaking / unit testing in isolation.
 */
export class MetricsCalculator {

  /** Derive PerformanceMetrics from a SimulationResults snapshot */
  static calculatePerformanceMetrics(results: SimulationResults): PerformanceMetrics {
    const eff     = results.efficiency;
    const hr      = results.heatRate;
    const power   = results.powerOutput;
    const fuel    = results.fuelConsumption;
    const sfc     = results.specificFuelConsumption;
    const env     = results.environmental;
    const econ    = results.economics;

    // Theoretical Carnot efficiency requires T_hot and T_cold in Kelvin
    const T_hot   = (results.temperatures?.boiler || 550) + 273.15;
    const T_cold  = (results.temperatures?.condenser || 40) + 273.15;
    const carnot  = (1 - T_cold / T_hot) * 100;

    return {
      averageEfficiency:      eff,
      peakEfficiency:         eff,    // will be overridden from time-series when available
      minimumEfficiency:      eff,
      rankineEfficiency:      eff,
      carnot_efficiency:      parseFloat(carnot.toFixed(3)),
      heatRate:               hr,
      heatRateMin:            hr,
      heatRateMax:            hr,
      grossPowerOutput:       power,
      fuelConsumption:        fuel,
      specificFuelConsumption: sfc,
      co2Intensity:           env?.carbonIntensity,
      co2Emissions:           env?.co2Emissions,
      noxEmissions:           env?.noxEmissions,
      soxEmissions:           env?.soxEmissions,
      particulateMatter:      env?.particulateMatter,
      operatingCost:          econ?.fuelCost,
      fuelCost:               econ?.fuelCost,
      revenue:                econ?.revenue,
      profit:                 econ?.profit,
    };
  }

  /**
   * Compute pairwise comparison metrics between two PerformanceMetrics objects.
   *
   * The "improvement direction" convention:
   *   For efficiency / power / revenue / profit  → higher is better (positive = improved)
   *   For heat rate / fuel / cost / emissions     → lower is better (negative change = improved)
   */
  static calculateComparisonMetrics(
    baseline: PerformanceMetrics,
    optimized: PerformanceMetrics,
  ): Record<string, ComparisonMetrics> {

    const higher_is_better = new Set([
      'averageEfficiency', 'peakEfficiency', 'minimumEfficiency',
      'rankineEfficiency', 'grossPowerOutput', 'netPowerOutput',
      'revenue', 'profit', 'capacityFactor',
    ]);
    const lower_is_better = new Set([
      'heatRate', 'heatRateMin', 'heatRateMax',
      'fuelConsumption', 'specificFuelConsumption',
      'operatingCost', 'fuelCost', 'maintenanceCost',
      'co2Intensity', 'co2Emissions', 'noxEmissions',
      'soxEmissions', 'particulateMatter', 'lcoe', 'auxiliaryConsumption',
    ]);

    const result: Record<string, ComparisonMetrics> = {};
    const UNIT_MAP: Record<string, string> = {
      averageEfficiency: '%', heatRate: 'BTU/kWh', grossPowerOutput: 'kW',
      fuelConsumption: 'kg/s', specificFuelConsumption: 'kg/kWh',
      co2Intensity: 'kg/kWh', co2Emissions: 'kg/hr', noxEmissions: 'kg/hr',
      soxEmissions: 'kg/hr', particulateMatter: 'kg/hr',
      operatingCost: '$/hr', revenue: '$/hr', profit: '$/hr', lcoe: '$/MWh',
    };

    const computeOne = (key: string, bVal: number | undefined, oVal: number | undefined) => {
      if (bVal === undefined || oVal === undefined || !isFinite(bVal) || !isFinite(oVal)) return;
      const absDiff  = oVal - bVal;
      const pctChange = bVal !== 0 ? (absDiff / Math.abs(bVal)) * 100 : 0;
      const magnitude = Math.abs(pctChange);

      let improvement: ImprovementDirection = 'neutral';
      if (higher_is_better.has(key)) {
        improvement = absDiff > 0 ? 'positive' : absDiff < 0 ? 'negative' : 'neutral';
      } else if (lower_is_better.has(key)) {
        improvement = absDiff < 0 ? 'positive' : absDiff > 0 ? 'negative' : 'neutral';
      }

      result[key] = {
        metricName: key,
        units: UNIT_MAP[key] || '',
        baselineValue: bVal,
        optimizedValue: oVal,
        absoluteDifference: absDiff,
        percentageChange: pctChange,
        improvement,
        significance: magnitude >= 1 ? 'significant' : magnitude >= 0.1 ? 'marginal' : 'negligible',
      };
    };

    // All numeric keys on both objects
    const allKeys = new Set([
      ...Object.keys(baseline),
      ...Object.keys(optimized),
    ]) as Set<keyof PerformanceMetrics>;

    allKeys.forEach((key) => {
      computeOne(
        key as string,
        baseline[key] as number | undefined,
        optimized[key] as number | undefined,
      );
    });

    return result;
  }

  /** Derive per-signal statistics (mean, stdDev, min, max, RMS, integral) */
  static computeSignalStatistics(values: number[], timestamps?: number[]): SignalStatistics {
    if (!values || values.length === 0) {
      return { mean: 0, stdDev: 0, min: 0, max: 0, range: 0, rms: 0 };
    }

    const n     = values.length;
    const sum   = values.reduce((a, b) => a + b, 0);
    const mean  = sum / n;
    const varSS = values.reduce((a, v) => a + (v - mean) ** 2, 0);
    const std   = Math.sqrt(varSS / n);
    const min   = Math.min(...values);
    const max   = Math.max(...values);
    const rms   = Math.sqrt(values.reduce((a, v) => a + v * v, 0) / n);

    // Trapezoidal integration if timestamps available
    let integral: number | undefined;
    if (timestamps && timestamps.length === n) {
      integral = 0;
      for (let i = 1; i < n; i++) {
        integral += ((values[i] + values[i - 1]) / 2) * (timestamps[i] - timestamps[i - 1]);
      }
    }

    // Settling time: first index where |v - finalValue| ≤ 0.02 * |finalValue|, stays there
    const finalValue   = values[n - 1];
    const initialValue = values[0];
    let settlingTime: number | undefined;
    if (timestamps && Math.abs(finalValue) > 1e-9) {
      const band = 0.02 * Math.abs(finalValue);
      let settled = n - 1;
      for (let i = n - 2; i >= 0; i--) {
        if (Math.abs(values[i] - finalValue) > band) { settled = i + 1; break; }
        if (i === 0) settled = 0;
      }
      settlingTime = timestamps[settled] - timestamps[0];
    }

    return {
      mean: parseFloat(mean.toFixed(6)),
      stdDev: parseFloat(std.toFixed(6)),
      min: parseFloat(min.toFixed(6)),
      max: parseFloat(max.toFixed(6)),
      range: parseFloat((max - min).toFixed(6)),
      rms: parseFloat(rms.toFixed(6)),
      integral,
      finalValue,
      initialValue,
      settlingTime,
    };
  }

  /** Build ValidationData from raw simulation results */
  static buildValidationData(
    results: SimulationResults | undefined,
    theoretical: Record<string, number>,
  ): ValidationData {
    const simulated: Record<string, number> = {
      efficiency:  results?.efficiency  || 0,
      heatRate:    results?.heatRate    || 0,
      powerOutput: results?.powerOutput || 0,
    };

    const errorValues: Record<string, number>   = {};
    const relativeErrors: Record<string, number> = {};
    let sumAbsErr = 0;
    let sumSqErr  = 0;
    let maxAbsErr = 0;
    let count     = 0;

    Object.entries(theoretical).forEach(([key, theo]) => {
      const sim  = simulated[key];
      if (sim === undefined) return;
      const err  = sim - theo;
      const rel  = theo !== 0 ? Math.abs(err / theo) * 100 : 0;
      errorValues[key]   = err;
      relativeErrors[key] = rel;
      sumAbsErr += Math.abs(err);
      sumSqErr  += err ** 2;
      maxAbsErr  = Math.max(maxAbsErr, Math.abs(err));
      count++;
    });

    const mae  = count > 0 ? sumAbsErr / count : 0;
    const rmse = count > 0 ? Math.sqrt(sumSqErr / count) : 0;

    // Very rough R² proxy
    const meanTheo = Object.values(theoretical).reduce((a, b) => a + b, 0) / Object.keys(theoretical).length || 1;
    const ssTot    = Object.values(theoretical).reduce((a, v) => a + (v - meanTheo) ** 2, 0);
    const ssRes    = sumSqErr;
    const rSquared = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;

    const overallAccuracy = Math.max(0, 100 - (mae / (meanTheo || 1)) * 100);
    const validationStatus: ValidationStatus =
      overallAccuracy >= 95 ? 'pass' :
      overallAccuracy >= 85 ? 'warning' : 'fail';

    return {
      theoreticalValues: theoretical,
      simulatedValues:   simulated,
      errorValues,
      relativeErrors,
      sensitivityResults: [],
      parameterVariationResults: {},
      modelAccuracyMetrics: {
        meanAbsoluteError: parseFloat(mae.toFixed(6)),
        rootMeanSquaredError: parseFloat(rmse.toFixed(6)),
        rSquared: parseFloat(rSquared.toFixed(6)),
        maxAbsoluteError: parseFloat(maxAbsErr.toFixed(6)),
        overallAccuracy: parseFloat(overallAccuracy.toFixed(2)),
      },
      validationStatus,
    };
  }
}

// ============================================================================
// SECTION 3 – DATA PREPARER
// ============================================================================

type RawInput = {
  baseline?: SimulationResults;
  optimized?: SimulationResults;
  baselineParams?: PlantParameters;
  optimizedParams?: PlantParameters;
  history?: SimulationHistoryPoint[];
  optimizationResult?: OptimizationResult;
};

class DataPreparer {

  prepare(data: RawInput, options: ExportOptions): ExportData {
    const ts = new Date();

    const metadata         = this.buildMetadata(ts, data, options);
    const modelConfig      = this.buildModelConfiguration(data);
    const rawSignals       = this.extractSignals(data);
    const baselineResults  = data.baseline  ? MetricsCalculator.calculatePerformanceMetrics(data.baseline)  : undefined;
    const optimizedResults = data.optimized ? MetricsCalculator.calculatePerformanceMetrics(data.optimized) : undefined;

    // Enrich signals with statistics
    rawSignals.forEach((sig) => {
      sig.statistics = MetricsCalculator.computeSignalStatistics(sig.values, sig.timestamps);
    });

    const comparison = (baselineResults && optimizedResults)
      ? MetricsCalculator.calculateComparisonMetrics(baselineResults, optimizedResults)
      : undefined;

    const validation = options.includeValidation
      ? MetricsCalculator.buildValidationData(data.optimized || data.baseline, {
          maxEfficiency: 0.45 * 100,   // 45 %
          minHeatRate: 7600,
        })
      : undefined;

    return {
      metadata,
      modelConfiguration: modelConfig,
      rawSignals,
      baselineResults,
      optimizedResults,
      comparison,
      validation,
      rawSimulationData: {
        baseline:       data.baseline,
        optimized:      data.optimized,
        baselineParams: data.baselineParams,
        optimizedParams: data.optimizedParams,
        history:        data.history,
        optimizationResult: data.optimizationResult,
      },
      summary: this.buildSummary(data, rawSignals, baselineResults, optimizedResults, comparison),
    };
  }

  // ── Private builders ───────────────────────────────────────────────────────

  private buildMetadata(ts: Date, data: RawInput, options: ExportOptions): ExportMetadata {
    const mode: OperatingMode =
      data.optimized && data.baseline ? 'comparison' :
      data.optimized ? 'optimized' :
      data.baseline  ? 'baseline' : 'validation';

    return {
      projectName:            'Turbine Digital Twin',
      projectId:              `DTW-${ts.getFullYear()}`,
      modelName:              'Power Plant Thermal Cycle',
      modelRevision:          options.version || '2.0.0',
      version:                options.version || '2.0.0',
      exportTimestamp:        ts.toISOString(),
      exportTimestampUnix:    ts.getTime(),
      solverType:             'Runge-Kutta 4th Order (fixed step)',
      solverStepSize:         1.0,
      stepMode:               'fixed',
      absoluteTolerance:      1e-6,
      relativeTolerance:      1e-4,
      operatingMode:          mode,
      tags:                   ['power-plant', 'digital-twin', 'thermal-cycle'],
    };
  }

  private buildModelConfiguration(data: RawInput): ModelConfiguration {
    const params = data.optimizedParams || data.baselineParams || {} as PlantParameters;

    return {
      plantConfiguration: params,
      controlStrategy:    'PID with model-based feedforward',
      controllerParameters: {
        Kp_pressure: 2.5, Ki_pressure: 0.15, Kd_pressure: 0.08,
        Kp_temperature: 1.8, Ki_temperature: 0.10, Kd_temperature: 0.05,
      },
      feedforwardEnabled:           true,
      optimizationAlgorithm:        'Genetic Algorithm (NSGA-II)',
      objectiveFunction:            'Maximise net efficiency; Minimise heat rate',
      objectiveWeights:             { efficiency: 0.6, heatRate: 0.3, emissions: 0.1 },
      populationSize:               200,
      generations:                  500,
      mutationRate:                 0.02,
      crossoverRate:                0.85,
      convergenceTolerance:         1e-6,
      maxOptimisationIterations:    5000,
      constraints: {
        fuelFlowRate:     { type: 'box', min: 5,   max: 100,  units: 'kg/s', description: 'Fuel flow physical limit',   isSafetyConstraint: false },
        steamPressure:    { type: 'box', min: 50,  max: 300,  units: 'bar',  description: 'Steam pressure safety limit', isSafetyConstraint: true },
        steamTemperature: { type: 'box', min: 250, max: 600,  units: '°C',   description: 'Metallurgical temperature limit', isSafetyConstraint: true },
        turbineSpeed:     { type: 'box', min: 80,  max: 105,  units: '%',    description: 'Turbine over-speed protection', isSafetyConstraint: true },
        exhaustGasTemp:   { type: 'box', min: 100, max: 550,  units: '°C',   description: 'Stack emission temperature',   isSafetyConstraint: false },
        condenserVacuum:  { type: 'box', min: -1,  max: -0.7, units: 'bar',  description: 'Condenser vacuum bound',        isSafetyConstraint: false },
      },
      parameterBounds: {
        fuelFlowRate:          { min: 5,    max: 100,   initial: 50,   current: params.fuelFlowRate    || 50,   units: 'kg/s',           isActive: true },
        excessAirFactor:       { min: 1.02, max: 1.50,  initial: 1.15, current: params.excessAirFactor || 1.15, units: '-',              isActive: true },
        feedwaterFlow:         { min: 5,    max: 120,   initial: 60,   current: params.feedwaterFlow   || 60,   units: 'kg/s',           isActive: true },
        steamPressure:         { min: 50,   max: 300,   initial: 150,  current: params.steamPressure   || 150,  units: 'bar',            isActive: true },
        steamTemperature:      { min: 250,  max: 600,   initial: 450,  current: params.steamTemperature|| 450,  units: '°C',             isActive: true },
        turbineSpeed:          { min: 80,   max: 105,   initial: 100,  current: params.turbineSpeed    || 100,  units: '%',              isActive: true },
        pumpSpeed:             { min: 20,   max: 100,   initial: 80,   current: params.pumpSpeed       || 80,   units: '%',              isActive: true },
        mainSteamValveOpening: { min: 10,   max: 100,   initial: 85,   current: params.mainSteamValveOpening || 85, units: '%',          isActive: true },
        bypassValveOpening:    { min: 0,    max: 30,    initial: 5,    current: params.bypassValveOpening || 5,  units: '%',             isActive: false },
        coolingWaterFlow:      { min: 50,   max: 500,   initial: 200,  current: params.coolingWaterFlow || 200,  units: 'kg/s',          isActive: true },
        coolingWaterTemp:      { min: 10,   max: 35,    initial: 20,   current: params.coolingWaterTemp || 20,   units: '°C',            isActive: false },
      },
      boundaryConditions: {
        ambientTemperature: 25,      // °C
        ambientPressure:    1.01325, // bar (standard atmosphere)
        relativeHumidity:   0.60,    // fraction
        windSpeed:          3.0,     // m/s
        altitude:           100,     // m above sea level
      },
      loadConditions: {
        targetPowerOutput: data.optimized?.powerOutput || data.baseline?.powerOutput || 1000,
        loadFactor:        0.85,
        dispatchMode:      'base_load',
        rampRate:          10,        // MW/min
        minimumLoad:       200,       // kW
      },
      fuelComposition: {
        CH4: 0.92, C2H6: 0.04, C3H8: 0.02,
        CO2: 0.01, N2: 0.01,
      },
      operatingSetpoints: {
        steamPressureSetpoint:    params.steamPressure    || 150,
        steamTemperatureSetpoint: params.steamTemperature || 450,
        powerOutputSetpoint:      data.optimized?.powerOutput || data.baseline?.powerOutput || 1000,
        condenserPressure:        0.05,                   // bar absolute
        feedwaterTemperature:     240,                    // °C
      },
      assumedConstants: {
        gravity:             { value: 9.80665,  units: 'm/s²',  description: 'Standard gravity',                         source: 'NIST' },
        waterSpecificHeat:   { value: 4.186,    units: 'kJ/kg·K', description: 'Specific heat of liquid water at 25°C',  source: 'NIST REFPROP 10' },
        steamLatentHeat:     { value: 2257,     units: 'kJ/kg',  description: 'Latent heat of vaporisation at 100°C',    source: 'NIST' },
        airMolarMass:        { value: 0.028964, units: 'kg/mol', description: 'Dry air molar mass',                      source: 'NIST' },
        universalGasConst:   { value: 8.314462, units: 'J/mol·K', description: 'Universal gas constant',                 source: 'CODATA 2018' },
        generatorEfficiency: { value: 0.985,    units: '-',      description: 'Synchronous generator efficiency',        uncertainty: 0.002 },
        transformerEff:      { value: 0.998,    units: '-',      description: 'Step-up transformer efficiency',          uncertainty: 0.001 },
        fuelLHV:             { value: 50050,    units: 'kJ/kg',  description: 'Natural gas Lower Heating Value',         source: 'ASTM D3588' },
        fuelHHV:             { value: 55520,    units: 'kJ/kg',  description: 'Natural gas Higher Heating Value',        source: 'ASTM D3588' },
        co2PerKgFuel:        { value: 2.75,     units: 'kg/kg',  description: 'CO₂ emission factor for natural gas',     source: 'IPCC 2006' },
      },
    };
  }

  private extractSignals(data: RawInput): SignalInfo[] {
    const signals: SignalInfo[] = [];

    // ── 1. Time vector ──────────────────────────────────────────────────────
    if (data.history && data.history.length > 0) {
      signals.push({
        name: 'time', displayName: 'Simulation Time',
        values: data.history.map((h) => h.timestamp),
        units: 's', description: 'Simulation elapsed time',
        category: 'other',
        sourceBlock: 'clock', subsystem: 'global',
        isBaselineSignal: true, isOptimizedSignal: true,
      });
    }

    // ── 2. Per-results signals ──────────────────────────────────────────────
    const addResultSignals = (
      results: SimulationResults,
      hist: SimulationHistoryPoint[] | undefined,
      isBaseline: boolean,
    ) => {
      const prefix  = isBaseline ? 'baseline_' : 'optimized_';
      const label   = isBaseline ? 'Baseline'  : 'Optimised';

      const scalarOrHistory = <K extends keyof SimulationHistoryPoint>(
        key: K,
        fallback: number,
      ) => hist ? hist.map((h) => (h[key] as unknown as number) ?? fallback) : [fallback];

      signals.push({
        name: `${prefix}efficiency`,       displayName: `${label} Efficiency`,
        values: scalarOrHistory('efficiency', results.efficiency),
        units: '%', description: `${label} thermal efficiency (LHV basis)`,
        category: 'efficiency', sourceBlock: 'efficiency_calculator',
        isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
      });

      signals.push({
        name: `${prefix}power_output`,     displayName: `${label} Power Output`,
        values: scalarOrHistory('powerOutput', results.powerOutput),
        units: 'kW', description: `${label} gross electrical power output`,
        category: 'power', sourceBlock: 'turbine_generator',
        isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
      });

      signals.push({
        name: `${prefix}heat_rate`,        displayName: `${label} Heat Rate`,
        values: scalarOrHistory('heatRate', results.heatRate),
        units: 'BTU/kWh', description: `${label} heat rate (lower is better)`,
        category: 'efficiency', sourceBlock: 'heat_balance',
        isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
      });

      signals.push({
        name: `${prefix}fuel_consumption`, displayName: `${label} Fuel Consumption`,
        values: scalarOrHistory('fuelConsumption', results.fuelConsumption),
        units: 'kg/s', description: `${label} fuel mass flow rate`,
        category: 'flow', sourceBlock: 'fuel_system',
        isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
      });

      // Temperature signals (scalar only – no history mapping available)
      const temps: Array<[string, string, keyof typeof results.temperatures]> = [
        ['boiler_temperature',    'Boiler Temperature',      'boiler'],
        ['steam_temperature',     'Steam Temperature',       'steam'],
        ['condenser_temperature', 'Condenser Temperature',   'condenser'],
        ['exhaust_temperature',   'Exhaust Gas Temperature', 'exhaustGas'],
        ['cooling_water_temperature', 'Cooling Water Temperature', 'coolingWater'],
      ];
      temps.forEach(([suffix, dn, key]) => {
        const val = results.temperatures?.[key];
        if (val !== undefined) {
          signals.push({
            name: `${prefix}${suffix}`, displayName: `${label} ${dn}`,
            values: [val], units: '°C',
            description: `${label} ${dn.toLowerCase()}`,
            category: 'temperature', sourceBlock: key,
            isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
          });
        }
      });

      // Pressure signals
      const pressures: Array<[string, string, keyof typeof results.pressures]> = [
        ['boiler_pressure',    'Boiler Pressure',       'boiler'],
        ['steam_pressure',     'Steam Pressure',        'steam'],
        ['turbine_exit_pressure', 'Turbine Exit Pressure', 'turbineExit'],
        ['condenser_pressure', 'Condenser Pressure',    'condenserVacuum'],
      ];
      pressures.forEach(([suffix, dn, key]) => {
        const val = results.pressures?.[key];
        if (val !== undefined) {
          signals.push({
            name: `${prefix}${suffix}`, displayName: `${label} ${dn}`,
            values: [val], units: 'bar',
            description: `${label} ${dn.toLowerCase()}`,
            category: 'pressure', sourceBlock: key,
            isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
          });
        }
      });

      // Environmental signals
      const env = results.environmental;
      if (env) {
        const envSignals: Array<[string, string, keyof typeof env, string]> = [
          ['co2_emissions',      'CO₂ Emissions',       'co2Emissions',     'kg/hr'],
          ['nox_emissions',      'NOₓ Emissions',       'noxEmissions',     'kg/hr'],
          ['sox_emissions',      'SOₓ Emissions',       'soxEmissions',     'kg/hr'],
          ['particulate_matter', 'Particulate Matter',  'particulateMatter','kg/hr'],
          ['carbon_intensity',   'Carbon Intensity',    'carbonIntensity',  'kg/kWh'],
        ];
        envSignals.forEach(([suffix, dn, key, unit]) => {
          const val = env[key];
          if (val !== undefined) {
            signals.push({
              name: `${prefix}${suffix}`, displayName: `${label} ${dn}`,
              values: [val], units: unit,
              description: `${label} ${dn.toLowerCase()}`,
              category: 'emissions', sourceBlock: 'emissions_model',
              isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
            });
          }
        });
      }

      // Economic signals
      const econ = results.economics;
      if (econ) {
        const econSignals: Array<[string, string, keyof typeof econ, string]> = [
          ['fuel_cost',    'Fuel Cost',    'fuelCost', '$/hr'],
          ['revenue',      'Revenue',      'revenue',  '$/hr'],
          ['profit',       'Profit',       'profit',   '$/hr'],
        ];
        econSignals.forEach(([suffix, dn, key, unit]) => {
          const val = econ[key];
          if (val !== undefined) {
            signals.push({
              name: `${prefix}${suffix}`, displayName: `${label} ${dn}`,
              values: [val], units: unit,
              description: `${label} ${dn.toLowerCase()}`,
              category: 'economic', sourceBlock: 'economic_model',
              isBaselineSignal: isBaseline, isOptimizedSignal: !isBaseline,
            });
          }
        });
      }
    };

    if (data.baseline)  addResultSignals(data.baseline,  data.history, true);
    if (data.optimized) addResultSignals(data.optimized, data.history, false);

    return signals;
  }

  private buildSummary(
    data: RawInput,
    signals: SignalInfo[],
    baseline?: PerformanceMetrics,
    optimized?: PerformanceMetrics,
    comparison?: Record<string, ComparisonMetrics>,
  ): ExportSummary {
    const results = optimized || baseline;
    const topImprovements: string[] = [];
    const topDegradations: string[] = [];

    if (comparison) {
      const sorted = Object.entries(comparison)
        .filter(([, c]) => c.significance === 'significant')
        .sort((a, b) => Math.abs(b[1].percentageChange) - Math.abs(a[1].percentageChange));

      sorted.forEach(([key, c]) => {
        const label = `${key}: ${c.percentageChange.toFixed(2)}% (${c.baselineValue.toFixed(3)} → ${c.optimizedValue.toFixed(3)} ${c.units})`;
        if (c.improvement === 'positive') topImprovements.push(label);
        if (c.improvement === 'negative') topDegradations.push(label);
      });
    }

    const warnings: string[] = [];
    if (!data.baseline && !data.optimized) warnings.push('No simulation results available.');
    if (signals.length < 5) warnings.push('Fewer than 5 signals extracted – check data completeness.');
    if (topDegradations.length > 0) warnings.push(`${topDegradations.length} metric(s) degraded after optimisation.`);

    return {
      description: `Power plant simulation ${data.optimized ? 'optimisation comparison' : 'baseline characterisation'} results`,
      signalsCount: signals.length,
      metricsCount: Object.keys(comparison || {}).length,
      keyResults: {
        efficiency:  results?.averageEfficiency ?? null,
        powerOutput: results?.grossPowerOutput  ?? null,
        heatRate:    results?.heatRate          ?? null,
        co2Intensity: results?.co2Intensity     ?? null,
        profit:      results?.profit            ?? null,
      },
      bestParameterSet:  data.optimizedParams,
      mainImprovement:   topImprovements[0] || 'No significant improvement detected',
      topImprovements:   topImprovements.slice(0, 5),
      topDegradations:   topDegradations.slice(0, 5),
      notes:   ['All thermal values are on LHV basis.', 'Economic figures use spot natural gas prices.'],
      warnings,
      errors:  [],
    };
  }
}

// ============================================================================
// SECTION 4 – FORMAT WRITERS
// ============================================================================

class FormatWriters {

  // ── JSON ──────────────────────────────────────────────────────────────────

  static writeJSON(data: ExportData, filename: string, options: ExportOptions): string {
    const indent = options.jsonPrettyPrint !== false ? (options.jsonIndent ?? 2) : 0;
    const json   = JSON.stringify(data, null, indent);
    const blob   = new Blob([json], { type: 'application/json' });
    saveAs(blob, filename);
    return filename;
  }

  // ── CSV ───────────────────────────────────────────────────────────────────

  static writeCSV(data: ExportData, prefix: string, timestamp: string, options: ExportOptions): string[] {
    const sep  = options.csvSeparator ?? ',';
    const files: string[] = [];

    // File 1: Metadata + configuration + metrics (human-readable summary)
    const summaryCSV = FormatWriters.buildSummaryCSV(data, sep);
    files.push(FormatWriters.saveBlob(summaryCSV, `${prefix}_summary_${timestamp}.csv`, 'text/csv'));

    // File 2: Raw signals (wide format – one column per signal)
    if (data.rawSignals.length > 0) {
      const signalsCSV = FormatWriters.buildSignalsCSV(data.rawSignals, sep);
      files.push(FormatWriters.saveBlob(signalsCSV, `${prefix}_signals_${timestamp}.csv`, 'text/csv'));
    }

    // File 3: Signal statistics
    const statsCSV = FormatWriters.buildSignalStatsCSV(data.rawSignals, sep);
    files.push(FormatWriters.saveBlob(statsCSV, `${prefix}_signal_stats_${timestamp}.csv`, 'text/csv'));

    // File 4: Comparison table
    if (data.comparison) {
      const compCSV = FormatWriters.buildComparisonCSV(data.comparison, sep);
      files.push(FormatWriters.saveBlob(compCSV, `${prefix}_comparison_${timestamp}.csv`, 'text/csv'));
    }

    // File 5: Validation table
    if (data.validation) {
      const valCSV = FormatWriters.buildValidationCSV(data.validation, sep);
      files.push(FormatWriters.saveBlob(valCSV, `${prefix}_validation_${timestamp}.csv`, 'text/csv'));
    }

    return files;
  }

  private static buildSummaryCSV(data: ExportData, sep: string): string {
    const row = (...cells: (string | number)[]) => cells.map(c => `"${c}"`).join(sep) + '\n';
    let csv = '';

    // ── Metadata ──
    csv += `=== SIMULATION EXPORT METADATA ===${'\n'}`;
    csv += row('Property', 'Value');
    csv += row('Project Name',     data.metadata.projectName);
    csv += row('Project ID',       data.metadata.projectId ?? '');
    csv += row('Model Name',       data.metadata.modelName);
    csv += row('Model Revision',   data.metadata.modelRevision);
    csv += row('Export Timestamp', data.metadata.exportTimestamp);
    csv += row('Operating Mode',   data.metadata.operatingMode);
    csv += row('Solver Type',      data.metadata.solverType);
    csv += row('Solver Step Size', `${data.metadata.solverStepSize} s`);
    csv += row('Abs. Tolerance',   data.metadata.absoluteTolerance ?? '');
    csv += row('Rel. Tolerance',   data.metadata.relativeTolerance ?? '');
    csv += '\n';

    // ── Plant configuration ──
    const cfg = data.modelConfiguration.plantConfiguration as any;
    csv += `=== PLANT CONFIGURATION ===${'\n'}`;
    csv += row('Parameter', 'Value', 'Units', 'Description');
    const cfgRows: [string, string, string][] = [
      ['Fuel Flow Rate',        `${cfg.fuelFlowRate   ?? 'N/A'}`, 'kg/s'],
      ['Excess Air Factor',     `${cfg.excessAirFactor ?? 'N/A'}`, '-'],
      ['Feedwater Flow',        `${cfg.feedwaterFlow   ?? 'N/A'}`, 'kg/s'],
      ['Steam Pressure',        `${cfg.steamPressure   ?? 'N/A'}`, 'bar'],
      ['Steam Temperature',     `${cfg.steamTemperature ?? 'N/A'}`, '°C'],
      ['Turbine Speed',         `${cfg.turbineSpeed    ?? 'N/A'}`, '%'],
      ['Pump Speed',            `${cfg.pumpSpeed       ?? 'N/A'}`, '%'],
      ['Main Steam Valve',      `${cfg.mainSteamValveOpening ?? 'N/A'}`, '%'],
      ['Bypass Valve',          `${cfg.bypassValveOpening    ?? 'N/A'}`, '%'],
      ['Cooling Water Flow',    `${cfg.coolingWaterFlow ?? 'N/A'}`, 'kg/s'],
      ['Cooling Water Temp',    `${cfg.coolingWaterTemp ?? 'N/A'}`, '°C'],
    ];
    cfgRows.forEach(([name, val, unit]) => { csv += row(name, val, unit, ''); });
    csv += '\n';

    // ── Performance metrics ──
    csv += `=== PERFORMANCE METRICS ===${'\n'}`;
    csv += row('Metric', 'Baseline', 'Optimised', 'Units', 'Δ Absolute', 'Δ %', 'Status');

    const mRows: Array<[string, keyof PerformanceMetrics, string]> = [
      ['Efficiency (avg)',            'averageEfficiency',      '%'],
      ['Efficiency (Carnot)',         'carnot_efficiency',      '%'],
      ['Heat Rate',                   'heatRate',               'BTU/kWh'],
      ['Gross Power Output',          'grossPowerOutput',       'kW'],
      ['Fuel Consumption',            'fuelConsumption',        'kg/s'],
      ['Specific Fuel Consumption',   'specificFuelConsumption','kg/kWh'],
      ['CO₂ Intensity',               'co2Intensity',           'kg/kWh'],
      ['CO₂ Emissions',               'co2Emissions',           'kg/hr'],
      ['NOₓ Emissions',               'noxEmissions',           'kg/hr'],
      ['SOₓ Emissions',               'soxEmissions',           'kg/hr'],
      ['Particulate Matter',          'particulateMatter',      'kg/hr'],
      ['Operating Cost',              'operatingCost',          '$/hr'],
      ['Revenue',                     'revenue',                '$/hr'],
      ['Profit',                      'profit',                 '$/hr'],
    ];
    mRows.forEach(([label, key, unit]) => {
      const b   = data.baselineResults?.[key];
      const o   = data.optimizedResults?.[key];
      const cmp = data.comparison?.[key];
      csv += row(
        label,
        b !== undefined ? (b as number).toFixed(4) : 'N/A',
        o !== undefined ? (o as number).toFixed(4) : 'N/A',
        unit,
        cmp?.absoluteDifference.toFixed(4) ?? 'N/A',
        cmp ? `${cmp.percentageChange.toFixed(2)}%` : 'N/A',
        cmp?.improvement === 'positive' ? '✓ Improved' :
        cmp?.improvement === 'negative' ? '✗ Degraded' : '→ Neutral',
      );
    });
    csv += '\n';

    // ── Summary ──
    csv += `=== EXPORT SUMMARY ===${'\n'}`;
    csv += row('Total Signals', data.summary.signalsCount);
    csv += row('Total Metrics', data.summary.metricsCount);
    csv += row('Main Improvement', data.summary.mainImprovement ?? '');
    csv += row('Validation Status', data.validation?.validationStatus ?? 'Not Performed');
    csv += row('Warnings', data.summary.warnings.join(' | ') || 'None');

    return csv;
  }

  private static buildSignalsCSV(signals: SignalInfo[], sep: string): string {
    const maxLen = Math.max(...signals.map((s) => s.values.length));
    const header = signals.map((s) => `"${s.displayName} (${s.units})"`).join(sep);
    const rows = [header];
    for (let i = 0; i < maxLen; i++) {
      rows.push(signals.map((s) => s.values[i] ?? '').join(sep));
    }
    return rows.join('\n');
  }

  private static buildSignalStatsCSV(signals: SignalInfo[], sep: string): string {
    const row = (...cells: (string | number)[]) => cells.join(sep) + '\n';
    let csv = row('Signal', 'Units', 'Category', 'Mean', 'StdDev', 'Min', 'Max', 'Range', 'RMS', 'Integral', 'Initial', 'Final', 'Settling Time (s)');
    signals.forEach((s) => {
      const st = s.statistics;
      csv += row(
        `"${s.displayName}"`, s.units, s.category,
        st?.mean          ?? '', st?.stdDev       ?? '', st?.min       ?? '',
        st?.max           ?? '', st?.range        ?? '', st?.rms       ?? '',
        st?.integral      ?? '', st?.initialValue ?? '', st?.finalValue ?? '',
        st?.settlingTime  ?? '',
      );
    });
    return csv;
  }

  private static buildComparisonCSV(comparison: Record<string, ComparisonMetrics>, sep: string): string {
    const row = (...cells: (string | number)[]) => cells.join(sep) + '\n';
    let csv = row('Metric', 'Units', 'Baseline', 'Optimised', 'Δ Absolute', 'Δ %', 'Significance', 'Direction');
    Object.values(comparison).forEach((c) => {
      csv += row(
        `"${c.metricName}"`, c.units,
        c.baselineValue.toFixed(6),
        c.optimizedValue.toFixed(6),
        c.absoluteDifference.toFixed(6),
        `${c.percentageChange.toFixed(4)}%`,
        c.significance,
        c.improvement,
      );
    });
    return csv;
  }

  private static buildValidationCSV(val: ValidationData, sep: string): string {
    const row = (...cells: (string | number)[]) => cells.join(sep) + '\n';
    let csv = row('Metric', 'Theoretical', 'Simulated', 'Absolute Error', 'Relative Error (%)', 'Status');
    Object.entries(val.theoreticalValues).forEach(([key, theo]) => {
      const sim  = val.simulatedValues[key];
      const err  = val.errorValues[key];
      const rel  = val.relativeErrors[key];
      csv += row(key, theo, sim ?? 'N/A', err?.toFixed(6) ?? 'N/A', rel?.toFixed(4) ?? 'N/A', '');
    });
    csv += '\n';
    csv += row('MAE', val.modelAccuracyMetrics.meanAbsoluteError);
    csv += row('RMSE', val.modelAccuracyMetrics.rootMeanSquaredError);
    csv += row('R²', val.modelAccuracyMetrics.rSquared);
    csv += row('Max Absolute Error', val.modelAccuracyMetrics.maxAbsoluteError);
    csv += row('Overall Accuracy (%)', val.modelAccuracyMetrics.overallAccuracy);
    csv += row('Validation Status', val.validationStatus);
    return csv;
  }

  private static saveBlob(content: string, filename: string, mimeType: string): string {
    saveAs(new Blob([content], { type: mimeType }), filename);
    return filename;
  }

  // ── Excel ─────────────────────────────────────────────────────────────────

  static writeExcel(data: ExportData, filename: string): string {
    const wb = XLSX.utils.book_new();

    const addSheet = (name: string, aoa: (string | number)[][]) => {
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      // Auto-width
      const colWidths = aoa[0]?.map((_, ci) =>
        Math.min(60, Math.max(10, ...aoa.map((r) => String(r[ci] ?? '').length + 2))),
      );
      ws['!cols'] = colWidths?.map((w) => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, ws, name);
    };

    // Sheet 1: Metadata
    addSheet('Metadata', [
      ['Property', 'Value'],
      ['Project Name',     data.metadata.projectName],
      ['Project ID',       data.metadata.projectId ?? ''],
      ['Model Name',       data.metadata.modelName],
      ['Model Revision',   data.metadata.modelRevision],
      ['Export Timestamp', data.metadata.exportTimestamp],
      ['Operating Mode',   data.metadata.operatingMode],
      ['Solver Type',      data.metadata.solverType],
      ['Solver Step Size', `${data.metadata.solverStepSize} s`],
      ['Abs. Tolerance',   data.metadata.absoluteTolerance ?? ''],
      ['Rel. Tolerance',   data.metadata.relativeTolerance ?? ''],
      ['Author',           data.metadata.author ?? ''],
      ['Tags',             (data.metadata.tags ?? []).join(', ')],
    ]);

    // Sheet 2: Configuration
    const cfg = data.modelConfiguration.plantConfiguration as any;
    addSheet('Configuration', [
      ['Parameter', 'Value', 'Units', 'Min Bound', 'Max Bound', 'Active'],
      ...Object.entries(data.modelConfiguration.parameterBounds).map(([key, b]) => [
        key, cfg[key] ?? b.current, b.units, b.min, b.max, b.isActive ? 'Yes' : 'No',
      ]),
    ]);

    // Sheet 3: Performance Metrics
    const perfRows: (string | number)[][] = [
      ['Metric', 'Baseline', 'Optimised', 'Units', 'Δ Absolute', 'Δ %', 'Significance', 'Direction'],
    ];
    const mKeys: Array<[string, keyof PerformanceMetrics, string]> = [
      ['Avg Efficiency', 'averageEfficiency', '%'],
      ['Carnot Efficiency', 'carnot_efficiency', '%'],
      ['Heat Rate', 'heatRate', 'BTU/kWh'],
      ['Gross Power', 'grossPowerOutput', 'kW'],
      ['Fuel Consumption', 'fuelConsumption', 'kg/s'],
      ['Specific Fuel Consumption', 'specificFuelConsumption', 'kg/kWh'],
      ['CO₂ Intensity', 'co2Intensity', 'kg/kWh'],
      ['CO₂ Emissions', 'co2Emissions', 'kg/hr'],
      ['NOₓ Emissions', 'noxEmissions', 'kg/hr'],
      ['SOₓ Emissions', 'soxEmissions', 'kg/hr'],
      ['Particulate Matter', 'particulateMatter', 'kg/hr'],
      ['Operating Cost', 'operatingCost', '$/hr'],
      ['Revenue', 'revenue', '$/hr'],
      ['Profit', 'profit', '$/hr'],
    ];
    mKeys.forEach(([label, key, unit]) => {
      const b   = data.baselineResults?.[key];
      const o   = data.optimizedResults?.[key];
      const cmp = data.comparison?.[key];
      perfRows.push([
        label,
        b !== undefined ? (b as number) : 'N/A',
        o !== undefined ? (o as number) : 'N/A',
        unit,
        cmp?.absoluteDifference ?? 'N/A',
        cmp ? `${cmp.percentageChange.toFixed(2)}%` : 'N/A',
        cmp?.significance ?? 'N/A',
        cmp?.improvement  ?? 'N/A',
      ]);
    });
    addSheet('Performance', perfRows);

    // Sheet 4: System State
    const B = data.rawSimulationData?.baseline;
    const O = data.rawSimulationData?.optimized;
    addSheet('System State', [
      ['Parameter', 'Baseline', 'Optimised', 'Units'],
      ['Boiler Temperature',    B?.temperatures?.boiler     ?? 'N/A', O?.temperatures?.boiler     ?? 'N/A', '°C'],
      ['Steam Temperature',     B?.temperatures?.steam      ?? 'N/A', O?.temperatures?.steam      ?? 'N/A', '°C'],
      ['Condenser Temperature', B?.temperatures?.condenser  ?? 'N/A', O?.temperatures?.condenser  ?? 'N/A', '°C'],
      ['Exhaust Gas Temperature', B?.temperatures?.exhaustGas ?? 'N/A', O?.temperatures?.exhaustGas ?? 'N/A', '°C'],
      ['Cooling Water Temperature', B?.temperatures?.coolingWater ?? 'N/A', O?.temperatures?.coolingWater ?? 'N/A', '°C'],
      ['Boiler Pressure',       B?.pressures?.boiler        ?? 'N/A', O?.pressures?.boiler        ?? 'N/A', 'bar'],
      ['Steam Pressure',        B?.pressures?.steam         ?? 'N/A', O?.pressures?.steam         ?? 'N/A', 'bar'],
      ['Turbine Exit Pressure', B?.pressures?.turbineExit   ?? 'N/A', O?.pressures?.turbineExit   ?? 'N/A', 'bar'],
      ['Condenser Vacuum',      B?.pressures?.condenserVacuum ?? 'N/A', O?.pressures?.condenserVacuum ?? 'N/A', 'bar'],
    ]);

    // Sheet 5: Environmental
    addSheet('Environmental', [
      ['Metric', 'Baseline', 'Optimised', 'Units', 'Δ %', 'Trend'],
      ['CO₂ Emissions',    B?.environmental?.co2Emissions    ?? 'N/A', O?.environmental?.co2Emissions    ?? 'N/A', 'kg/hr', data.comparison?.co2Emissions?.percentageChange?.toFixed(2) ?? 'N/A', data.comparison?.co2Emissions?.improvement ?? 'N/A'],
      ['NOₓ Emissions',    B?.environmental?.noxEmissions    ?? 'N/A', O?.environmental?.noxEmissions    ?? 'N/A', 'kg/hr', data.comparison?.noxEmissions?.percentageChange?.toFixed(2) ?? 'N/A', data.comparison?.noxEmissions?.improvement ?? 'N/A'],
      ['SOₓ Emissions',    B?.environmental?.soxEmissions    ?? 'N/A', O?.environmental?.soxEmissions    ?? 'N/A', 'kg/hr', data.comparison?.soxEmissions?.percentageChange?.toFixed(2) ?? 'N/A', data.comparison?.soxEmissions?.improvement ?? 'N/A'],
      ['Particulate Matter', B?.environmental?.particulateMatter ?? 'N/A', O?.environmental?.particulateMatter ?? 'N/A', 'kg/hr', data.comparison?.particulateMatter?.percentageChange?.toFixed(2) ?? 'N/A', data.comparison?.particulateMatter?.improvement ?? 'N/A'],
      ['Carbon Intensity', B?.environmental?.carbonIntensity ?? 'N/A', O?.environmental?.carbonIntensity ?? 'N/A', 'kg/kWh', data.comparison?.co2Intensity?.percentageChange?.toFixed(2) ?? 'N/A', data.comparison?.co2Intensity?.improvement ?? 'N/A'],
    ]);

    // Sheet 6: Comparison
    if (data.comparison) {
      addSheet('Comparison', [
        ['Metric', 'Units', 'Baseline', 'Optimised', 'Δ Absolute', 'Δ %', 'Significance', 'Direction'],
        ...Object.values(data.comparison).map((c) => [
          c.metricName, c.units,
          c.baselineValue, c.optimizedValue,
          c.absoluteDifference,
          `${c.percentageChange.toFixed(2)}%`,
          c.significance, c.improvement,
        ]),
      ]);
    }

    // Sheet 7: Signal Statistics
    addSheet('Signal Statistics', [
      ['Signal', 'Units', 'Category', 'Mean', 'Std Dev', 'Min', 'Max', 'Range', 'RMS', 'Initial', 'Final', 'Settling Time (s)'],
      ...data.rawSignals.map((s) => [
        s.displayName, s.units, s.category,
        s.statistics?.mean          ?? '',
        s.statistics?.stdDev        ?? '',
        s.statistics?.min           ?? '',
        s.statistics?.max           ?? '',
        s.statistics?.range         ?? '',
        s.statistics?.rms           ?? '',
        s.statistics?.initialValue  ?? '',
        s.statistics?.finalValue    ?? '',
        s.statistics?.settlingTime  ?? '',
      ]),
    ]);

    // Sheet 8: Raw Signals (wide format)
    if (data.rawSignals.length > 0) {
      const maxLen = Math.max(...data.rawSignals.map((s) => s.values.length));
      const header = data.rawSignals.map((s) => `${s.displayName} (${s.units})`);
      const signalRows: (string | number)[][] = [header];
      for (let i = 0; i < maxLen; i++) {
        signalRows.push(data.rawSignals.map((s) => s.values[i] ?? ''));
      }
      addSheet('Raw Signals', signalRows);
    }

    // Sheet 9: Validation
    if (data.validation) {
      const v = data.validation;
      addSheet('Validation', [
        ['Metric', 'Theoretical', 'Simulated', 'Error', 'Relative Error (%)', 'Notes'],
        ...Object.entries(v.theoreticalValues).map(([key, theo]) => [
          key, theo,
          v.simulatedValues[key]  ?? 'N/A',
          v.errorValues[key]?.toFixed(6) ?? 'N/A',
          v.relativeErrors[key]?.toFixed(4) ?? 'N/A',
          '',
        ]),
        [],
        ['Accuracy Metric', 'Value'],
        ['MAE',              v.modelAccuracyMetrics.meanAbsoluteError],
        ['RMSE',             v.modelAccuracyMetrics.rootMeanSquaredError],
        ['R²',               v.modelAccuracyMetrics.rSquared],
        ['Max Abs Error',    v.modelAccuracyMetrics.maxAbsoluteError],
        ['Overall Accuracy', `${v.modelAccuracyMetrics.overallAccuracy} %`],
        ['Status',           v.validationStatus],
      ]);
    }

    // Sheet 10: Constants
    addSheet('Constants', [
      ['Name', 'Value', 'Units', 'Description', 'Source', 'Uncertainty'],
      ...Object.entries(data.modelConfiguration.assumedConstants).map(([k, c]) => [
        k, c.value, c.units, c.description, c.source ?? '', c.uncertainty ?? '',
      ]),
    ]);

    // Sheet 11: Summary
    addSheet('Summary', [
      ['Item', 'Value'],
      ['Description',      data.summary.description],
      ['Total Signals',    data.summary.signalsCount],
      ['Total Metrics',    data.summary.metricsCount],
      ['Main Improvement', data.summary.mainImprovement ?? ''],
      ['Validation Status', data.validation?.validationStatus ?? 'Not Performed'],
      ['Export Timestamp', data.metadata.exportTimestamp],
      [],
      ['Top Improvements'],
      ...data.summary.topImprovements.map((s) => [s]),
      [],
      ['Top Degradations'],
      ...data.summary.topDegradations.map((s) => [s]),
      [],
      ['Notes'],
      ...data.summary.notes.map((s) => [s]),
      [],
      ['Warnings'],
      ...data.summary.warnings.map((s) => [s]),
    ]);

    XLSX.writeFile(wb, filename);
    return filename;
  }

  // ── MATLAB .m script ──────────────────────────────────────────────────────

  static writeMATLAB(data: ExportData, filename: string): string {
    const now = data.metadata.exportTimestamp;

    const signalDecls = data.rawSignals.map((s) => {
      const varName = s.name.replace(/[^a-zA-Z0-9_]/g, '_');
      return `${varName} = [${s.values.join(', ')}]; % ${s.displayName} [${s.units}]`;
    }).join('\n');

    const bFields = data.baselineResults
      ? Object.entries(data.baselineResults)
          .filter(([, v]) => typeof v === 'number')
          .map(([k, v]) => `  baseline.${k} = ${v};`)
          .join('\n')
      : '  % no baseline results';

    const oFields = data.optimizedResults
      ? Object.entries(data.optimizedResults)
          .filter(([, v]) => typeof v === 'number')
          .map(([k, v]) => `  optimised.${k} = ${v};`)
          .join('\n')
      : '  % no optimised results';

    const script = `%% ===================================================================
%% ${data.metadata.projectName} – Simulation Export Script
%% Generated: ${now}
%% Model:     ${data.metadata.modelName}  (revision ${data.metadata.modelRevision})
%% Mode:      ${data.metadata.operatingMode}
%% ===================================================================

%% ---------- 1. Metadata ----------
metadata.projectName     = '${data.metadata.projectName}';
metadata.modelName       = '${data.metadata.modelName}';
metadata.exportTimestamp = '${now}';
metadata.operatingMode   = '${data.metadata.operatingMode}';
metadata.solverType      = '${data.metadata.solverType}';
metadata.stepSize        = ${data.metadata.solverStepSize};

%% ---------- 2. Signals ----------
${signalDecls}

%% ---------- 3. Baseline performance ----------
baseline = struct();
${bFields}

%% ---------- 4. Optimised performance ----------
optimised = struct();
${oFields}

%% ---------- 5. Comparison ----------
if isfield(baseline, 'averageEfficiency') && isfield(optimised, 'averageEfficiency')
  comp.efficiency.delta_abs = optimised.averageEfficiency - baseline.averageEfficiency;
  comp.efficiency.delta_pct = comp.efficiency.delta_abs / baseline.averageEfficiency * 100;
  comp.heatRate.delta_abs   = optimised.heatRate - baseline.heatRate;
  comp.heatRate.delta_pct   = comp.heatRate.delta_abs / baseline.heatRate * 100;
  comp.powerOutput.delta_abs = optimised.grossPowerOutput - baseline.grossPowerOutput;
  comp.powerOutput.delta_pct = comp.powerOutput.delta_abs / baseline.grossPowerOutput * 100;
end

%% ---------- 6. Plots ----------
figure('Name', '${data.metadata.projectName} – Performance Comparison', 'NumberTitle', 'off');

metrics     = {'Efficiency (%)','Heat Rate (BTU/kWh)','Power (kW)','Fuel (kg/s)'};
base_vals   = [baseline.averageEfficiency, baseline.heatRate, baseline.grossPowerOutput, baseline.fuelConsumption];
opt_vals    = [optimised.averageEfficiency, optimised.heatRate, optimised.grossPowerOutput, optimised.fuelConsumption];

for k = 1:4
  subplot(2,2,k);
  b = bar([base_vals(k), opt_vals(k)]);
  b.FaceColor = 'flat';
  b.CData     = [0.2 0.6 0.8; 0.1 0.75 0.4];
  title(metrics{k}, 'FontWeight', 'bold');
  xticklabels({'Baseline','Optimised'});
  grid on;
end
sgtitle('${data.metadata.projectName} – Optimisation Comparison');

%% ---------- 7. Time-series (if available) ----------
${data.rawSignals.some((s) => s.values.length > 1) ? `
time_sig = time; % adjust variable name if needed
figure('Name', 'Time Series', 'NumberTitle', 'off');
subplot(3,1,1); plot(time_sig, baseline_efficiency, 'b-', time_sig, optimized_efficiency, 'r--'); legend('Baseline','Optimised'); title('Efficiency (%)'); grid on;
subplot(3,1,2); plot(time_sig, baseline_power_output,'b-', time_sig, optimized_power_output,'r--'); legend('Baseline','Optimised'); title('Power Output (kW)'); grid on;
subplot(3,1,3); plot(time_sig, baseline_heat_rate,   'b-', time_sig, optimized_heat_rate,   'r--'); legend('Baseline','Optimised'); title('Heat Rate (BTU/kWh)'); grid on;
` : '% No time-series data available.'}

disp('=== Export loaded successfully ===');
fprintf('Project: %s\\n', metadata.projectName);
fprintf('Mode:    %s\\n', metadata.operatingMode);
`;

    saveAs(new Blob([script], { type: 'text/plain' }), filename);
    return filename;
  }

  // ── Text / PDF summary ────────────────────────────────────────────────────

  static writeTextSummary(data: ExportData, filename: string): string {
    const hr  = (char = '─', len = 72) => char.repeat(len);
    const h1  = (t: string) => `\n${hr('═')}\n  ${t.toUpperCase()}\n${hr('═')}\n`;
    const h2  = (t: string) => `\n${hr()}\n  ${t}\n${hr()}\n`;
    const kv  = (k: string, v: string | number | undefined) =>
      `  ${k.padEnd(34)} ${v ?? 'N/A'}`;

    let out = '';
    out += h1(`${data.metadata.projectName} – Simulation Export Report`);
    out += kv('Generated:', data.metadata.exportTimestamp) + '\n';
    out += kv('Model:', `${data.metadata.modelName} (rev. ${data.metadata.modelRevision})`) + '\n';
    out += kv('Operating Mode:', data.metadata.operatingMode) + '\n';
    out += kv('Solver:', `${data.metadata.solverType}, Δt = ${data.metadata.solverStepSize} s`) + '\n';

    out += h2('1. Key Results');
    Object.entries(data.summary.keyResults).forEach(([k, v]) => {
      out += kv(k + ':', String(v ?? 'N/A')) + '\n';
    });

    if (data.comparison) {
      out += h2('2. Comparison Summary (Optimised vs Baseline)');
      out += `  ${'Metric'.padEnd(30)} ${'Baseline'.padStart(12)} ${'Optimised'.padStart(12)} ${'Δ %'.padStart(10)} ${'Status'.padStart(12)}\n`;
      out += '  ' + hr('-', 68) + '\n';
      Object.values(data.comparison)
        .sort((a, b) => Math.abs(b.percentageChange) - Math.abs(a.percentageChange))
        .forEach((c) => {
          const pct = `${c.percentageChange.toFixed(2)}%`;
          const tag = c.improvement === 'positive' ? '✓ Improved' :
                      c.improvement === 'negative' ? '✗ Degraded' : '→ Neutral';
          out += `  ${c.metricName.padEnd(30)} ${String(c.baselineValue.toFixed(4)).padStart(12)} ${String(c.optimizedValue.toFixed(4)).padStart(12)} ${pct.padStart(10)} ${tag.padStart(12)}\n`;
        });
    }

    out += h2('3. Signals Exported');
    out += kv('Total count:', data.summary.signalsCount) + '\n\n';
    data.rawSignals.forEach((s) => {
      const st = s.statistics;
      out += `  [${s.category.padEnd(12)}]  ${s.displayName.padEnd(36)} μ=${st?.mean?.toFixed(4) ?? 'N/A'}  σ=${st?.stdDev?.toFixed(4) ?? 'N/A'}  [${s.units}]\n`;
    });

    if (data.validation) {
      out += h2('4. Validation Results');
      const v = data.validation;
      out += kv('Status:', v.validationStatus.toUpperCase()) + '\n';
      out += kv('MAE:', v.modelAccuracyMetrics.meanAbsoluteError) + '\n';
      out += kv('RMSE:', v.modelAccuracyMetrics.rootMeanSquaredError) + '\n';
      out += kv('R²:', v.modelAccuracyMetrics.rSquared) + '\n';
      out += kv('Overall Accuracy:', `${v.modelAccuracyMetrics.overallAccuracy} %`) + '\n';
    }

    out += h2('5. Top Improvements');
    (data.summary.topImprovements.length > 0 ? data.summary.topImprovements : ['None detected'])
      .forEach((s) => { out += `  • ${s}\n`; });

    out += h2('6. Warnings & Notes');
    [...data.summary.warnings, ...data.summary.notes].forEach((s) => { out += `  ⚠  ${s}\n`; });
    if (data.summary.warnings.length === 0 && data.summary.notes.length === 0) out += '  None.\n';

    out += `\n${hr('═')}\n  End of Report — Generated by Turbine Digital Twin Simulation System\n${hr('═')}\n`;

    saveAs(new Blob([out], { type: 'text/plain' }), filename);
    return filename;
  }

  // ── SVG plot ──────────────────────────────────────────────────────────────

  static writeSVG(data: ExportData, filename: string, options: ExportOptions): string {
    const W = options.svgWidth  ?? 900;
    const H = options.svgHeight ?? 600;

    // Build a simple multi-panel bar chart for key comparison metrics
    const metrics = Object.values(data.comparison ?? {})
      .filter((c) => c.significance === 'significant')
      .slice(0, 6);

    const panelW = W / Math.max(metrics.length, 1);
    const maxVal = Math.max(...metrics.flatMap((m) => [Math.abs(m.baselineValue), Math.abs(m.optimizedValue)]), 1);

    const barHeight = (v: number) => Math.round((Math.abs(v) / maxVal) * (H * 0.5));
    const colour    = (imp: ImprovementDirection) =>
      imp === 'positive' ? '#22c55e' : imp === 'negative' ? '#ef4444' : '#94a3b8';

    const bars = metrics.map((m, i) => {
      const x   = i * panelW;
      const bH  = barHeight(m.baselineValue);
      const oH  = barHeight(m.optimizedValue);
      const barW = panelW * 0.35;
      return `
  <!-- ${m.metricName} -->
  <rect x="${x + panelW * 0.05}" y="${H * 0.75 - bH}" width="${barW}" height="${bH}" fill="#3b82f6" opacity="0.85"/>
  <rect x="${x + panelW * 0.55}" y="${H * 0.75 - oH}" width="${barW}" height="${oH}" fill="${colour(m.improvement)}" opacity="0.85"/>
  <text x="${x + panelW / 2}" y="${H * 0.82}" text-anchor="middle" font-size="9" fill="#334155">${m.metricName}</text>
  <text x="${x + panelW / 2}" y="${H * 0.88}" text-anchor="middle" font-size="8" fill="${colour(m.improvement)}">${m.percentageChange.toFixed(1)}%</text>
`;
    }).join('');

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#f8fafc"/>
  <!-- Title -->
  <text x="${W / 2}" y="28" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">${data.metadata.projectName} – Performance Comparison</text>
  <text x="${W / 2}" y="46" text-anchor="middle" font-size="10" fill="#64748b">${data.metadata.exportTimestamp}</text>
  <!-- Legend -->
  <rect x="30" y="60" width="14" height="10" fill="#3b82f6"/>
  <text x="48" y="70" font-size="10" fill="#475569">Baseline</text>
  <rect x="110" y="60" width="14" height="10" fill="#22c55e"/>
  <text x="128" y="70" font-size="10" fill="#475569">Optimised (improved)</text>
  <rect x="260" y="60" width="14" height="10" fill="#ef4444"/>
  <text x="278" y="70" font-size="10" fill="#475569">Optimised (degraded)</text>
  <!-- Axes -->
  <line x1="20" y1="${H * 0.75}" x2="${W - 20}" y2="${H * 0.75}" stroke="#cbd5e1" stroke-width="1.5"/>
  <!-- Bars -->
  ${bars}
  <!-- Summary -->
  <text x="${W / 2}" y="${H - 20}" text-anchor="middle" font-size="9" fill="#94a3b8">
    Signals: ${data.summary.signalsCount}  |  Metrics: ${data.summary.metricsCount}  |  Validation: ${data.validation?.validationStatus ?? 'N/A'}
  </text>
</svg>`;

    saveAs(new Blob([svg], { type: 'image/svg+xml' }), filename);
    return filename;
  }
}

// ============================================================================
// SECTION 5 – MAIN ORCHESTRATOR
// ============================================================================

export class SimulationExporter {

  private readonly defaultOptions: Required<Omit<ExportOptions, 'outputDirectory' | 'filenamePrefix' | 'signalFilter' | 'metricsFilter'>> = {
    formats:              ['json', 'csv', 'excel'],
    includePlots:         true,
    includeRawData:       true,
    includeValidation:    true,
    includeSensitivity:   false,
    overwrite:            false,
    version:              '2.0.0',
    csvSeparator:         ',',
    excelStyled:          true,
    jsonPrettyPrint:      true,
    jsonIndent:           2,
    svgWidth:             900,
    svgHeight:            600,
    pngWidth:             1200,
    pngHeight:            800,
  };

  /**
   * Main entry point. Orchestrates preparation, validation, and writing.
   */
  async exportSimulation(
    data: {
      baseline?: SimulationResults;
      optimized?: SimulationResults;
      baselineParams?: PlantParameters;
      optimizedParams?: PlantParameters;
      history?: SimulationHistoryPoint[];
      optimizationResult?: OptimizationResult;
    },
    options: ExportOptions,
  ): Promise<ExportResult> {
    const startMs = Date.now();
    const opts    = { ...this.defaultOptions, ...options };
    const prefix  = opts.filenamePrefix ?? 'sim_export';
    const ts      = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

    const exportedFiles: string[] = [];
    const errors:        string[] = [];
    const warnings:      string[] = [];

    try {
      // 1. Assemble the full export object
      const preparer   = new DataPreparer();
      const exportData = preparer.prepare(data, opts);

      // Collect any data-level warnings
      warnings.push(...exportData.summary.warnings);

      // Apply optional signal filter
      if (opts.signalFilter) {
        exportData.rawSignals = exportData.rawSignals.filter(opts.signalFilter);
      }

      // 2. Write each requested format
      for (const fmt of opts.formats) {
        try {
          const files = await this.dispatchFormat(exportData, fmt, prefix, ts, opts);
          exportedFiles.push(...files);
        } catch (err) {
          errors.push(`[${fmt.toUpperCase()}] ${err}`);
        }
      }

      const durationMs = Date.now() - startMs;
      return {
        success:      errors.length === 0,
        exportedFiles,
        errors:       errors.length   > 0 ? errors   : undefined,
        warnings:     warnings.length > 0 ? warnings : undefined,
        durationMs,
        summary: `Exported ${exportedFiles.length} file(s) in ${(durationMs / 1000).toFixed(2)} s. ` +
                 `Signals: ${exportData.summary.signalsCount}, Metrics: ${exportData.summary.metricsCount}.`,
      };

    } catch (fatalErr) {
      return {
        success:      false,
        exportedFiles,
        errors:       [`Fatal: ${fatalErr}`],
        durationMs:   Date.now() - startMs,
        summary:      'Export failed – see errors.',
      };
    }
  }

  // ── Format dispatcher ──────────────────────────────────────────────────────

  private async dispatchFormat(
    data: ExportData,
    format: ExportFormat,
    prefix: string,
    ts: string,
    opts: ExportOptions,
  ): Promise<string[]> {
    switch (format) {
      case 'json':
        return [FormatWriters.writeJSON(data, `${prefix}_${ts}.json`, opts)];

      case 'csv':
        return FormatWriters.writeCSV(data, prefix, ts, opts);

      case 'excel':
        return [FormatWriters.writeExcel(data, `${prefix}_${ts}.xlsx`)];

      case 'mat':
        return [FormatWriters.writeMATLAB(data, `${prefix}_${ts}.m`)];

      case 'pdf':
        // jsPDF integration point – falls back to plain text for now
        return [FormatWriters.writeTextSummary(data, `${prefix}_summary_${ts}.txt`)];

      case 'svg':
        return [FormatWriters.writeSVG(data, `${prefix}_${ts}.svg`, opts)];

      case 'png':
        // Canvas / OffscreenCanvas integration point
        // For now, write the SVG and note the limitation
        const svgFile = FormatWriters.writeSVG(data, `${prefix}_${ts}_preview.svg`, opts);
        return [svgFile]; // swap for PNG canvas export when available

      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }
}

// ============================================================================
// SECTION 6 – CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Export a single baseline run as JSON + CSV + Excel.
 */
export async function quickExport(
  baseline: SimulationResults,
  baselineParams?: PlantParameters,
  options?: Partial<ExportOptions>,
): Promise<ExportResult> {
  return new SimulationExporter().exportSimulation(
    { baseline, baselineParams },
    { formats: ['json', 'csv', 'excel'], ...options },
  );
}

/**
 * Export a full optimisation comparison (baseline + optimised) as JSON, CSV, Excel, and a text report.
 */
export async function exportOptimization(
  baseline:        SimulationResults,
  optimized:       SimulationResults,
  baselineParams:  PlantParameters,
  optimizedParams: PlantParameters,
  options?: Partial<ExportOptions>,
): Promise<ExportResult> {
  return new SimulationExporter().exportSimulation(
    { baseline, optimized, baselineParams, optimizedParams },
    { formats: ['json', 'csv', 'excel', 'pdf', 'svg'], includeValidation: true, ...options },
  );
}

/**
 * Export a full simulation history (time-series) as JSON + CSV + Excel + MATLAB.
 */
export async function exportWithHistory(
  baseline:    SimulationResults,
  history:     SimulationHistoryPoint[],
  params?:     PlantParameters,
  options?:    Partial<ExportOptions>,
): Promise<ExportResult> {
  return new SimulationExporter().exportSimulation(
    { baseline, baselineParams: params, history },
    { formats: ['json', 'csv', 'excel', 'mat'], includeRawData: true, ...options },
  );
}

/**
 * Export sensitivity analysis results on top of an optimisation run.
 */
export async function exportSensitivityStudy(
  baseline:        SimulationResults,
  optimized:       SimulationResults,
  baselineParams:  PlantParameters,
  optimizedParams: PlantParameters,
  history?:        SimulationHistoryPoint[],
  options?:        Partial<ExportOptions>,
): Promise<ExportResult> {
  return new SimulationExporter().exportSimulation(
    { baseline, optimized, baselineParams, optimizedParams, history },
    {
      formats: ['json', 'csv', 'excel', 'mat', 'svg'],
      includeValidation:  true,
      includeSensitivity: true,
      ...options,
    },
  );
}

// ── Default export ──────────────────────────────────────────────────────────
export default SimulationExporter;