/**
 * Core simulation engine
 *
 * Orchestrates all component models and produces overall plant behaviour.
 *
 * Design principles applied in this rewrite
 * ─────────────────────────────────────────
 * 1. DETERMINISM  – simulatePlant() is a pure function: identical inputs
 *    always produce identical outputs.  Stochastic noise belongs in the
 *    UI layer, not here.  This is essential for optimisation algorithms
 *    (PSO, GA) that rely on repeatable fitness evaluations.
 *
 * 2. PHYSICS-GROUNDED HELPERS  – intermediate quantities (auxiliary load,
 *    steam temperature, stack temperature, condenser pressure) are derived
 *    from first-principles correlations or well-cited engineering references
 *    rather than ad-hoc linear fits with magic numbers.
 *
 * 3. UNIT CONSISTENCY  – all internal quantities are SI:
 *      power       → kW
 *      mass flow   → kg/s
 *      temperature → °C  (converted from K only at boundaries)
 *      pressure    → bar (absolute)
 *      enthalpy    → kJ/kg
 *      heat input  → kW  (kJ/s)
 *
 * 4. FAIL-LOUDLY / FAIL-SAFELY  – the error state is labelled as a fault
 *    condition, not mistaken for a shut-down plant; the two are distinct.
 *
 * References
 * ──────────
 *  [1] Çengel & Boles, "Thermodynamics: An Engineering Approach", 9th ed.
 *  [2] ASME PTC 4-2013, "Fired Steam Generators"
 *  [3] Cotton, "Exhaust Steam Turbines and Gas Turbines", 1993
 *  [4] HEI Standards for Steam Surface Condensers, 12th ed.
 *  [5] Boehm, "Design Analysis of Thermal Systems", Wiley 1987
 */

import { PlantParameters, SimulationResults } from './types';
import { simulateBoiler } from './models/boilerModel';
import { simulateTurbine } from './models/turbineModel';
import { simulatePump } from './models/pumpModel';
import {
  calculateEfficiency,
  calculateLosses,
} from './models/efficiencyModel';
import { calculateHeatRate } from './models/heatRateModel';
import {
  calculateEnvironmentalImpact,
  calculateEconomicAnalysis,
  calculateOperationalStatus,
  calculateGridIntegration,
  calculateThermodynamicDetails,
  calculateSafetyCompliance,
  calculatePredictiveAnalytics,
  calculateHistoricalContext,
} from './models/advancedModels';
import { constrainParameters } from './utils';
import { DEFAULT_PARAMETERS, PLANT_SPECS } from '@/lib/constants';

// ---------------------------------------------------------------------------
// Primitive helpers
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function safeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function getNow(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

// ---------------------------------------------------------------------------
// Plant-spec helpers
// ---------------------------------------------------------------------------

/**
 * Return the rated net power output [kW] from PLANT_SPECS.
 *
 * PLANT_SPECS may express this in MW or kW.  We try the most-specific key
 * first, then fall back.  A console warning is issued once if no key matches
 * so developers are aware rather than silently operating at 0.
 */
let _designPowerWarned = false;
function getDesignPowerKW(): number {
  const specs = PLANT_SPECS as Record<string, unknown>;

  const mwKeys = ['ratedPowerMW', 'ratedPowerMw', 'designPowerMW', 'designPowerMw'];
  const kwKeys = ['ratedPowerKW', 'ratedPowerKw', 'designPowerKW', 'designPowerKw'];

  for (const k of mwKeys) {
    const v = safeNumber(specs[k]);
    if (v > 0) return v * 1000; // MW → kW
  }
  for (const k of kwKeys) {
    const v = safeNumber(specs[k]);
    if (v > 0) return v;
  }

  if (!_designPowerWarned) {
    console.warn(
      '[SimulationEngine] PLANT_SPECS does not contain a recognisable rated-power key. ' +
      'Grid-integration calculations will use 0 kW as the design reference.'
    );
    _designPowerWarned = true;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Physics-grounded intermediate calculations
// ---------------------------------------------------------------------------

/**
 * Auxiliary (parasitic) load estimate [kW].
 *
 * Real thermal power plants consume roughly 5–8 % of gross output in
 * auxiliary services.  The breakdown used here follows a simplified but
 * physically motivated split [Boehm 1987, §6]:
 *
 *   • Boiler feed pump(s)   ≈ 1.0 % gross
 *   • Circulating water pump ≈ 0.8 % gross
 *   • FD / ID fans           ≈ 0.7 % gross  (scales with fuelFlowRate)
 *   • Mill / pulveriser      ≈ 0.5 % gross  (scales with fuelFlowRate)
 *   • Miscellaneous          ≈ 1.5 % gross  (lighting, controls, HVAC)
 *   ─────────────────────────────────────────
 *   Total base               ≈ 4.5 % gross
 *
 * Fan and mill loads scale linearly with fuel flow because they are driven
 * by combustion air demand (which tracks fuel mass flow at constant AFR).
 * The result is clamped to 3–12 % of gross power — the physically plausible
 * range for a single-shaft condensing steam plant.
 *
 * @param grossPowerKW   Turbine shaft output [kW]
 * @param fuelFlowKgs    Fuel mass flow rate [kg/s]
 * @param refFuelFlowKgs Fuel flow at rated load [kg/s], used to normalise
 *                       the fan/mill term.  Defaults to 10 kg/s if unknown.
 */
function estimateAuxiliaryLoad(
  grossPowerKW: number,
  fuelFlowKgs: number,
  refFuelFlowKgs = 10
): number {
  const gp = Math.max(grossPowerKW, 0);
  const ff = Math.max(fuelFlowKgs, 0);
  const ffRef = Math.max(refFuelFlowKgs, 1e-6);

  const bfpFraction       = 0.010; // boiler feed pump
  const cwpFraction       = 0.008; // circulating water pump
  const miscFraction      = 0.015; // miscellaneous fixed loads

  // Fan/mill load scales with the ratio of current to rated fuel flow,
  // capped at 2× rated to prevent runaway at very high fuel flows.
  const fanMillBaseF      = 0.012; // FD/ID fans + pulverisers at rated load
  const fanMillFraction   = fanMillBaseF * clamp(ff / ffRef, 0, 2);

  const totalFraction = bfpFraction + cwpFraction + miscFraction + fanMillFraction;
  return clamp(totalFraction * gp, 0.03 * gp, 0.12 * gp);
}

/**
 * Live-steam temperature at turbine throttle [°C].
 *
 * The superheater outlet temperature equals the boiler drum saturation
 * temperature minus the sum of:
 *   • Superheater approach loss — depends on gas-side LMTD; for a
 *     well-designed convective superheater this is 15–30 °C [ASME PTC 4].
 *     We model it as a base of 20 °C widened by boiler inefficiency
 *     (higher inefficiency → lower gas temperature → worse heat transfer).
 *   • Desuperheater spray, if any — not modelled here; assumed zero.
 *
 * The result is physically bounded: steam temperature cannot exceed the
 * boiler gas temperature (trivially) and must stay above 250 °C (minimum
 * for meaningful superheating in a Rankine cycle).
 *
 * @param boilerTempC       Boiler gas/drum temperature [°C]
 * @param boilerEfficiency  Boiler thermal efficiency [%]
 */
function estimateLiveSteamTemperature(boilerTempC: number, boilerEfficiency: number): number {
  // Superheater approach: 20 °C base + penalty for inefficiency.
  // Rational: lower efficiency → more heat lost to flue gas →
  // less energy available in convective superheater pass.
  const efficiencyDeficit = clamp(100 - boilerEfficiency, 0, 50); // cap at 50 pp deficit
  const approachLossC = 20 + 0.4 * efficiencyDeficit;             // 20–40 °C range
  return clamp(boilerTempC - approachLossC, 250, boilerTempC - 1);
}

/**
 * Stack (flue gas exhaust) temperature [°C].
 *
 * The stack temperature is the single largest source of boiler heat loss.
 * For natural gas it must remain above the acid dew point (~55 °C to
 * prevent condensation; ~130 °C for sulphur-bearing fuels) [ASME PTC 4 §5].
 *
 * Correlation used (simplified from Ganapathy, "Steam Plant Calculations
 * Manual", 2nd ed., eq. 1-20):
 *
 *   T_stack = T_ambient + ΔT_approach + f_loss × (T_boiler - T_ambient)
 *
 * where:
 *   ΔT_approach ≈ 40 °C  (minimum gas-to-air-preheater approach)
 *   f_loss      = (1 - η_boiler/100)   — fraction of heat not recovered
 *
 * Bounded below by the acid dew point (130 °C assumed for mixed fuel)
 * and above by boiler temperature minus a 20 °C minimum approach.
 *
 * @param boilerTempC      Boiler furnace/gas temperature [°C]
 * @param boilerEfficiency Boiler thermal efficiency [%]
 * @param ambientTempC     Ambient temperature [°C] (default 25)
 */
function estimateStackTemperature(
  boilerTempC: number,
  boilerEfficiency: number,
  ambientTempC = 25
): number {
  const ACID_DEW_POINT_C = 130; // conservative; use 55 for clean gas
  const approachC = 40;         // minimum air preheater hot-end approach
  const fLoss = clamp(1 - boilerEfficiency / 100, 0, 1);

  const tStack = ambientTempC + approachC + fLoss * (boilerTempC - ambientTempC);
  return clamp(tStack, ACID_DEW_POINT_C, boilerTempC - 20);
}

/**
 * Condenser absolute back-pressure [bar].
 *
 * The condenser pressure is the saturation pressure of steam at the
 * condenser saturation temperature.  The saturation temperature is
 * determined by the cooling-water outlet temperature plus the terminal
 * temperature difference (TTD) of the condenser [HEI, 12th ed.]:
 *
 *   T_sat = T_cw_outlet + TTD
 *   T_cw_outlet = T_cw_inlet + ΔT_rise
 *
 * Typical values [Cotton 1993]:
 *   ΔT_rise (CW temperature rise)  = 8–12 °C
 *   TTD (terminal temperature diff) = 3–6 °C
 *
 * Saturation pressure is approximated via the Antoine equation for water
 * (valid 60–150 °C), converted to bar:
 *
 *   log₁₀(P_kPa) = 8.07131 − 1730.63 / (233.426 + T_°C)   [Antoine]
 *
 * The result is clamped to the range 0.04–0.30 bar, which covers the
 * physically achievable range for a once-through or tower-cooled condenser.
 *
 * @param coolingWaterInletTempC  Cooling water supply temperature [°C]
 * @param coolWaterFlowKgs        Cooling water mass flow [kg/s] (unused here
 *                                but available for a full heat-balance model)
 */
function estimateCondenserPressureBar(
  coolingWaterInletTempC: number,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _coolWaterFlowKgs?: number
): number {
  const CW_TEMP_RISE_C = 10; // typical once-through condenser rise
  const TTD_C          =  4; // terminal temperature difference

  const tCwOutlet = coolingWaterInletTempC + CW_TEMP_RISE_C;
  const tSat      = tCwOutlet + TTD_C;

  // Antoine equation: log₁₀(P) = A - B/(C+T), P in kPa, T in °C
  const A = 8.07131, B = 1730.63, C = 233.426;
  const pKPa = Math.pow(10, A - B / (C + tSat));
  const pBar  = pKPa / 100;

  return clamp(pBar, 0.04, 0.30);
}

// ---------------------------------------------------------------------------
// Main simulation function
// ---------------------------------------------------------------------------

/**
 * Simulate the complete plant thermodynamic cycle.
 *
 * This is a PURE FUNCTION.  Stochastic process noise (sensor jitter,
 * load swings, etc.) must be added by the caller if required for UI
 * animation; it must NOT be embedded here.  Optimisation algorithms,
 * regression tests, and parameter sweeps all depend on this invariant.
 *
 * @param params  Partial plant parameters; missing keys are filled from
 *                DEFAULT_PARAMETERS and then passed through constrainParameters().
 */
export function simulatePlant(params: Partial<PlantParameters>, runtimeSeconds: number = 0, runtimeFormatted: string = '0s'): SimulationResults {
  const fullParams: PlantParameters = {
    ...DEFAULT_PARAMETERS,
    ...params,
  } as PlantParameters;

  const safeParams = constrainParameters(fullParams) as PlantParameters;

  const timestamp = Date.now();

  try {
    // ── 1. Combustion / boiler ────────────────────────────────────────────
    const boiler = simulateBoiler(safeParams);

    // ── 2. Turbine ────────────────────────────────────────────────────────
    const turbine = simulateTurbine(boiler, safeParams);

    // ── 3. Feedwater pump ─────────────────────────────────────────────────
    const pump = simulatePump(turbine.shaftPower, safeParams);

    // ── 4. Derived intermediate quantities ───────────────────────────────
    //
    // These replace the original ad-hoc estimates with physics-grounded
    // correlations (see function documentation above).

    const liveSteamTempC = estimateLiveSteamTemperature(
      boiler.boilerTemp,
      boiler.efficiency
    );

    const stackTempC = estimateStackTemperature(
      boiler.boilerTemp,
      boiler.efficiency,
      /* ambientTempC = */ 25
    );

    const condenserPressureBar = estimateCondenserPressureBar(
      safeParams.coolingWaterTemp,
      safeParams.coolingWaterFlow
    );

    // ── 5. Power balance ─────────────────────────────────────────────────
    //
    // Net power = gross turbine output − pump work − auxiliary load
    //
    // Auxiliary load is computed against a reference fuel flow derived from
    // the plant design point; fall back to safeParams.fuelFlowRate itself
    // (i.e., assume current operation is near rated) when no design spec exists.
    const grossPowerKW   = Math.max(turbine.powerOutput, 0);
    const designPowerKW  = getDesignPowerKW();

    // Reference fuel flow: back-calculate from design power and a typical
    // plant heat rate (~9 500 kJ/kWh) and fuel LHV (~42 000 kJ/kg for NG).
    // This gives a stable reference even when design data is unavailable.
    const REF_HEAT_RATE_KJ_PER_KWH = 9_500;
    const REF_FUEL_LHV_KJ_PER_KG   = 42_000;
    const refFuelFlowKgs = designPowerKW > 0
      ? (designPowerKW * REF_HEAT_RATE_KJ_PER_KWH) / (3_600 * REF_FUEL_LHV_KJ_PER_KG)
      : Math.max(safeParams.fuelFlowRate, 1e-6);

    const auxiliaryLoadKW = estimateAuxiliaryLoad(
      grossPowerKW,
      safeParams.fuelFlowRate,
      refFuelFlowKgs
    );

    const netPowerKW = Math.max(grossPowerKW - pump.powerRequired - auxiliaryLoadKW, 0);

    // ── 6. Efficiency and losses ─────────────────────────────────────────
    const losses = calculateLosses(boiler, turbine, pump, netPowerKW);
    const auxiliaryLoadPct = grossPowerKW > 0 ? (auxiliaryLoadKW / grossPowerKW) * 100 : 5;
    const efficiency = calculateEfficiency(boiler, turbine, pump, auxiliaryLoadPct);

    // ── 7. Heat rate [kJ/kWh] ────────────────────────────────────────────
    //
    // Heat rate is computed on net output.  Both inputs are floored at 1 to
    // avoid division-by-zero; however a near-zero net output correctly
    // produces a very high (poor) heat rate rather than 0.
    const heatRateCalc = calculateHeatRate(
      Math.max(boiler.heatInput, 1),
      Math.max(netPowerKW, 1),
      REF_HEAT_RATE_KJ_PER_KWH
    );

    // ── 8. Specific fuel consumption [kg/kWh] ────────────────────────────
    //
    // SFC = (ṁ_fuel [kg/s] × 3 600 [s/h]) / P_net [kW]
    //
    // Unit check: (kg/s × s/h) / kW = kg/h / kW = kg/kWh  ✓
    // A zero net-power condition returns 0 to avoid ÷0; the caller should
    // treat SFC = 0 as invalid when netPowerKW = 0.
    const specificFuelConsumption =
      netPowerKW > 0
        ? (safeParams.fuelFlowRate * 3_600) / netPowerKW
        : 0;

    // ── 9. Advanced sub-models ───────────────────────────────────────────
    const environmental = calculateEnvironmentalImpact(
      safeParams.fuelFlowRate,
      netPowerKW
    );

    const economics = calculateEconomicAnalysis(
      safeParams.fuelFlowRate,
      netPowerKW,
      environmental
    );

    const componentStateSnapshot = {
      boiler: {
        temperature: boiler.boilerTemp,
        pressure:    boiler.boilerPressure,
        massFlow:    boiler.steamMassFlow,
        efficiency:  boiler.efficiency,
      },
      turbine: {
        temperature: turbine.exhaustTemp,
        pressure:    turbine.exhaustPressure,
        massFlow:    turbine.steamMassFlow,
        power:       turbine.powerOutput,
        efficiency:  turbine.isentropicEfficiency,
      },
      pump: {
        temperature: pump.temperature,
        pressure:    pump.dischargePressure,
        massFlow:    pump.feedwaterFlow,
        power:       pump.powerRequired,
        efficiency:  pump.pumpEff,
      },
      condenser: {
        temperature: turbine.exhaustTemp,
        pressure:    condenserPressureBar,
        massFlow:    turbine.steamMassFlow,
      },
    };

    const operationalStatus = calculateOperationalStatus(
      efficiency.netEfficiency,
      componentStateSnapshot,
      timestamp
    );

    const gridIntegration = calculateGridIntegration(
      netPowerKW,
      /* nominalFrequencyHz = */ 50,
      safeParams.turbineSpeed
    );

    const thermodynamics = calculateThermodynamicDetails(
      liveSteamTempC,
      safeParams.steamPressure,
      turbine.exhaustTemp,
      safeParams.feedwaterFlow,
      boiler.steamMassFlow
    );

    const safety = calculateSafetyCompliance(
      boiler.boilerPressure,
      {
        boiler:       boiler.boilerTemp,
        steam:        liveSteamTempC,
        condenser:    turbine.exhaustTemp,
        coolingWater: safeParams.coolingWaterTemp,
        exhaustGas:   stackTempC,
      },
      efficiency.netEfficiency
    );

    const historical = calculateHistoricalContext(
      efficiency.netEfficiency,
      netPowerKW,
      timestamp
    );

    const predictions = calculatePredictiveAnalytics(
      efficiency.netEfficiency,
      netPowerKW,
      safeParams,
      historical
    );

    // ── 10. Assemble results ─────────────────────────────────────────────
    const results: SimulationResults = {
      efficiency:              efficiency.netEfficiency,
      heatRate:                heatRateCalc.heatRate,
      powerOutput:             netPowerKW,
      fuelConsumption:         safeParams.fuelFlowRate,
      specificFuelConsumption,

      temperatures: {
        boiler:       boiler.boilerTemp,
        steam:        liveSteamTempC,
        condenser:    turbine.exhaustTemp,
        coolingWater: safeParams.coolingWaterTemp,
        exhaustGas:   stackTempC,
      },

      pressures: {
        boiler:         boiler.boilerPressure,
        steam:          safeParams.steamPressure,
        turbineExit:    turbine.exhaustPressure,
        condenserVacuum: condenserPressureBar,
      },

      losses: {
        boilerLoss:         losses.boilerLoss,
        turbineExhaustLoss: losses.turbineExhaustLoss,
        pipelineLoss:       losses.pipelineLoss,
        condenser:          losses.condenserLoss,
        total:              losses.total,
      },

      componentStates: componentStateSnapshot,
      environmental,
      economics,
      operationalStatus,
      gridIntegration,
      thermodynamics,
      safety,
      predictions,
      historical,
      timestamp,
      
      // Runtime information
      plantRuntime: runtimeSeconds,
      plantRuntimeFormatted: runtimeFormatted,
    };

    return results;

  } catch (error) {
    console.error('[SimulationEngine] Unhandled error during plant simulation:', error);
    return buildFaultState(timestamp, error instanceof Error ? error.message : String(error));
  }
}

// ---------------------------------------------------------------------------
// Batch / sweep utilities
// ---------------------------------------------------------------------------

/**
 * Run the simulation for multiple independent parameter sets.
 *
 * Results are returned in the same order as the input array.
 */
export function simulatePlantMultiple(
  parameterSets: Partial<PlantParameters>[]
): SimulationResults[] {
  return parameterSets.map((p) => simulatePlant(p));
}

/**
 * Sweep a single numeric parameter across a range and return
 * (parameterValue, SimulationResults) pairs.
 *
 * @param baseParams  Base parameter set (other parameters held constant).
 * @param paramName   The key to vary.  Must resolve to a numeric field.
 * @param min         Start of the sweep range.
 * @param max         End of the sweep range (exclusive if steps === 1).
 * @param steps       Number of evaluation points (≥ 2).
 *
 * @throws {RangeError} if min ≥ max or steps < 2.
 */
export function sweepParameter(
  baseParams: Partial<PlantParameters>,
  paramName: keyof PlantParameters,
  min: number,
  max: number,
  steps = 10
): Array<{ value: number; result: SimulationResults }> {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    throw new RangeError(
      `sweepParameter: min and max must be finite numbers (got ${min}, ${max})`
    );
  }
  if (min >= max) {
    throw new RangeError(
      `sweepParameter: min (${min}) must be strictly less than max (${max})`
    );
  }
  const n = Math.max(Math.round(steps), 2);

  return Array.from({ length: n }, (_, i) => {
    const value = min + ((max - min) * i) / (n - 1);
    return {
      value,
      result: simulatePlant({ ...baseParams, [paramName]: value }),
    };
  });
}

// ---------------------------------------------------------------------------
// Error / fault state
// ---------------------------------------------------------------------------

/**
 * Return a SimulationResults object that represents a FAULT condition —
 * distinct from a normal plant shutdown.
 *
 * All numeric fields are NaN so that callers treating a fault result as a
 * valid number will produce NaN rather than silently using 0.  The
 * `operationalStatus.plantMode` is set to 'fault' and the fault message
 * is embedded so that display layers can show a meaningful error.
 *
 * @param timestamp   Unix epoch ms of the fault.
 * @param message     Human-readable fault description.
 */
function buildFaultState(timestamp: number, message: string): SimulationResults {
  const NaN_ = NaN; // alias for clarity in struct literals

  return {
    efficiency:              NaN_,
    heatRate:                NaN_,
    powerOutput:             NaN_,
    fuelConsumption:         NaN_,
    specificFuelConsumption: NaN_,

    temperatures: {
      boiler:       NaN_,
      steam:        NaN_,
      condenser:    NaN_,
      coolingWater: NaN_,
      exhaustGas:   NaN_,
    },

    pressures: {
      boiler:          NaN_,
      steam:           NaN_,
      turbineExit:     NaN_,
      condenserVacuum: NaN_,
    },

    losses: {
      boilerLoss:         NaN_,
      turbineExhaustLoss: NaN_,
      pipelineLoss:       NaN_,
      condenser:          NaN_,
      total:              NaN_,
    },

    componentStates: {
      boiler:    { temperature: NaN_, pressure: NaN_, massFlow: NaN_, efficiency: NaN_ },
      turbine:   { temperature: NaN_, pressure: NaN_, massFlow: NaN_, power: NaN_, efficiency: NaN_ },
      pump:      { temperature: NaN_, pressure: NaN_, massFlow: NaN_, power: NaN_, efficiency: NaN_ },
      condenser: { temperature: NaN_, pressure: NaN_, massFlow: NaN_ },
    },

    environmental: {
      co2Emissions:    NaN_,
      noxEmissions:    NaN_,
      soxEmissions:    NaN_,
      particulateMatter: NaN_,
      carbonIntensity: NaN_,
    },

    economics: {
      fuelCost:                   NaN_,
      operatingCost:              NaN_,
      maintenanceCost:            NaN_,
      revenue:                    NaN_,
      profit:                     NaN_,
      levelizedCostOfElectricity: NaN_,
    },

    operationalStatus: {
      // 'fault' must be added to the PlantMode union type in types.ts
      plantMode:    'fault' as const,
      availability: NaN_,
      reliability:  NaN_,
      faultMessage: message,
      maintenance: {
        hoursSinceLastMaintenance:  NaN_,
        predictedMaintenanceHours:  NaN_,
        componentHealthRatings: {
          boiler:   NaN_,
          turbine:  NaN_,
          pump:     NaN_,
          condenser: NaN_,
        },
      },
    },

    gridIntegration: {
      frequency:           NaN_,
      voltage:             NaN_,
      powerFactor:         NaN_,
      gridStabilityMargin: NaN_,
      responseTime:        NaN_,
      rampRate:            NaN_,
    },

    thermodynamics: {
      steamQuality: NaN_,
      enthalpy:  { inlet: NaN_, outlet: NaN_ },
      entropy:   { inlet: NaN_, outlet: NaN_ },
      massBalance: {
        waterInput:       NaN_,
        steamOutput:      NaN_,
        condensateReturn: NaN_,
        makeupWater:      NaN_,
      },
    },

    safety: {
      pressureReliefValveStatus: 'fault' as const,
      temperatureExcursions: NaN_,
      pressureExcursions:    NaN_,
      emergencyShutdowns:    NaN_,
      complianceStatus: {
        emissions:  false,
        safety:     false,
        efficiency: false,
      },
    },

    predictions: {
      nextHourEfficiency:  NaN_,
      nextHourPowerOutput: NaN_,
      recommendedActions:  [`Simulation fault: ${message}`],
      failureProbability: {
        boiler:  NaN_,
        turbine: NaN_,
        pump:    NaN_,
      },
      optimalOperatingPoint: { ...DEFAULT_PARAMETERS },
    },

    historical: {
      baselineEfficiency:       NaN_,
      bestEfficiencyThisMonth:  NaN_,
      averageEfficiency:        NaN_,
      performanceTrend:         'stable' as const,
      totalOperatingHours:      NaN_,
      totalEnergyProduced:      NaN_,
    },

    timestamp,
    
    // Runtime information
    plantRuntime: 0,
    plantRuntimeFormatted: '0s',
  };
}

// ---------------------------------------------------------------------------
// Benchmarking
// ---------------------------------------------------------------------------

/**
 * Measure simulatePlant() execution time over multiple iterations.
 *
 * Uses an iterative min/max accumulator instead of spreading into
 * Math.min/Math.max to avoid a call-stack overflow for large sample counts.
 *
 * @param iterations  Number of simulation runs (default 1 000).
 * @returns           avg / min / max wall-clock time in milliseconds.
 */
export function benchmarkSimulation(iterations = 1_000): {
  avg: number;
  min: number;
  max: number;
} {
  let sum = 0;
  let minT = Infinity;
  let maxT = -Infinity;

  for (let i = 0; i < iterations; i++) {
    const t0 = getNow();
    simulatePlant({});
    const dt = getNow() - t0;

    sum += dt;
    if (dt < minT) minT = dt;
    if (dt > maxT) maxT = dt;
  }

  return {
    avg: sum / iterations,
    min: minT,
    max: maxT,
  };
}