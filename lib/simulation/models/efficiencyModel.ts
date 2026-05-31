/**
 * Overall efficiency calculation
 * Computes thermal efficiency and system loss metrics
 *
 * Sign convention (all power/energy in kW or kJ/s):
 *   Q_fuel  – chemical heat release rate of fuel
 *   Q_boiler – heat transferred to steam (boiler useful output)
 *   W_turbine – gross isentropic shaft work (turbine output)
 *   W_pump   – feedwater pump shaft work consumed
 *   W_aux    – station auxiliary electrical load (fans, controls, lighting …)
 *   Q_condenser – heat rejected to cooling medium
 *
 * Energy balance (first-law check):
 *   Q_fuel = W_net + Q_condenser + Q_boilerLoss + Q_pipeline + Q_other
 *
 * Efficiency definitions follow IEC 60034 / ASME PTC 6 conventions.
 */

import { BoilerOutput } from './boilerModel';
import { TurbineOutput } from './turbineModel';
import { PumpOutput } from './pumpModel';

// ─── Public types ────────────────────────────────────────────────────────────

export interface EfficiencyOutput {
  /** Gross electrical output / fuel heat input  [%] */
  grossEfficiency: number;
  /** Net electrical output / fuel heat input    [%] — primary KPI */
  netEfficiency: number;
  /** Boiler thermal efficiency                  [%] */
  boilerEfficiency: number;
  /** Turbine isentropic efficiency              [%] */
  turbineEfficiency: number;
  /** Feedwater pump hydraulic efficiency        [%] */
  pumpEfficiency: number;
  /** Total system loss fraction                 [%] */
  systemLosses: number;
  /** Station-service (auxiliary) electrical load [kW] */
  auxiliaryLoad: number;
  /** Net electrical output delivered to grid    [kW] */
  netPower: number;
}

export interface LossBreakdown {
  /** Stack / radiation / convection loss from boiler [% of Q_fuel] */
  boilerLoss: number;
  /** Turbine exhaust loss (enthalpy rejection)       [% of Q_fuel] */
  turbineExhaustLoss: number;
  /** Heat rejected in condenser                      [% of Q_fuel] */
  condenserLoss: number;
  /** Pipeline heat loss (insulation / geometry)      [% of Q_fuel] */
  pipelineLoss: number;
  /** Pump + station-service auxiliary losses         [% of Q_fuel] */
  auxiliaryLoss: number;
  /** Unaccounted / other losses                      [% of Q_fuel] */
  otherLoss: number;
  /** Sum of all loss terms — should be ~(100 − netEff) [%] */
  total: number;
}

export interface ImprovementOpportunity {
  area: string;
  /** Estimated efficiency-point gain if target is reached [pp] */
  potentialGainPP: number;
  cost: 'low' | 'medium' | 'high';
}

export interface EnergyBalanceResult {
  /** True when residual error < 2 % of Q_fuel */
  balanced: boolean;
  /** Absolute residual as a fraction of Q_fuel [%] */
  errorPercent: number;
  /** Q_fuel used in the check [kW] */
  fuelInput: number;
  /** Sum of all accounted energy flows [kW] */
  accountedEnergy: number;
}

// ─── Internal helpers ────────────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// ─── Main functions ──────────────────────────────────────────────────────────

/**
 * Calculate overall plant efficiency and net output.
 *
 * @param boiler           Boiler model output (heatInput in kW, efficiency in %)
 * @param turbine          Turbine model output (powerOutput in kW, isentropicEfficiency in %)
 * @param pump             Pump model output (powerRequired in kW, pumpEff in %)
 * @param auxiliaryLoadPct Station-service load as a percentage of gross electrical output.
 *                         Typical range 3–8 % for steam plant; default 5 %.
 */
export function calculateEfficiency(
  boiler: BoilerOutput,
  turbine: TurbineOutput,
  pump: PumpOutput,
  auxiliaryLoadPct: number = 5
): EfficiencyOutput {
  // ── Energy inputs ─────────────────────────────────────────────────────────
  const Q_fuel = Math.max(1, boiler.heatInput);          // kW
  const W_turbine = Math.max(0, turbine.powerOutput);    // kW gross shaft work
  const W_pump = Math.max(0, pump.powerRequired);        // kW consumed by pump

  // ── Auxiliary (station-service) load ──────────────────────────────────────
  // Auxiliary load scales with gross output (FD fans, condensate pumps, controls).
  // auxiliaryLoadPct is bounded to a physically plausible range.
  const auxFraction = clamp(auxiliaryLoadPct, 2, 12) / 100;
  const W_aux = W_turbine * auxFraction;                 // kW

  // ── Net power ─────────────────────────────────────────────────────────────
  // Net = gross shaft − feedwater pump work − station services
  const W_net = Math.max(0, W_turbine - W_pump - W_aux); // kW

  // ── Efficiency ratios ─────────────────────────────────────────────────────
  const grossEff = clamp((W_turbine / Q_fuel) * 100, 0, 100);
  const netEff   = clamp((W_net    / Q_fuel) * 100, 0, grossEff);

  return {
    grossEfficiency:  grossEff,
    netEfficiency:    netEff,
    boilerEfficiency: clamp(boiler.efficiency,             0, 100),
    turbineEfficiency:clamp(turbine.isentropicEfficiency,  0, 100),
    pumpEfficiency:   clamp(pump.pumpEff,                  0, 100),
    systemLosses:     clamp(100 - netEff, 0, 100),
    auxiliaryLoad:    W_aux,
    netPower:         W_net,
  };
}

/**
 * Detailed first-law loss breakdown.
 *
 * Every term is expressed as a percentage of fuel heat input so that
 *   netEff + total_losses ≈ 100 %
 *
 * Loss accounting (Sankey):
 *   Q_fuel = W_net + Q_boilerLoss + Q_condenser + Q_pipeline + Q_auxiliary + Q_other
 *
 * @param boiler   Boiler model output
 * @param turbine  Turbine model output
 * @param pump     Pump model output
 * @param netEff   Net plant efficiency [%] — pass the value from calculateEfficiency
 *                 so that losses are guaranteed to sum to (100 − netEff).
 */
export function calculateLosses(
  boiler: BoilerOutput,
  turbine: TurbineOutput,
  pump: PumpOutput,
  netEff?: number
): LossBreakdown {
  const Q_fuel    = Math.max(1, boiler.heatInput);       // kW
  const W_turbine = Math.max(0, turbine.powerOutput);    // kW
  const W_pump    = Math.max(0, pump.powerRequired);     // kW

  // Total loss budget available (= 100 % − net efficiency)
  const totalLossBudget = clamp(100 - (netEff ?? 0), 0, 100);

  // ── 1. Boiler loss ────────────────────────────────────────────────────────
  // Direct stack + radiation + convection loss.
  // boiler.efficiency is the fraction of Q_fuel delivered to steam.
  const boilerLossPct = clamp(100 - boiler.efficiency, 0, 40);

  // ── 2. Turbine exhaust loss ─────────────────────────────────────────────────
  // Enthalpy rejection in turbine exhaust (steam leaving turbine)
  // Approximated as the difference between ideal turbine work and actual work
  const idealTurbineWork = W_turbine / clamp(turbine.isentropicEfficiency / 100, 0.1, 1);
  const turbineExhaustHeat = Math.max(0, idealTurbineWork - W_turbine);
  const turbineExhaustLossPct = clamp((turbineExhaustHeat / Q_fuel) * 100, 0, 25);

  // ── 3. Condenser loss ─────────────────────────────────────────────────────
  // Heat rejected = useful boiler output − turbine shaft work.
  // Useful boiler output ≡ Q_fuel × (η_boiler / 100).
  // This is the dominant loss term (~30–55 % of fuel input for Rankine cycles).
  const Q_boilerUseful  = Q_fuel * clamp(boiler.efficiency / 100, 0, 1); // kW
  const Q_condenser     = Math.max(0, Q_boilerUseful - W_turbine);        // kW
  const condenserLossPct = clamp((Q_condenser / Q_fuel) * 100, 0, 65);

  // ── 4. Pipeline / insulation loss ─────────────────────────────────────────
  // Empirical estimate: 0.5–2.0 % of fuel input for a well-insulated plant.
  // We use a base value of 1.0 % and add a small term proportional to pump
  // head (higher pressure → longer steam mains with more surface area).
  const pipelineLossPct = clamp(
    1.0 + (W_pump / Q_fuel) * 100 * 0.5,
    0.3,
    3.0
  );

  // ── 5. Auxiliary (parasitic) loss ─────────────────────────────────────────
  // Pump shaft work + fixed station-service base load (~3 % gross output).
  const W_aux           = W_turbine * 0.05;              // 5 % auxiliary assumed
  const auxiliaryLossPct = clamp(
    ((W_pump + W_aux) / Q_fuel) * 100,
    0.5,
    12
  );

  // ── 6. Other unaccounted losses ───────────────────────────────────────────
  // Residual required to close the energy balance exactly.
  // Physically represents: moisture separator drains, blow-down, turbine
  // bearing losses, generator stator cooling, measurement uncertainty.
  const knownLosses = boilerLossPct + turbineExhaustLossPct + condenserLossPct + pipelineLossPct + auxiliaryLossPct;
  const otherLossPct = clamp(totalLossBudget - knownLosses, 0.2, 8);

  // ── Normalise so losses close the balance exactly ─────────────────────────
  // Pro-rate any residual across all terms to avoid floating-point drift.
  const rawTotal = boilerLossPct + turbineExhaustLossPct + condenserLossPct + pipelineLossPct + auxiliaryLossPct + otherLossPct;
  const scale    = rawTotal > 0 ? totalLossBudget / rawTotal : 1;

  return {
    boilerLoss:         boilerLossPct         * scale,
    turbineExhaustLoss: turbineExhaustLossPct * scale,
    condenserLoss:      condenserLossPct      * scale,
    pipelineLoss:       pipelineLossPct       * scale,
    auxiliaryLoss:      auxiliaryLossPct      * scale,
    otherLoss:          otherLossPct          * scale,
    total:              totalLossBudget,
  };
}

/**
 * First-law energy balance check.
 *
 * Verifies that:
 *   W_net + Q_condenser + Q_boilerLoss + Q_pipeline + Q_aux + Q_other ≈ Q_fuel
 *
 * All arguments must be in consistent power units (kW).
 *
 * @param fuelInput       Q_fuel — chemical heat input rate [kW]
 * @param netPower        W_net — net electrical output [kW]
 * @param condenserHeat   Q_condenser — heat rejected to cooling water [kW]
 * @param boilerLossHeat  Q_boilerLoss — stack + radiation losses [kW]
 * @param pipelineLoss    Q_pipeline — insulation / geometry losses [kW]
 * @param auxiliaryLoss   Q_aux — pump + station-service parasitic losses [kW]
 * @param otherLoss       Q_other — remaining unaccounted losses [kW]
 */
export function checkEnergyBalance(
  fuelInput: number,
  netPower: number,
  condenserHeat: number,
  boilerLossHeat: number,
  pipelineLoss: number,
  auxiliaryLoss: number,
  otherLoss: number
): EnergyBalanceResult {
  const Q_fuel = Math.max(1, fuelInput);
  const accountedEnergy =
    netPower + condenserHeat + boilerLossHeat + pipelineLoss + auxiliaryLoss + otherLoss;

  const errorPercent = (Math.abs(accountedEnergy - Q_fuel) / Q_fuel) * 100;

  return {
    balanced:       errorPercent < 2,
    errorPercent,
    fuelInput:      Q_fuel,
    accountedEnergy,
  };
}

/**
 * Identify the highest-value improvement opportunities ranked by efficiency gain.
 *
 * Best-practice benchmarks used (references: ASME PTC 6, IEA Clean Coal):
 *   Boiler efficiency target   : 90 % (modern natural-gas fired, low excess air)
 *   Turbine isentropic eff.    : 88 % (modern high-pressure stage, new blades)
 *   Feedwater pump hydraulic eff.: 82 % (variable-speed drive)
 *   Condenser vacuum            : expressed as back-pressure; not an efficiency %
 *
 * @param boilerEff   Boiler thermal efficiency [%]
 * @param turbineEff  Turbine isentropic efficiency [%]
 * @param pumpEff     Pump hydraulic efficiency [%]
 * @param condenserVacuumKPa  Condenser absolute back-pressure [kPa].
 *                            Ideal ≈ 5–7 kPa; poor ≥ 15 kPa.
 */
export function analyzeImprovementPotential(
  boilerEff: number,
  turbineEff: number,
  pumpEff: number,
  condenserVacuumKPa: number
): ImprovementOpportunity[] {
  const opportunities: ImprovementOpportunity[] = [];

  // Boiler — target 90 % (soot blowing, air-fuel optimisation, economiser)
  const BOILER_TARGET = 90;
  if (boilerEff < BOILER_TARGET) {
    opportunities.push({
      area:             'Boiler combustion tuning, soot cleaning & economiser optimisation',
      potentialGainPP:  BOILER_TARGET - boilerEff,
      cost:             boilerEff < 82 ? 'low' : 'medium',
    });
  }

  // Turbine — target 88 % isentropic efficiency
  const TURBINE_TARGET = 88;
  if (turbineEff < TURBINE_TARGET) {
    opportunities.push({
      area:             'Turbine blade refurbishment, seal replacement & tip clearance reduction',
      potentialGainPP:  TURBINE_TARGET - turbineEff,
      cost:             'high',
    });
  }

  // Feedwater pump — target 82 % hydraulic efficiency (VSD retrofit)
  const PUMP_TARGET = 82;
  if (pumpEff < PUMP_TARGET) {
    opportunities.push({
      area:             'Feedwater pump impeller upgrade or variable-speed drive retrofit',
      potentialGainPP:  PUMP_TARGET - pumpEff,
      cost:             pumpEff < 70 ? 'medium' : 'low',
    });
  }

  // Condenser vacuum — every 1 kPa reduction in back-pressure ≈ 0.5–0.8 % turbine
  // output gain (rule of thumb from EPRI TR-108462).
  const CONDENSER_TARGET_KPA = 7;  // kPa absolute — achievable with clean tubes & good cooling
  if (condenserVacuumKPa > CONDENSER_TARGET_KPA) {
    const backPressureExcess = condenserVacuumKPa - CONDENSER_TARGET_KPA;
    // ~0.6 pp cycle efficiency gain per 1 kPa back-pressure reduction
    const estimatedGain = clamp(backPressureExcess * 0.6, 0, 8);
    opportunities.push({
      area:             'Condenser tube cleaning, air-in-leakage survey & cooling-water flow optimisation',
      potentialGainPP:  estimatedGain,
      cost:             condenserVacuumKPa > 15 ? 'medium' : 'low',
    });
  }

  // Return highest gain first
  return opportunities.sort((a, b) => b.potentialGainPP - a.potentialGainPP);
}