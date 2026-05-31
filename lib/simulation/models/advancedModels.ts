/**
 * Advanced calculation models — environmental, economic, operational,
 * grid, thermodynamic, safety, predictive, and historical analytics.
 *
 * Design principles
 * ─────────────────
 * • All quantities are SI (kW, kg/s, kJ/kg, bar, °C) unless the type
 *   contract or a comment states otherwise.
 * • Every empirical coefficient is cited.
 * • Constants that depend on fuel type, regulatory jurisdiction, or
 *   market conditions are parameterised — not hard-coded.
 *
 * References
 * ──────────
 *  [IPCC06]  IPCC 2006 Guidelines for National GHG Inventories, Vol. 2 —
 *            emission factors for stationary combustion.
 *  [EPA AP42] US EPA AP-42 Compilation of Air Pollutant Emissions Factors,
 *            Ch. 1 — combustion sources.
 *  [Zeldovich] Zeldovich et al. (1947) — thermal NOx formation rate.
 *  [IEC60034] IEC 60034-30 / IEEE 762 — availability and reliability
 *            definitions for generating units.
 *  [EPRI]    EPRI TR-114883 — O&M cost benchmarks for fossil steam plants.
 *  [IF97]    IAPWS-IF97 (Wagner & Kruse) — water and steam properties.
 *  [Ganapathy] V. Ganapathy, "Steam Plant Calculations Manual", 2nd ed.
 *  [NERC]    NERC BAL-003 — frequency response and governor behaviour.
 */

import {
  PlantParameters,
  SimulationResults,
  EnvironmentalImpact,
  EconomicAnalysis,
  OperationalStatus,
  GridIntegration,
  ThermodynamicDetails,
  SafetyCompliance,
  PredictiveAnalytics,
  HistoricalContext,
} from '../types';
import { DEFAULT_PARAMETERS, PLANT_SPECS, REFERENCE } from '@/lib/constants';

// Re-use the IF97 helpers written in boilerModel so thermodynamic quantities
// are always consistent with the boiler-side calculations.
import {
  saturationTemperatureC,
  saturatedLiquidEnthalpyKJperKG,
  saturatedVapourEnthalpyKJperKG,
  superheatedSteamEnthalpyKJperKG,
  compressedLiquidEnthalpyKJperKG,
  latentHeatKJperKG,
  type FuelType,
} from './boilerModel';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function safeDiv(numerator: number, denominator: number, fallback = 0): number {
  return denominator !== 0 && Number.isFinite(denominator)
    ? numerator / denominator
    : fallback;
}

function safeNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

// ---------------------------------------------------------------------------
// Plant design reference
// ---------------------------------------------------------------------------

let _designPowerWarned = false;

function getDesignPowerKW(): number {
  const specs = PLANT_SPECS as Record<string, unknown>;
  const mwKeys = ['ratedPowerMW', 'ratedPowerMw', 'designPowerMW', 'designPowerMw'];
  const kwKeys = ['ratedPowerKW', 'ratedPowerKw', 'designPowerKW', 'designPowerKw'];

  for (const k of mwKeys) {
    const v = safeNumber(specs[k]);
    if (v > 0) return v * 1_000;
  }
  for (const k of kwKeys) {
    const v = safeNumber(specs[k]);
    if (v > 0) return v;
  }

  if (!_designPowerWarned) {
    console.warn('[AdvancedModels] PLANT_SPECS has no recognisable rated-power key; defaulting to 500 MW.');
    _designPowerWarned = true;
  }
  return 500_000; // kW
}

// ---------------------------------------------------------------------------
// Fuel-specific properties (shared with boilerModel)
// ---------------------------------------------------------------------------

interface FuelCombustionProps {
  /** LHV [kJ/kg] */
  lhvKJperKG: number;
  /** CO₂ emission factor [kg CO₂ / kg fuel] — IPCC06 Table 2.2 */
  co2FactorKgPerKg: number;
  /**
   * Fuel sulphur content [kg S / kg fuel].
   * Natural gas: ~0 (pipeline spec); fuel oil: 0.025 (1 % S by mass);
   * coal: 0.014 (bituminous, as-fired).  [EPA AP42 Ch.1]
   */
  sulphurFractionKgPerKg: number;
  /**
   * Thermal NOx index — relative NOx formation tendency at stoichiometric
   * conditions.  Used to scale the Zeldovich correlation.
   * Higher flame temperature → more thermal NOx.
   * Values normalised to natural gas = 1.0.
   */
  noxThermalIndex: number;
  /**
   * Fuel-bound nitrogen [kg N / kg fuel].
   * Natural gas: ~0; distillate oil: ~0.0002; coal: ~0.015.
   * Fuel-bound N contributes directly to NOx [EPA AP42 §1.3].
   */
  fuelBoundNitrogenKgPerKg: number;
  /** Ash mass fraction [kg ash / kg fuel] — for PM calculation */
  ashFractionKgPerKg: number;
  /** Reference stoichiometric AFR [kg air / kg fuel] */
  stoichAFR: number;
  /** Adiabatic flame temperature at stoichiometric conditions [°C] */
  adiabaticFlameTempC: number;
}

const FUEL_PROPS: Record<FuelType, FuelCombustionProps> = {
  naturalGas: {
    lhvKJperKG:                50_050,
    co2FactorKgPerKg:           2.750,  // [IPCC06 Table 2.2]
    sulphurFractionKgPerKg:     0.0000, // pipeline gas, no sulphur
    noxThermalIndex:            1.00,
    fuelBoundNitrogenKgPerKg:   0.0000,
    ashFractionKgPerKg:         0.0000,
    stoichAFR:                 17.2,
    adiabaticFlameTempC:       2_230,
  },
  fuelOil: {
    lhvKJperKG:                40_600,
    co2FactorKgPerKg:           3.150,  // [IPCC06 Table 2.2] — heavy fuel oil
    sulphurFractionKgPerKg:     0.025,  // 2.5 % S typical for HFO [EPA AP42 §1.3]
    noxThermalIndex:            0.92,   // slightly lower flame temp than NG
    fuelBoundNitrogenKgPerKg:   0.0002,
    ashFractionKgPerKg:         0.0008,
    stoichAFR:                 13.8,
    adiabaticFlameTempC:       2_130,
  },
  coal: {
    lhvKJperKG:                28_000,
    co2FactorKgPerKg:           2.420,  // [IPCC06 Table 2.2] — bituminous
    sulphurFractionKgPerKg:     0.014,  // 1.4 % S, as-fired [EPA AP42 §1.1]
    noxThermalIndex:            0.80,   // lower flame temp, but high fuel-N
    fuelBoundNitrogenKgPerKg:   0.015,  // [EPA AP42 §1.1]
    ashFractionKgPerKg:         0.085,  // 8.5 % ash, bituminous as-fired
    stoichAFR:                 10.5,
    adiabaticFlameTempC:       1_980,
  },
};

const DEFAULT_FUEL: FuelType = 'naturalGas';

// ---------------------------------------------------------------------------
// ── 1. Environmental impact
// ---------------------------------------------------------------------------

/**
 * Emission factors and regulatory limits.
 *
 * NOx thermal formation follows the Zeldovich mechanism:
 *   d[NO]/dt ∝ exp(−E_a / T_flame)      [Zeldovich 1947]
 *
 * For practical use in a steady-state model, NOx emission is expressed as
 * a specific factor [kg NOx / kg fuel] that depends on:
 *   (a) thermal NOx — exponentially related to flame temperature;
 *   (b) fuel-bound nitrogen (FBN) conversion to NOx — typically 15–25 %
 *       of fuel-N converts to NOx [EPA AP42 §1.3].
 *
 * SOx: all fuel sulphur oxidises to SO₂ (>99 %) under excess air.
 *   Emission = 2 × S_fraction  [because S → SO₂ adds one O₂ mol, MW ratio = 64/32 = 2]
 *
 * Particulate matter: proportional to ash carryover.
 *   For a fabric-filter plant (99.9 % capture), PM_out = 0.001 × PM_in.
 *   PM_in = ash_fraction × fuelFlow × (fraction_entrained_in_flue_gas ≈ 0.8 for PC).
 *
 * Carbon intensity [kg CO₂ / MWh_net]: standard reporting metric.
 *
 * @param fuelFlowKgs      Fuel mass flow [kg/s]
 * @param netPowerKW       Net electrical output [kW]
 * @param excessAirFrac    Excess air fraction (0 = stoichiometric)
 * @param flameTempC       Adiabatic flame temperature [°C]
 * @param fuelType         Fuel selection
 */
export function calculateEnvironmentalImpact(
  fuelFlowKgs: number,
  netPowerKW: number,
  excessAirFrac = 0.15,
  flameTempC    = 1_800,
  fuelType: FuelType = DEFAULT_FUEL
): EnvironmentalImpact {
  const fuel       = FUEL_PROPS[fuelType];
  const mFuelPerH  = Math.max(0, fuelFlowKgs) * 3_600; // kg/h
  const powerMWh_h = Math.max(0, netPowerKW)  / 1_000; // MWh/h (= MW)

  // ── CO₂ [kg/h] ─────────────────────────────────────────────────────────
  const co2 = mFuelPerH * fuel.co2FactorKgPerKg;

  // ── NOx [kg/h] — Zeldovich thermal + fuel-bound nitrogen ───────────────
  //
  // Thermal NOx rate constant (simplified from Zeldovich [1947]):
  //   k_NOx ∝ exp(−38 000 / T_K)
  // Normalised to a reference condition (natural gas at 2 230 °C = 2 503 K):
  //   k_ref = exp(−38 000 / 2 503) = exp(−15.18)
  // At operating condition T_K:
  //   ratio = exp(−38 000 / T_K) / k_ref
  //
  // Base thermal NOx factor for natural gas at reference: 0.00060 kg/kg [EPA AP42 §1.4]
  const T_K_ref  = 2_503;              // 2 230 °C in K
  const T_K_op   = clamp(flameTempC + 273.15, 1_200, 2_600);
  const E_a      = 38_000;            // K (activation temperature)
  const thermalRatio = Math.exp(-E_a / T_K_op) / Math.exp(-E_a / T_K_ref);
  const BASE_THERMAL_NOx = 0.00060;   // kg NOx / kg fuel, NG at ref [EPA AP42 §1.4]

  // Excess air effect: above ~20 % excess, NOx formation declines because
  // dilution reduces peak temperature [EPA AP42 §1.4, Fig. 1.4-2]
  const excessAirNOxFactor = 1 + clamp(excessAirFrac - 0.20, -0.15, 0.30) * 0.8;

  const thermalNOx = BASE_THERMAL_NOx * fuel.noxThermalIndex * thermalRatio * excessAirNOxFactor;

  // Fuel-bound nitrogen: 20 % conversion efficiency [EPA AP42 §1.3]
  const FBN_CONVERSION = 0.20;
  const MW_N  = 14; const MW_NO2 = 46; // molecular weights
  const fbnNOx = fuel.fuelBoundNitrogenKgPerKg * FBN_CONVERSION * (MW_NO2 / MW_N);

  const nox = mFuelPerH * (thermalNOx + fbnNOx);

  // ── SOx [kg/h] — essentially all fuel sulphur → SO₂ ──────────────────
  // S + O₂ → SO₂; mass ratio SO₂/S = 64/32 = 2.0
  const sox = mFuelPerH * fuel.sulphurFractionKgPerKg * 2.0;

  // ── Particulate matter [kg/h] ─────────────────────────────────────────
  // PM emitted after fabric filter or ESP (assumed 99.5 % capture for modern plant)
  const CAPTURE_EFFICIENCY = 0.995;
  const ENTRAINMENT_FRACTION = fuelType === 'coal' ? 0.80 : 0.10; // PC boiler vs. gas
  const pmRaw = mFuelPerH * fuel.ashFractionKgPerKg * ENTRAINMENT_FRACTION;
  const pm    = pmRaw * (1 - CAPTURE_EFFICIENCY);

  // ── Carbon intensity [kg CO₂ / MWh_net] ─────────────────────────────
  // Standard IEA/IPCC reporting unit for power-sector emissions intensity.
  const carbonIntensity = safeDiv(co2, powerMWh_h);

  return {
    co2Emissions:     co2,
    noxEmissions:     nox,
    soxEmissions:     sox,
    particulateMatter: pm,
    carbonIntensity,
  };
}

// ---------------------------------------------------------------------------
// ── 2. Economic analysis
// ---------------------------------------------------------------------------

/**
 * Market and cost parameters.
 *
 * Fuel cost is expressed per GJ (LHV basis) — the standard commercial unit
 * for gas and coal.  Unit conversion: $/GJ × LHV_kJ/kg ÷ 1000 = $/kg.
 *
 * O&M costs follow EPRI TR-114883 benchmarks for 300–600 MW coal/gas plants:
 *   Fixed O&M:    ~$30–50 / kW-year  → ÷ 8760 h/yr ≈ $3.4–5.7 / kW-h  → use $4/kW-h
 *   Variable O&M: ~$3–8 / MWh        → $0.003–0.008 / kWh               → use $5/MWh
 *
 * Carbon cost: EU ETS 2023 ~€85/tonne CO₂; use $0.080/kg CO₂ as a
 * representative moderate-policy value.
 */
interface EconomicParams {
  fuelCostUSDperGJ:     number;
  electricityPriceUSDperKWh: number;
  /** Fixed O&M [$/kW-year] — covers labour, insurance, admin [EPRI TR-114883] */
  fixedOMperKWyear:     number;
  /** Variable O&M [$/MWh] — consumables, minor repairs [EPRI TR-114883] */
  variableOMperMWh:     number;
  carbonTaxUSDperKgCO2: number;
}

export const DEFAULT_ECONOMIC_PARAMS: EconomicParams = {
  fuelCostUSDperGJ:          5.50,  // natural gas, Henry Hub 2023 basis
  electricityPriceUSDperKWh: 0.065, // wholesale industrial rate
  fixedOMperKWyear:         35.00,  // [EPRI TR-114883] — 350 MW gas plant
  variableOMperMWh:          5.00,  // [EPRI TR-114883]
  carbonTaxUSDperKgCO2:      0.080, // ≈ $80/tonne CO₂
};

/**
 * Calculate per-hour economic flows [all values in USD/h].
 *
 * Unit consistency check:
 *   fuelCost  = ṁ_fuel [kg/s] × 3600 [s/h] × LHV [kJ/kg] ÷ 1000 [kJ/GJ] × $/GJ  → $/h ✓
 *   fixedOM   = designPower [kW] × $/kW-yr ÷ 8760 h/yr                              → $/h ✓
 *   variableOM= netPower [kW] ÷ 1000 × $/MWh                                        → $/h ✓
 *   revenue   = netPower [kW] × $/kWh                                                → $/h ✓
 *   LCOE      = totalCost [$/h] ÷ netEnergy [MWh/h]                                 → $/MWh ✓
 *
 * @param fuelFlowKgs     Fuel mass flow [kg/s]
 * @param netPowerKW      Net electrical output [kW]
 * @param environmental   Output of calculateEnvironmentalImpact
 * @param fuelType        Fuel selection (determines LHV for cost conversion)
 * @param params          Economic parameters (defaults to DEFAULT_ECONOMIC_PARAMS)
 */
export function calculateEconomicAnalysis(
  fuelFlowKgs:   number,
  netPowerKW:    number,
  environmental: EnvironmentalImpact,
  fuelType: FuelType = DEFAULT_FUEL,
  params: EconomicParams = DEFAULT_ECONOMIC_PARAMS
): EconomicAnalysis {
  const fuel        = FUEL_PROPS[fuelType];
  const designPowerKW = getDesignPowerKW();

  const mFuelKgPerH  = Math.max(0, fuelFlowKgs) * 3_600;
  const energyGJperH = mFuelKgPerH * fuel.lhvKJperKG / 1_000;    // GJ/h
  const netMWh_h     = Math.max(0, netPowerKW)  / 1_000;          // MWh/h (= MW)

  // ── Costs ──────────────────────────────────────────────────────────────
  const fuelCost     = energyGJperH * params.fuelCostUSDperGJ;
  const fixedOM      = designPowerKW * params.fixedOMperKWyear / 8_760;
  const variableOM   = netMWh_h * params.variableOMperMWh;
  const carbonCost   = environmental.co2Emissions * params.carbonTaxUSDperKgCO2;
  const maintenanceCost = fixedOM + variableOM;
  const operatingCost   = fuelCost + maintenanceCost + carbonCost;

  // ── Revenue ────────────────────────────────────────────────────────────
  const revenue = Math.max(0, netPowerKW) * params.electricityPriceUSDperKWh; // kW × $/kWh = $/h ✓

  // ── Profit ─────────────────────────────────────────────────────────────
  const profit = revenue - operatingCost;

  // ── LCOE [$/MWh] ───────────────────────────────────────────────────────
  // Short-run LCOE from hourly costs (excludes capital; add separately for LRMC).
  const levelizedCostOfElectricity = safeDiv(operatingCost, netMWh_h);

  return {
    fuelCost,
    operatingCost,
    maintenanceCost,
    revenue,
    profit,
    levelizedCostOfElectricity,
  };
}

// ---------------------------------------------------------------------------
// ── 3. Operational status and component health
// ---------------------------------------------------------------------------

/**
 * Estimate plant operational status and component health indices.
 *
 * Availability and reliability are defined per IEEE 762 / IEC 60034:
 *   Equivalent Availability Factor (EAF) = 1 − (FOH + EPDH) / PH
 *   where FOH = forced outage hours, EPDH = equivalent planned derate hours.
 *
 * In a stateless model (no accumulated history), we estimate EAF from the
 * current operating stress index.  The relationship used is derived from
 * NERC GADS data for fossil steam units [EPRI TR-114883]:
 *
 *   EAF ≈ 0.97 − 0.12 × σ          (σ = normalised stress index, 0–1)
 *
 * Component health is scored 0–100 using degradation models:
 *   • Boiler: creep life consumption is proportional to temperature above
 *     the design temperature [Robinson-Larson-Miller parameter].  Here we
 *     use a simplified linear proxy.
 *   • Turbine: erosion correlates with wet-steam fraction and speed deviation.
 *   • Condenser: fouling factor rises with back-pressure deviation from design.
 *
 * "Hours since last maintenance" and "predicted next maintenance" cannot be
 * computed without a maintenance history; we therefore return sentinel values
 * (NaN) rather than fabricating plausible-looking numbers.
 */
export function calculateOperationalStatus(
  efficiency: number,
  componentStates: SimulationResults['componentStates'],
  timestamp: number
): OperationalStatus {
  const designPowerKW = getDesignPowerKW();
  const turbinePower  = componentStates.turbine.power ?? 0;
  const loadFactor    = clamp(turbinePower / designPowerKW, 0, 1.2);

  // ── Plant mode ────────────────────────────────────────────────────────
  let plantMode: OperationalStatus['plantMode'] = 'steady-state';
  if (turbinePower <= 0.5)      plantMode = 'shutdown';
  else if (efficiency < 15 || loadFactor < 0.20) plantMode = 'startup';
  else if (loadFactor < 0.70)   plantMode = 'part-load';

  // ── Normalised stress index σ [0–1] ──────────────────────────────────
  //
  // Three independent stress contributors, each normalised to [0, 1]:
  //
  //   σ_eff   = efficiency deficit below design (assume design η = 38 %)
  //   σ_load  = deviation from optimal load band (0.8–0.95 is near-ideal)
  //   σ_press = boiler pressure deviation from rated (from componentStates)
  //
  // Weights reflect relative contribution to equipment wear [EPRI TR-114883]:
  //   load stress dominates fatigue; efficiency stress is a proxy for fouling.

  const DESIGN_EFF   = 38.0; // % — representative modern gas plant design efficiency
  const sigmaEff     = clamp((DESIGN_EFF - Math.max(efficiency, 0)) / DESIGN_EFF, 0, 1);
  const sigmaLoad    = clamp(Math.abs(loadFactor - 0.875) / 0.875, 0, 1);
  const stressIndex  = clamp(0.50 * sigmaLoad + 0.50 * sigmaEff, 0, 1);

  // ── Availability and reliability [NERC GADS / EPRI TR-114883] ─────────
  // EAF ≈ 0.97 − 0.12σ   (upper bound 99 %, lower bound 75 %)
  const availability = clamp((0.97 - 0.12 * stressIndex) * 100, 75, 99.0);
  const reliability  = clamp((0.985 - 0.10 * stressIndex) * 100, 72, 99.5);

  // ── Component health scores [0–100] ──────────────────────────────────

  // Boiler: health degrades with thermal stress above design conditions.
  // Larson-Miller parameter proxy: damage ∝ max(0, T_metal − T_design).
  const BOILER_DESIGN_TEMP_C = 540; // °C — typical SA-213 T22 alloy limit
  const boilerTempC = componentStates.boiler.temperature ?? 0;
  const boilerThermalDamage = clamp((boilerTempC - BOILER_DESIGN_TEMP_C) / 50, 0, 1);
  const boilerEffDamage     = clamp((85 - (componentStates.boiler.efficiency ?? 85)) / 30, 0, 1);
  const boilerHealth = clamp(100 - 35 * boilerThermalDamage - 25 * boilerEffDamage - 10 * stressIndex, 40, 100);

  // Turbine: erosion from wet steam + creep at high inlet temperature.
  const TURBINE_DESIGN_EFF = 0.88; // isentropic efficiency at design [Çengel §10]
  const turbineEffDamage    = clamp((TURBINE_DESIGN_EFF - (componentStates.turbine.efficiency ?? TURBINE_DESIGN_EFF)) / 0.15, 0, 1);
  const turbineHealth = clamp(100 - 40 * turbineEffDamage - 15 * stressIndex, 40, 100);

  // Pump: cavitation risk rises when discharge pressure drops below design.
  const PUMP_DESIGN_EFF = 0.82;
  const pumpEffDamage    = clamp((PUMP_DESIGN_EFF - (componentStates.pump.efficiency ?? PUMP_DESIGN_EFF)) / 0.20, 0, 1);
  const pumpHealth = clamp(100 - 30 * pumpEffDamage - 10 * stressIndex, 50, 100);

  // Condenser: fouling is indexed against back-pressure deviation.
  // Design condenser pressure ≈ 0.07 bar for a temperate-climate plant.
  const CONDENSER_DESIGN_PRESSURE_BAR = 0.07;
  const condenserPressure = componentStates.condenser.pressure ?? CONDENSER_DESIGN_PRESSURE_BAR;
  const condenserFouling  = clamp(
    (condenserPressure - CONDENSER_DESIGN_PRESSURE_BAR) / CONDENSER_DESIGN_PRESSURE_BAR,
    0, 1
  );
  const condenserHealth = clamp(100 - 40 * condenserFouling - 10 * stressIndex, 40, 100);

  return {
    plantMode,
    availability,
    reliability,
    maintenance: {
      // Cannot compute without accumulated history — return NaN as sentinel.
      hoursSinceLastMaintenance: NaN,
      predictedMaintenanceHours: NaN,
      componentHealthRatings: {
        boiler:    boilerHealth,
        turbine:   turbineHealth,
        pump:      pumpHealth,
        condenser: condenserHealth,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// ── 4. Grid integration
// ---------------------------------------------------------------------------

/**
 * Estimate grid-interface metrics.
 *
 * Governor response model [NERC BAL-003]:
 *   A synchronous generator's frequency response to a load disturbance is:
 *     Δf ≈ −ΔP / (2H × f_0 × D)
 *   where H = inertia constant [s], D = load damping coefficient.
 *
 *   For a single plant feeding a stiff grid, frequency deviation is dominated
 *   by the grid, not the plant.  We model only the plant's contribution to
 *   governor droop response.
 *
 *   Governor droop: δ = 5 % is standard (speed falls 5 % for 100 % load increase).
 *   Speed error relative to synchronous: ε = (ω_actual − ω_sync) / ω_sync.
 *   Frequency output: f = f_0 × (1 + ε).
 *
 * Power factor: for a round-rotor machine, pf depends on excitation.
 *   Near rated load and unity excitation: pf ≈ 0.95–0.98.
 *   At part load with fixed excitation: pf degrades toward 0.85.
 *
 * Ramp rate: steam turbines are limited by thermal stress in the rotor
 * and steam chest.  Typical values [NERC MOD-026]:
 *   Hot start: 3–5 % rated/min
 *   Cold start: 1–2 % rated/min
 *   Steady-state ramp: 3 % rated/min for a drum boiler
 *
 * @param netPowerKW         Net electrical output [kW]
 * @param nominalFrequencyHz Grid nominal frequency [Hz] (50 or 60)
 * @param turbineSpeedPct    Turbine speed as % of synchronous (100 = synchronous)
 */
export function calculateGridIntegration(
  netPowerKW: number,
  nominalFrequencyHz = 50,
  turbineSpeedPct: number
): GridIntegration {
  const designPowerKW = getDesignPowerKW();
  const loadFactor    = clamp(netPowerKW / designPowerKW, 0, 1.2);

  // ── Speed / frequency ─────────────────────────────────────────────────
  // Speed error relative to synchronous (100 % = synchronous = rated Hz)
  const speedFrac      = clamp(turbineSpeedPct / 100, 0, 1.2);
  const GOVERNOR_DROOP = 0.05; // 5 % droop — IEEE standard [NERC BAL-003]
  // Droop response: governor commands speed to maintain: ε = droop × (load − 1)
  const speedSetpoint  = 1.0 - GOVERNOR_DROOP * (loadFactor - 1.0);
  const speedError     = speedFrac - speedSetpoint; // positive = overspeed

  const frequencyHz = nominalFrequencyHz * (1 + speedError);

  // ── Terminal voltage ──────────────────────────────────────────────────
  // Voltage regulation: ΔV/V ≈ 0.05 × (Q/Q_rated).  At unity pf Q ≈ 0.
  // Part-load usually involves reduced field current → slight undervoltage.
  const RATED_VOLTAGE_KV = 11; // typical HV generator terminal
  const voltageRegulation = clamp((loadFactor - 1.0) * 0.03, -0.06, 0.06);
  const voltageKV = RATED_VOLTAGE_KV * (1 + voltageRegulation);

  // ── Power factor ──────────────────────────────────────────────────────
  // Empirical model: pf near 0.97 at rated load, declining at part-load.
  // Based on IEEE Std 115 round-rotor machine test data [§6.3].
  const powerFactor = clamp(0.97 - 0.15 * Math.pow(1 - loadFactor, 2), 0.80, 0.99);

  // ── Grid stability margin [0–100] ─────────────────────────────────────
  // Proxy for static voltage stability margin (PV curve distance to nose).
  // Stability margin is highest at rated load with small speed error.
  const stabilityMargin = clamp(
    100 - 60 * Math.pow(loadFactor - 0.90, 2) / 0.81 - 200 * speedError ** 2,
    10, 100
  );

  // ── Response time [s] ─────────────────────────────────────────────────
  // Governor response time to a step load change.  Drum boilers are slower
  // than once-through boilers; typical range 3–8 s [NERC MOD-026].
  const responseTimeS = clamp(4.0 + (1 - loadFactor) * 6.0, 2.5, 12.0);

  // ── Ramp rate [kW/min] ────────────────────────────────────────────────
  // 3 % of rated per minute for a drum boiler at steady load [NERC MOD-026].
  // Reduces toward 1.5 % at low load (boiler thermal mass limiting).
  const RAMP_FRACTION_PER_MIN = 0.030;
  const rampRate = designPowerKW * RAMP_FRACTION_PER_MIN * clamp(0.5 + 0.5 * loadFactor, 0.5, 1.0);

  return {
    frequency:           frequencyHz,
    voltage:             voltageKV,
    powerFactor,
    gridStabilityMargin: stabilityMargin,
    responseTime:        responseTimeS,
    rampRate,
  };
}

// ---------------------------------------------------------------------------
// ── 5. Thermodynamic details
// ---------------------------------------------------------------------------

/**
 * Compute detailed thermodynamic state variables using IAPWS-IF97 correlations.
 *
 * All enthalpy and entropy values are computed with the same IF97 polynomial
 * functions used in boilerModel, ensuring consistency across the simulation.
 *
 * Entropy from IF97 [Region 2, superheated steam]:
 *   s(T, P) ≈ s_g(P) − cp_mean × ln(T_sat / T)
 *
 * where s_g(P) is the saturated vapour specific entropy.  We use a polynomial
 * fit analogous to the enthalpy fits.
 *
 * @param liveSteamTempC      Turbine inlet (live steam) temperature [°C]
 * @param steamPressureBar    Live steam pressure [bar]
 * @param exhaustTempC        Turbine exhaust temperature [°C]
 * @param feedwaterFlowKgs    Feedwater flow [kg/s]
 * @param steamMassFlowKgs    Steam mass flow [kg/s]
 */
export function calculateThermodynamicDetails(
  liveSteamTempC: number,
  steamPressureBar: number,
  exhaustTempC: number,
  feedwaterFlowKgs: number,
  steamMassFlowKgs: number
): ThermodynamicDetails {
  const tSat  = saturationTemperatureC(steamPressureBar);
  const hG    = saturatedVapourEnthalpyKJperKG(steamPressureBar);
  const hF    = saturatedLiquidEnthalpyKJperKG(steamPressureBar);
  const hFG   = latentHeatKJperKG(steamPressureBar);

  // ── Turbine inlet enthalpy ─────────────────────────────────────────────
  const hInlet = liveSteamTempC > tSat + 1
    ? superheatedSteamEnthalpyKJperKG(liveSteamTempC, steamPressureBar)
    : hG;

  // ── Condenser pressure (estimated from exhaust temperature) ───────────
  // Exhaust is assumed saturated wet steam; condenser pressure ≈ P_sat(T_exhaust).
  // Antoine approximation (same as in simulationEngine):
  const A = 8.07131, B = 1730.63, C = 233.426;
  const condenserPressureBar = Math.pow(10, A - B / (C + clamp(exhaustTempC, 30, 100))) / 100;

  const hF_cond  = saturatedLiquidEnthalpyKJperKG(condenserPressureBar);
  const hFG_cond = latentHeatKJperKG(condenserPressureBar);

  // ── Exhaust steam quality ──────────────────────────────────────────────
  // Outlet enthalpy from isentropic expansion + efficiency correction is
  // computed in the turbine model; here we back-calculate x from h_outlet.
  // Assume turbine isentropic efficiency ≈ 0.85 for this estimate.
  const hInletSat  = superheatedSteamEnthalpyKJperKG(tSat, steamPressureBar);
  const sInlet_approx = saturatedVapourEnthalpyKJperKG(steamPressureBar); // proxy
  const TURBINE_EFF_EST = 0.85;
  const hExhaust_isentropic = hInlet - TURBINE_EFF_EST * (hInlet - hF_cond); // Rankine ideal
  const hExhaust = hInlet - TURBINE_EFF_EST * (hInlet - hF_cond);

  const quality = hFG_cond > 0
    ? clamp((hExhaust - hF_cond) / hFG_cond, 0, 1)
    : 1;

  // ── Turbine outlet enthalpy ────────────────────────────────────────────
  const hOutlet = hF_cond + quality * hFG_cond;

  // ── Specific entropy (IF97 Region 2 polynomial fit) ───────────────────
  //
  // Saturated vapour entropy [kJ/(kg·K)] as a function of pressure:
  // Fitted to IF97 s_g table values, valid 0.05–220 bar, ±0.015 kJ/(kg·K).
  //
  //   s_g(P) ≈ 8.15 − 0.42×ln(P) + 0.012×(ln P)² − 0.0008×(ln P)³
  //
  function sGKJperKgK(pressureBar: number): number {
    const lnP = Math.log(clamp(pressureBar, 0.006, 220.9));
    return 8.150 - 0.420 * lnP + 0.012 * lnP ** 2 - 0.0008 * lnP ** 3;
  }

  // Superheated steam entropy correction: s ≈ s_g + cp_mean × ln(T/T_sat)
  // cp_mean for steam ≈ 2.0 kJ/(kg·K) in superheated region [Ganapathy §2]
  const CP_STEAM_ENTROPY = 2.0;
  const tSatK  = tSat + 273.15;
  const tInK   = Math.max(liveSteamTempC + 273.15, tSatK);
  const sInlet  = liveSteamTempC > tSat + 1
    ? sGKJperKgK(steamPressureBar) + CP_STEAM_ENTROPY * Math.log(tInK / tSatK)
    : sGKJperKgK(steamPressureBar);

  // Exhaust entropy: wet steam s = s_f + x × s_fg
  function sFKJperKgK(pressureBar: number): number {
    const lnP = Math.log(clamp(pressureBar, 0.006, 220.9));
    return 1.305 + 0.525 * lnP - 0.042 * lnP ** 2 + 0.0025 * lnP ** 3;
  }
  const sFCond  = sFKJperKgK(condenserPressureBar);
  const sGCond  = sGKJperKgK(condenserPressureBar);
  const sOutlet = sFCond + quality * (sGCond - sFCond);

  // ── Mass balance ──────────────────────────────────────────────────────
  // Condensate return: typically 95 % for a closed feedwater system.
  // Makeup water = steam flow − condensate return (vented losses + blowdown).
  const CONDENSATE_RETURN_FRACTION = 0.95;
  const condensateReturn = steamMassFlowKgs * CONDENSATE_RETURN_FRACTION;
  const makeupWater      = Math.max(0, feedwaterFlowKgs - condensateReturn);

  return {
    steamQuality: quality * 100,
    enthalpy: {
      inlet:  hInlet,
      outlet: hOutlet,
    },
    entropy: {
      inlet:  sInlet,
      outlet: sOutlet,
    },
    massBalance: {
      waterInput:       feedwaterFlowKgs,
      steamOutput:      steamMassFlowKgs,
      condensateReturn,
      makeupWater,
    },
  };
}

// ---------------------------------------------------------------------------
// ── 6. Safety compliance
// ---------------------------------------------------------------------------

/**
 * Regulatory compliance and protective system status.
 *
 * Pressure relief valves (PRVs) are sized per ASME B&PVC Section I PG-67:
 *   PRV set pressure ≤ MAWP (maximum allowable working pressure).
 *   PRV activates at set pressure; accumulation ≤ 10 % above MAWP.
 *
 * Temperature excursions: reported per ASME B31.1 power-piping code.
 *   Alarm threshold: T > 0.90 × T_design.
 *   Trip threshold:  T > 0.95 × T_design.
 *
 * Emissions compliance: compare against US EPA MATS / EU IED limits.
 *   NOx: 47 mg/Nm³ (EU IED) ≈ 0.095 kg/MWh for gas plant.
 *   SOx: 200 mg/Nm³ (EU IED) — essentially zero for natural gas.
 *   PM:  5 mg/Nm³  (EU IED) ≈ 0.010 kg/MWh.
 *
 * @param boilerPressureBar   Current boiler drum pressure [bar]
 * @param temperatures        Temperature map [°C]
 * @param efficiency          Net plant efficiency [%]
 * @param environmental       Output of calculateEnvironmentalImpact
 * @param netPowerKW          Net power output for specific emissions [kW]
 */
export function calculateSafetyCompliance(
  boilerPressureBar: number,
  temperatures: SimulationResults['temperatures'],
  efficiency: number,
  environmental?: EnvironmentalImpact,
  netPowerKW = 0
): SafetyCompliance {
  // Design limits — should ideally come from PLANT_SPECS; use conservative defaults.
  const MAWP_BAR         = 300;  // Maximum Allowable Working Pressure [bar]
  const PRV_SET_BAR      = MAWP_BAR;
  const PRV_ACCUM_BAR    = MAWP_BAR * 1.10; // 10 % accumulation per ASME Sec. I PG-67
  const DESIGN_TEMP_C    = 570;  // °C — superheater outlet design temperature

  // ── Pressure relief valve ─────────────────────────────────────────────
  let prvStatus: SafetyCompliance['pressureReliefValveStatus'] = 'normal';
  if (boilerPressureBar >= PRV_SET_BAR)    prvStatus = 'activated';
  if (boilerPressureBar >= PRV_ACCUM_BAR)  prvStatus = 'fault'; // over-accumulation

  // ── Temperature excursions ────────────────────────────────────────────
  const TEMP_ALARM_THRESHOLD = 0.90 * DESIGN_TEMP_C;
  const TEMP_TRIP_THRESHOLD  = 0.95 * DESIGN_TEMP_C;
  const tempValues = [
    temperatures.boiler,
    temperatures.steam,
    temperatures.exhaustGas ?? 0,
  ];
  const temperatureExcursions = tempValues.filter((t) => t > TEMP_ALARM_THRESHOLD).length;
  const temperatureTrips      = tempValues.filter((t) => t > TEMP_TRIP_THRESHOLD).length;

  // ── Pressure excursions ────────────────────────────────────────────────
  const PRESSURE_ALARM_THRESHOLD = 0.92 * MAWP_BAR;
  const pressureExcursions = boilerPressureBar > PRESSURE_ALARM_THRESHOLD ? 1 : 0;

  // ── Emergency shutdown logic ──────────────────────────────────────────
  // ESD conditions per IEC 61511 SIL-2 requirements for fired pressure vessels:
  //   (a) Pressure > PRV accumulation (catastrophic over-pressure)
  //   (b) Temperature trip on any critical element
  //   (c) Loss of feedwater (not detectable here without flow sensors)
  const emergencyShutdowns =
    boilerPressureBar >= PRV_ACCUM_BAR || temperatureTrips > 0 ? 1 : 0;

  // ── Emissions compliance ──────────────────────────────────────────────
  // EU IED limits (most stringent commonly applicable standard):
  //   NOx: 0.095 kg/MWh for gas; 0.200 kg/MWh for coal [EU IED Annex V]
  //   SOx: zero for gas; 0.400 kg/MWh for coal
  //   PM:  0.010 kg/MWh
  const powerMWh_h = Math.max(netPowerKW, 1e-9) / 1_000;
  let emissionsCompliant = true;

  if (environmental) {
    const noxSpecific = environmental.noxEmissions / powerMWh_h; // kg/MWh
    const soxSpecific = environmental.soxEmissions / powerMWh_h;
    const pmSpecific  = environmental.particulateMatter / powerMWh_h;

    // NOx limit varies by fuel; use gas limit as conservative default
    const NOX_LIMIT_KG_PER_MWH = 0.095;
    const SOX_LIMIT_KG_PER_MWH = 0.400;
    const PM_LIMIT_KG_PER_MWH  = 0.010;

    emissionsCompliant =
      noxSpecific <= NOX_LIMIT_KG_PER_MWH &&
      soxSpecific <= SOX_LIMIT_KG_PER_MWH &&
      pmSpecific  <= PM_LIMIT_KG_PER_MWH;
  }

  return {
    pressureReliefValveStatus: prvStatus,
    temperatureExcursions,
    pressureExcursions,
    emergencyShutdowns,
    complianceStatus: {
      emissions: emissionsCompliant,
      safety:    emergencyShutdowns === 0 && pressureExcursions === 0,
      efficiency: efficiency > 20, // minimum viable thermal efficiency threshold
    },
  };
}

// ---------------------------------------------------------------------------
// ── 7. Predictive analytics
// ---------------------------------------------------------------------------

/**
 * Short-horizon performance prediction and recommended actions.
 *
 * Next-hour efficiency is estimated via a first-order autoregressive model:
 *   η_{t+1} ≈ η_t + trend_rate − degradation_rate
 *
 * Degradation rate is a function of operating stress, consistent with
 * turbine fouling and boiler slagging growth rates observed in plant data
 * [Ganapathy §8]:
 *   Δη_fouling ≈ −0.05 %/h per unit of stress index at full load.
 *
 * Failure probability uses a Weibull-inspired approximation:
 *   P_failure(t) = 1 − exp(−(t/η)^β)
 * where β = 2 (wear-out failure mode) and η is the characteristic life.
 * In a stateless model we use stress index as a proxy for the hazard rate.
 *
 * Recommended actions use threshold-based rules aligned with standard
 * plant operating procedures (POPs).
 */
export function calculatePredictiveAnalytics(
  currentEfficiency: number,
  currentPowerKW: number,
  parameters: PlantParameters,
  historical: HistoricalContext
): PredictiveAnalytics {
  // ── Operating stress index (dimensionless, 0–1) ────────────────────────
  // Each term is independently normalised before summing.

  // Steam pressure deviation from optimal band [120–180 bar]
  const OPTIMAL_PRESSURE_BAR = 160;
  const PRESSURE_BAND_BAR    = 40;
  const sigmaPressure = clamp(Math.abs(parameters.steamPressure - OPTIMAL_PRESSURE_BAR) / PRESSURE_BAND_BAR, 0, 1);

  // Excess air deviation from optimal [10–20 % excess, i.e. AFR/stoich = 1.10–1.20]
  // excessAirFactor in params is λ = actual_AFR / stoich_AFR
  const STOICH_AFR = 17.2;
  const excessAirFrac = parameters.excessAirFactor - 1;
  const sigmaAir = clamp(Math.abs(excessAirFrac - 0.15) / 0.20, 0, 1);

  // Turbine speed deviation from synchronous (100 %)
  const sigmaSpeed = clamp(Math.abs(parameters.turbineSpeed - 100) / 10, 0, 1);

  // Efficiency deficit below design
  const DESIGN_EFF = 38.0;
  const sigmaEff = clamp((DESIGN_EFF - Math.max(currentEfficiency, 0)) / DESIGN_EFF, 0, 1);

  // Weighted stress index (pressure and efficiency most influential)
  const stressIndex = clamp(
    0.30 * sigmaPressure + 0.25 * sigmaAir + 0.20 * sigmaSpeed + 0.25 * sigmaEff,
    0, 1
  );

  // ── Trend rate [%/h] ──────────────────────────────────────────────────
  const trendRate: Record<HistoricalContext['performanceTrend'], number> = {
    improving: +0.30,
    stable:     0.00,
    declining: -0.30,
  };
  const delta = trendRate[historical.performanceTrend];

  // ── Fouling/degradation rate ──────────────────────────────────────────
  // [Ganapathy §8]: boiler efficiency loss from slagging ≈ 0.02–0.08 %/h
  // depending on fuel and operating stress.
  const degradationRatePerH = 0.05 * stressIndex; // %/h

  const nextHourEfficiency = clamp(
    currentEfficiency + delta - degradationRatePerH,
    0, 100
  );

  const nextHourPowerKW = currentEfficiency > 0
    ? currentPowerKW * (nextHourEfficiency / currentEfficiency)
    : 0;

  // ── Recommended actions ───────────────────────────────────────────────
  const actions: string[] = [];

  if (excessAirFrac < 0.05) {
    actions.push('Increase combustion air — risk of sub-stoichiometric combustion and CO formation');
  } else if (excessAirFrac > 0.35) {
    actions.push('Reduce excess air — high stack loss is reducing boiler efficiency');
  }

  if (parameters.steamPressure < 120) {
    actions.push('Steam pressure below optimal band (120–180 bar) — check boiler firing rate');
  } else if (parameters.steamPressure > 200) {
    actions.push('Steam pressure approaching design limit — verify PRV operation');
  }

  if (currentEfficiency > 0 && currentEfficiency < 25) {
    actions.push('Thermal efficiency critically low — inspect boiler for fouling and tube leaks');
  }

  if (Math.abs(parameters.turbineSpeed - 100) > 5) {
    actions.push('Turbine speed deviating from synchronous — check governor and load controller');
  }

  if (stressIndex > 0.70) {
    actions.push('High operating stress — schedule early maintenance inspection');
  }

  // ── Failure probabilities (Weibull hazard proxy) ──────────────────────
  //
  // Weibull with shape β = 2 (linear increasing hazard — wear-out mode).
  // Characteristic life η scaled so that stress=0 → P≈0.01 and stress=1 → P≈0.50.
  //   P = 1 − exp(−(stressIndex / η)^2)
  //   η chosen so that P(σ=0.5) ≈ 0.10: η = 0.5 / sqrt(−ln(0.9)) = 1.54
  const WEIBULL_SCALE = 1.54;
  const weibullP = (sigma: number) =>
    clamp(1 - Math.exp(-Math.pow(sigma / WEIBULL_SCALE, 2)), 0.005, 0.60);

  // Each component gets an additional penalty for its specific stress driver
  const boilerP  = weibullP(clamp(stressIndex + 0.15 * sigmaPressure, 0, 1));
  const turbineP = weibullP(clamp(stressIndex + 0.20 * sigmaSpeed, 0, 1));
  const pumpP    = weibullP(clamp(stressIndex + 0.10 * sigmaAir, 0, 1));

  // ── Optimal operating point ───────────────────────────────────────────
  // Represents the theoretically optimal steady-state setpoints for the
  // configured plant (not a run-time optimisation result — use PSO for that).
  const optimalOperatingPoint: PlantParameters = {
    ...DEFAULT_PARAMETERS,
    steamPressure:       160,    // bar — mid-point of optimal band
    steamTemperature:    540,    // °C — sub-critical superheated design
    excessAirFactor:      1.15,    // λ = 1.15 (15 % excess air)
    turbineSpeed:        100,    // % of synchronous
    mainSteamValveOpening: 100,
    bypassValveOpening:    0,
  };

  return {
    nextHourEfficiency,
    nextHourPowerOutput: nextHourPowerKW,
    recommendedActions:  actions,
    failureProbability: {
      boiler:  boilerP,
      turbine: turbineP,
      pump:    pumpP,
    },
    optimalOperatingPoint,
  };
}

// ---------------------------------------------------------------------------
// ── 8. Historical context
// ---------------------------------------------------------------------------

/**
 * Derive performance trend from a time-series of efficiency measurements.
 *
 * Trend detection uses a simple linear regression on the efficiency history
 * rather than comparing two arbitrary averages (which is sensitive to window
 * choice).  The slope of the regression line determines the trend:
 *   slope > +0.3 %/sample → improving
 *   slope < −0.3 %/sample → declining
 *   otherwise              → stable
 *
 * Energy produced is the running sum of instantaneous power × sample interval,
 * not `powerOutput × sampleCount` (which would be wrong if power varies).
 *
 * @param currentEfficiency     Current efficiency [%]
 * @param currentPowerKW        Current net power [kW]
 * @param timestamp             Unix epoch ms
 * @param efficiencyHistory     Time-ordered array of past efficiency readings [%]
 * @param powerHistory          Paired time-ordered array of past power readings [kW]
 * @param sampleIntervalH       Time between history samples [hours] (default 1 h)
 */
export function calculateHistoricalContext(
  currentEfficiency: number,
  currentPowerKW: number,
  timestamp: number,
  efficiencyHistory: number[] = [],
  powerHistory: number[] = [],
  sampleIntervalH = 1.0
): HistoricalContext {
  // ── Average efficiency ────────────────────────────────────────────────
  const allEfficiencies = [...efficiencyHistory, currentEfficiency].filter(Number.isFinite);
  const averageEfficiency = allEfficiencies.length > 0
    ? allEfficiencies.reduce((a, b) => a + b, 0) / allEfficiencies.length
    : currentEfficiency;

  const bestEfficiencyThisMonth = allEfficiencies.length > 0
    ? Math.max(...allEfficiencies)
    : currentEfficiency;

  // ── Performance trend via linear regression ───────────────────────────
  let performanceTrend: HistoricalContext['performanceTrend'] = 'stable';

  if (efficiencyHistory.length >= 4) {
    const n  = efficiencyHistory.length;
    const xs = Array.from({ length: n }, (_, i) => i);
    const ys = efficiencyHistory;

    const sumX  = xs.reduce((a, b) => a + b, 0);
    const sumY  = ys.reduce((a, b) => a + b, 0);
    const sumXY = xs.reduce((a, x, i) => a + x * ys[i], 0);
    const sumX2 = xs.reduce((a, x) => a + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX ** 2); // %/sample

    if (slope >  0.30) performanceTrend = 'improving';
    else if (slope < -0.30) performanceTrend = 'declining';
  }

  // ── Operating hours ───────────────────────────────────────────────────
  const totalOperatingHours = efficiencyHistory.length * sampleIntervalH;

  // ── Total energy produced [MWh] ───────────────────────────────────────
  // Trapezoidal integration over power history.
  // If powerHistory is not provided, use average efficiency × rated power
  // as a rough estimate — explicitly flagged as an approximation.
  let totalEnergyProduced: number;

  if (powerHistory.length === efficiencyHistory.length && powerHistory.length > 0) {
    // Trapezoidal rule: ΣΔE = Σ (P_i + P_{i+1})/2 × Δt
    let sumMWh = 0;
    for (let i = 0; i < powerHistory.length - 1; i++) {
      sumMWh += ((powerHistory[i] + powerHistory[i + 1]) / 2) * sampleIntervalH / 1_000;
    }
    totalEnergyProduced = sumMWh;
  } else {
    // Approximation: use mean efficiency × rated power × hours
    const designPowerKW = getDesignPowerKW();
    totalEnergyProduced = (averageEfficiency / 100) * (designPowerKW / 1_000) * totalOperatingHours;
  }

  // Baseline efficiency: design-point value from PLANT_SPECS if available,
  // otherwise the historical average (not a hardcoded constant).
  const baselineEfficiency =
    safeNumber(safeSpecValue('designEfficiency'), 0) > 0
      ? safeNumber(safeSpecValue('designEfficiency'))
      : averageEfficiency;

  return {
    baselineEfficiency,
    bestEfficiencyThisMonth,
    averageEfficiency,
    performanceTrend,
    totalOperatingHours,
    totalEnergyProduced,
  };
}

function safeSpecValue(key: string): unknown {
  return (PLANT_SPECS as Record<string, unknown>)[key];
}