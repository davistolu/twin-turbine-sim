/**
 * Feedwater pump model
 *
 * Models a motor- or turbine-driven boiler feedwater pump (BFP) taking
 * suction from the deaerator storage tank and discharging into the
 * boiler feed line.
 *
 * Thermodynamic sign convention
 * ──────────────────────────────
 *   All pressures  : bar (absolute)
 *   All temperatures: °C
 *   All flows      : kg/s
 *   All power      : kW
 *   Specific volume : m³/kg  (liquid water, nearly incompressible)
 *   Specific enthalpy: kJ/kg
 *
 * Key references
 * ──────────────
 *   • ASME PTC 8.2 — Centrifugal Pumps
 *   • Çengel & Boles, Thermodynamics (8th ed.), §9-2
 *   • Kaplan & Streeter, Fluid Mechanics §12 (affinity laws)
 *   • Hydraulic Institute Standards, 14th ed. (NPSH definitions)
 */

import { ComponentState, PlantParameters } from '../types';
import { EFFICIENCY_CURVES } from '@/lib/constants';

// ─── Constants ────────────────────────────────────────────────────────────────

const WATER_DENSITY_KG_M3    = 958;   // kg/m³  at ~100 °C (deaerator outlet)
const WATER_SPECIFIC_VOL_M3_KG = 1 / WATER_DENSITY_KG_M3; // m³/kg  ≈ 0.001043
const WATER_CP_KJ_KG_K       = 4.22;  // kJ/(kg·K) at ~100 °C
const GRAVITY_M_S2           = 9.81;  // m/s²

// Deaerator operating conditions (standard atmospheric-pressure DA)
// Typical range: 1.2–2.0 bar abs; 1.2 bar → T_sat ≈ 105 °C
const DEAERATOR_PRESSURE_BAR  = 1.2;  // bar abs
const DEAERATOR_TEMP_C        = 105;  // °C  (saturated liquid at 1.2 bar)

// ─── Public types ─────────────────────────────────────────────────────────────

export interface PumpOutput extends ComponentState {
  /** Actual feedwater mass flow delivered to boiler [kg/s] */
  feedwaterFlow: number;
  /** Pump discharge pressure [bar abs] */
  dischargePressure: number;
  /** Shaft power drawn by the pump [kW] */
  powerRequired: number;
  /** Pump hydraulic efficiency [%] */
  pumpEff: number;
  /** Feedwater temperature leaving the pump [°C] */
  dischargeTemp: number;
  /** Available NPSH at pump suction [m] */
  npshaM: number;
  /** True when NPSHa > NPSHr + 0.5 m safety margin */
  npshSafe: boolean;
}

export interface PumpCurvePoint {
  flowKgS: number;
  headM: number;
  powerKW: number;
  efficiencyPct: number;
}

export interface NPSHResult {
  /** Net positive suction head available [m] */
  npshaM: number;
  /** Estimated required NPSH for this pump [m] — see note in calculateNPSH */
  npshrM: number;
  /** True when NPSHa ≥ NPSHr + margin */
  cavitationSafe: boolean;
  /** Safety margin = NPSHa − NPSHr [m] */
  marginM: number;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Approximate vapour pressure of water [bar] using the
 * Antoine equation (valid 60–150 °C, error < 0.5 %).
 *   log₁₀(P_vap [mmHg]) = 8.07131 − 1730.63 / (233.426 + T[°C])
 * Converted to bar: 1 mmHg = 1.33322 × 10⁻³ bar.
 */
function vapourPressureBar(tempC: number): number {
  const log10P_mmHg = 8.07131 - 1730.63 / (233.426 + tempC);
  return Math.pow(10, log10P_mmHg) * 1.33322e-3;
}

// ─── Main simulation ──────────────────────────────────────────────────────────

/**
 * Simulate feedwater pump operation.
 *
 * @param shaftPowerAvailable  Mechanical power available to drive the pump [kW].
 *                             For a turbine-driven BFP this is the bleed-off
 *                             shaft fraction; for motor-driven, it is the
 *                             electrical supply capacity.
 * @param params               Plant operating parameters.
 */
export function simulatePump(
  shaftPowerAvailable: number,
  params: PlantParameters
): PumpOutput {
  const desiredFlow   = Math.max(0, params.feedwaterFlow); // kg/s
  const boilerPressure = Math.max(1, params.steamPressure); // bar abs

  // ── Suction conditions (deaerator outlet) ───────────────────────────────
  // The pump takes suction from the deaerator storage tank at near-saturation
  // conditions.  Using condenser pressure (~0.05 bar) here would be wrong —
  // the condensate extraction pump (CEP) handles that stage; the BFP sees
  // deaerator outlet conditions.
  const inletPressure = DEAERATOR_PRESSURE_BAR; // bar abs
  const inletTemp     = DEAERATOR_TEMP_C;       // °C

  // ── Required discharge pressure ─────────────────────────────────────────
  // Discharge must overcome boiler drum pressure plus:
  //   • Control valve drop : ~5 % of differential  (typical BFW regulating valve)
  //   • Pipeline friction  : ~3 % of boiler pressure (scales with flow², but
  //                          at rated flow this is a well-established rule of
  //                          thumb; re-evaluate if flow is far from design)
  //   • Economiser & drum  : fixed 4 bar allowance
  // Total margin is clamped to a physically plausible 5–20 bar.
  const frictionAllowance  = boilerPressure * 0.03;           // bar
  const controlValveDrop   = (boilerPressure - inletPressure) * 0.05; // bar
  const economiserMargin   = 4.0;                              // bar
  const totalMargin        = clamp(
    frictionAllowance + controlValveDrop + economiserMargin,
    5, 20
  );
  const targetDischargePressure = boilerPressure + totalMargin; // bar abs

  // ── Pump hydraulic efficiency ────────────────────────────────────────────
  const pumpEff = clamp(EFFICIENCY_CURVES.pumpEfficiency(params.pumpSpeed), 35, 88); // %

  // ── Isentropic (ideal) specific work  [kJ/kg] ───────────────────────────
  // For an incompressible liquid: w_s = v · ΔP
  //   v  [m³/kg]  × ΔP [kPa] = kJ/kg  (1 kPa·m³ = 1 kJ)
  const targetDeltaP_kPa = Math.max(0, targetDischargePressure - inletPressure) * 100;
  const isentropicWork_kJperKg = WATER_SPECIFIC_VOL_M3_KG * targetDeltaP_kPa; // kJ/kg

  // Actual shaft work per kg accounts for pump inefficiency:
  //   w_actual = w_isentropic / η_pump
  const actualWork_kJperKg = isentropicWork_kJperKg / (pumpEff / 100);

  // ── Shaft power required at desired flow ────────────────────────────────
  // P = ṁ · w_actual   [kg/s × kJ/kg = kW]
  const requiredPower = desiredFlow > 0 ? desiredFlow * actualWork_kJperKg : 0;

  // ── Power available (mechanical transmission losses ~3 %) ───────────────
  const transmissionEff   = 0.97; // coupling / gearbox mechanical efficiency
  const mechanicalPowerAvailable = Math.max(0, shaftPowerAvailable * transmissionEff);

  // ── Delivered power and achievable flow ─────────────────────────────────
  // If available power < required power, flow is throttled back; discharge
  // pressure follows the pump affinity law (H ∝ Q²) rather than staying fixed.
  const deliveredPower   = Math.min(requiredPower, mechanicalPowerAvailable);

  // Invert the power equation to get achievable flow at delivered power:
  //   P = ṁ · w_actual  →  ṁ = P / w_actual
  const achievableFlow =
    actualWork_kJperKg > 0 ? deliveredPower / actualWork_kJperKg : 0;

  const actualFlow = clamp(achievableFlow, 0, desiredFlow);

  // ── Actual discharge pressure (affinity: H ∝ Q²) ────────────────────────
  // If flow is reduced from design, discharge head falls proportionally to Q².
  const flowRatio = desiredFlow > 0 ? clamp(actualFlow / desiredFlow, 0, 1) : 0;
  const actualDeltaP_kPa  = targetDeltaP_kPa * (flowRatio * flowRatio);
  const actualDischargePressure = inletPressure + actualDeltaP_kPa / 100; // bar abs

  // ── Discharge temperature ────────────────────────────────────────────────
  // From the first law for an adiabatic pump:
  //   ΔT = w_actual / cp = (v · ΔP / η_pump) / cp
  // This is typically 1–5 °C for a well-maintained feedwater pump.
  const actualDeltaP_actual_kPa = Math.max(0, actualDischargePressure - inletPressure) * 100;
  const actualIsentropicWork     = WATER_SPECIFIC_VOL_M3_KG * actualDeltaP_actual_kPa;
  const actualShaftWorkPerKg     = actualIsentropicWork / (pumpEff / 100);
  const deltaT                   = actualShaftWorkPerKg / WATER_CP_KJ_KG_K;
  const dischargeTemp            = inletTemp + deltaT;

  // ── NPSH available ───────────────────────────────────────────────────────
  const npsh = calculateNPSH(inletPressure, inletTemp, params.suctionHeadM ?? 2.0);

  return {
    temperature:       dischargeTemp,
    pressure:          actualDischargePressure,
    massFlow:          actualFlow,
    feedwaterFlow:     actualFlow,
    dischargePressure: actualDischargePressure,
    powerRequired:     deliveredPower,
    power:             deliveredPower,
    pumpEff,
    efficiency:        pumpEff,
    dischargeTemp,
    npshaM:            npsh.npshaM,
    npshSafe:          npsh.cavitationSafe,
  };
}

// ─── Pump H-Q curve ───────────────────────────────────────────────────────────

/**
 * Generate pump curve points using the centrifugal affinity laws.
 *
 * Affinity laws (for geometrically similar operating points):
 *   Q  ∝ N       (flow scales with speed)
 *   H  ∝ N²      (head scales with speed squared)
 *   P  ∝ N³      (power scales with speed cubed)
 *
 * The reference H-Q shape at 100 % speed is modelled as:
 *   H(Q) = H₀ · (1 − k · (Q / Q_design)²)
 * where H₀ is shutoff head and k = 0.35 gives a moderately rising curve
 * (consistent with a single-stage centrifugal pump used in BFW service).
 *
 * @param pumpSpeed       Pump speed as a percentage of rated speed [%]
 * @param designFlowKgS   Design (rated) flow at 100 % speed [kg/s]
 * @param designHeadM     Design head at rated flow and speed [m]
 * @param points          Number of curve points to generate (default 20)
 */
export function getPumpCurve(
  pumpSpeed: number,
  designFlowKgS: number = 200,
  designHeadM: number   = 600,
  points: number        = 20
): PumpCurvePoint[] {
  const speedFraction = clamp(pumpSpeed / 100, 0.2, 1.2);

  // Affinity-law scaled design point
  const scaledFlow = designFlowKgS * speedFraction;         // kg/s
  const scaledHead = designHeadM   * speedFraction ** 2;    // m
  const shutoffHead = scaledHead / (1 - 0.35);              // H at Q = 0

  const curve: PumpCurvePoint[] = [];

  for (let i = 0; i <= points; i++) {
    // Flow ranges from 0 to 130 % of scaled design flow
    const flowKgS = (i / points) * scaledFlow * 1.3;
    const normalizedFlow = scaledFlow > 0 ? flowKgS / scaledFlow : 0;

    // H-Q relationship: H = H₀ · (1 − 0.35 · (Q/Q_design)²)
    const headM = Math.max(0, shutoffHead * (1 - 0.35 * normalizedFlow ** 2));

    // Hydraulic power: P_hydraulic = ρ·g·Q·H  [kW]
    //   Q [m³/s] = flowKgS / ρ
    const flowM3S        = flowKgS / WATER_DENSITY_KG_M3;
    const hydraulicPower = (WATER_DENSITY_KG_M3 * GRAVITY_M_S2 * flowM3S * headM) / 1_000; // kW

    // Efficiency peaks near design point, falls off parabolically
    // (simplified Muschel curve; real data from manufacturer test sheet preferred)
    const effFraction = clamp(1 - 0.5 * (normalizedFlow - 1) ** 2, 0.3, 0.88);
    const shaftPower  = effFraction > 0 ? hydraulicPower / effFraction : 0;

    curve.push({
      flowKgS,
      headM,
      powerKW:        shaftPower,
      efficiencyPct:  effFraction * 100,
    });
  }

  return curve;
}

// ─── NPSH calculation ─────────────────────────────────────────────────────────

/**
 * Net Positive Suction Head — available (NPSHa) calculation.
 *
 * Definition (Hydraulic Institute):
 *   NPSHa = (P_suction − P_vapour) / (ρ·g) + v²/(2g) + z_suction
 *
 * where:
 *   P_suction  = absolute static pressure at pump suction flange [bar]
 *   P_vapour   = vapour pressure of the liquid at suction temperature [bar]
 *   v          = velocity at suction flange [m/s]  (velocity head term)
 *   z_suction  = static head from liquid surface to pump centreline [m]
 *
 * NPSHr (required) is a pump-specific characteristic.  In the absence of a
 * manufacturer's curve, a conservative estimate of 3 + 0.1·Q_design [m] is
 * used (Kaplan & Streeter, §12).  Always replace with the actual curve.
 *
 * @param suctionPressureBar  Absolute static pressure at pump suction [bar]
 * @param liquidTempC         Liquid temperature at suction [°C]
 * @param suctionHeadM        Static suction head (liquid-surface-to-pump [m]).
 *                            Positive = liquid surface above pump (flooded).
 * @param velocityHeadM       Velocity head at suction flange [m].  Default 0.3 m
 *                            (typical for a 200 mm suction nozzle at ~2 m/s).
 * @param designFlowKgS       Design flow for NPSHr estimate [kg/s]. Default 200.
 */
export function calculateNPSH(
  suctionPressureBar: number,
  liquidTempC: number,
  suctionHeadM: number,
  velocityHeadM: number  = 0.3,
  designFlowKgS: number  = 200
): NPSHResult {
  const P_vap    = vapourPressureBar(liquidTempC);        // bar abs
  const P_net    = Math.max(0, suctionPressureBar - P_vap); // bar (net suction pressure)

  // Convert net pressure to head [m]
  const pressureHeadM = (P_net * 100_000) / (WATER_DENSITY_KG_M3 * GRAVITY_M_S2);

  // NPSHa = pressure head + static head + velocity head
  const npshaM = pressureHeadM + suctionHeadM + velocityHeadM;

  // Conservative NPSHr estimate (replace with manufacturer curve in production)
  const npshrM = 3 + 0.1 * (designFlowKgS / WATER_DENSITY_KG_M3);

  const marginM          = npshaM - npshrM;
  const SAFETY_MARGIN_M  = 0.5; // HI-recommended minimum safety margin

  return {
    npshaM,
    npshrM,
    cavitationSafe: marginM >= SAFETY_MARGIN_M,
    marginM,
  };
}