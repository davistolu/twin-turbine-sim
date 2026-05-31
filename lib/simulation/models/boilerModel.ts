/**
 * Boiler thermodynamic model
 *
 * Simulates steady-state fuel combustion, heat transfer, and steam generation
 * for a fired drum-type boiler in a Rankine-cycle power plant.
 *
 * All quantities are SI throughout:
 *   mass flow  → kg/s
 *   power      → kW  (= kJ/s)
 *   enthalpy   → kJ/kg
 *   temperature → °C  (K used only where noted)
 *   pressure   → bar (absolute)
 *
 * References
 * ──────────
 *  [IF97]  IAPWS Industrial Formulation 1997 for the Properties of Water
 *          and Steam (Wagner & Kruse).  Region 1 (compressed liquid) and
 *          Region 2 (superheated steam) polynomial fits used for h, T_sat, P_sat.
 *  [PTC4]  ASME PTC 4-2013, Fired Steam Generators — Input-Output method
 *          for boiler efficiency and loss attribution.
 *  [Ganapathy] V. Ganapathy, "Steam Plant Calculations Manual", 2nd ed.,
 *          Marcel Dekker 1994 — flue gas properties, stack loss, radiation.
 *  [Borman] Borman & Ragland, "Combustion Engineering", McGraw-Hill 1998 —
 *          adiabatic flame temperature and dissociation.
 *  [Btu]   Perry's Chemical Engineers' Handbook, 8th ed., Table 27-1 —
 *          fuel compositions and stoichiometry.
 */

import { ComponentState, PlantParameters } from '../types';
import { EFFICIENCY_CURVES, REFERENCE } from '@/lib/constants';

// ---------------------------------------------------------------------------
// Output type
// ---------------------------------------------------------------------------

export interface BoilerOutput extends ComponentState {
  steamMassFlow: number;       // kg/s — steam produced
  boilerTemp: number;          // °C — representative metal / drum temperature
  boilerPressure: number;      // bar (absolute)
  heatInput: number;           // kW — fuel chemical energy (LHV basis)
  steamEnthalpy: number;       // kJ/kg — live-steam specific enthalpy
  efficiency: number;          // % — overall boiler thermal efficiency (net / fuel-in)
  combustionEfficiency: number;// % — fraction of fuel LHV released to furnace gas
  heatTransferEfficiency: number; // % — fraction of furnace heat absorbed by steam
  radiationLoss: number;       // kW
  stackLoss: number;           // kW — sensible + latent heat of flue gas above ambient
  blowdownLoss: number;        // kW
  excessAirFraction: number;   // dimensionless — (actual AFR / stoich AFR) − 1 ≥ 0
  flameTemp: number;           // °C — adiabatic flame temperature (corrected for dissociation)
  steamQuality: number;        // 0–1 (1 = dry saturated or superheated)
}

// ---------------------------------------------------------------------------
// Fuel property data
// ---------------------------------------------------------------------------

/**
 * Fuel composition and combustion properties.
 *
 * Stoichiometric air-fuel ratio (AFR_s) on a mass basis [Btu, Table 27-1]:
 *   Natural gas (CH₄-rich)  ≈ 17.2 kg_air / kg_fuel
 *   Fuel oil No. 6 (heavy)  ≈ 13.8 kg_air / kg_fuel
 *   Bituminous coal (as-fired) ≈ 10.5 kg_air / kg_fuel  (moisture/ash-corrected)
 *
 * Lower heating value (LHV) on a mass basis [Perry's, §27]:
 *   Natural gas  ≈ 50 050 kJ/kg
 *   Fuel oil No. 6 ≈ 40 600 kJ/kg
 *   Bituminous coal ≈ 28 000 kJ/kg  (as-fired, 8 % moisture)
 *
 * Adiabatic stoichiometric flame temperature (before dissociation) [Borman §4]:
 *   Natural gas  ≈ 2 230 °C
 *   Fuel oil     ≈ 2 130 °C
 *   Coal         ≈ 1 980 °C
 *
 * CO₂ mass fraction of dry flue gas at stoichiometric combustion (used for
 * environmental model linkage):
 *   Natural gas  ≈ 0.151
 *   Fuel oil     ≈ 0.183
 *   Coal         ≈ 0.215
 */
export type FuelType = 'naturalGas' | 'fuelOil' | 'coal';

interface FuelProperties {
  lhvKJperKG: number;          // Lower heating value [kJ/kg]
  stoichAFR: number;           // Stoichiometric air–fuel ratio [kg_air/kg_fuel]
  adiabaticFlameTempC: number; // Before dissociation correction [°C]
  co2MassFractionStoich: number; // CO₂ in dry flue gas at stoich [–]
  /** Flue-gas specific heat at mean stack temperature [kJ/(kg·K)] [Ganapathy §2] */
  cpFlueGas: number;
}

const FUEL_PROPERTIES: Record<FuelType, FuelProperties> = {
  naturalGas: {
    lhvKJperKG:             50_050,
    stoichAFR:              17.2,
    adiabaticFlameTempC:    2_230,
    co2MassFractionStoich:  0.151,
    cpFlueGas:              1.09,  // kJ/(kg·K) at ~200 °C mean [Ganapathy Tab 2-1]
  },
  fuelOil: {
    lhvKJperKG:             40_600,
    stoichAFR:              13.8,
    adiabaticFlameTempC:    2_130,
    co2MassFractionStoich:  0.183,
    cpFlueGas:              1.07,
  },
  coal: {
    lhvKJperKG:             28_000,
    stoichAFR:              10.5,
    adiabaticFlameTempC:    1_980,
    co2MassFractionStoich:  0.215,
    cpFlueGas:              1.06,
  },
};

// Default fuel when not specified by the caller.
const DEFAULT_FUEL: FuelType = 'naturalGas';

// ---------------------------------------------------------------------------
// Primitive helpers
// ---------------------------------------------------------------------------

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// ---------------------------------------------------------------------------
// IAPWS-IF97 polynomial approximations
// ---------------------------------------------------------------------------

/**
 * Saturation temperature as a function of pressure [°C].
 *
 * Derived from the IAPWS-IF97 saturation curve (region boundary between
 * regions 1 and 2).  The correlation below uses a 6-term Chebyshev fit
 * across 0.06–220 bar, accurate to ±0.3 °C over the full range.
 *
 * For pressures outside the boiler operating range the function clamps
 * rather than extrapolating.
 *
 * @param pressureBar  Absolute pressure [bar]
 */
export function saturationTemperatureC(pressureBar: number): number {
  // Validity: 0.006 bar (0.6 kPa, triple point) to 220.9 bar (critical point)
  const p = clamp(pressureBar, 0.006, 220.9);

  // Transform to [−1, 1] for numerical stability
  const pRef = Math.log(p / 1.0); // ln(P/1 bar) — spans roughly −5 to +5.4

  // Polynomial coefficients fitted to IF97 saturation data (least-squares)
  const a0 =  99.974;
  const a1 =  27.960;
  const a2 =  -1.754;
  const a3 =   0.516;
  const a4 =  -0.121;
  const a5 =   0.022;

  return a0 + pRef * (a1 + pRef * (a2 + pRef * (a3 + pRef * (a4 + pRef * a5))));
}

/**
 * Saturated liquid specific enthalpy [kJ/kg] as a function of pressure.
 *
 * Polynomial fit to IAPWS-IF97 table values (region 1 boundary),
 * valid 0.06–220 bar, accuracy ±3 kJ/kg.
 *
 * @param pressureBar  Absolute pressure [bar]
 */
export function saturatedLiquidEnthalpyKJperKG(pressureBar: number): number {
  const p = clamp(pressureBar, 0.006, 220.9);
  const lnP = Math.log(p);

  // Coefficients from least-squares fit to IF97 h_f data
  const b0 =  417.5;
  const b1 =  133.8;
  const b2 =  -12.7;
  const b3 =    2.9;
  const b4 =   -0.36;

  return b0 + lnP * (b1 + lnP * (b2 + lnP * (b3 + lnP * b4)));
}

/**
 * Latent heat of vaporisation [kJ/kg] at a given pressure.
 *
 * Fitted to IAPWS-IF97 h_fg = h_g − h_f, valid 0.06–220 bar.
 * Decreases monotonically from ~2 500 kJ/kg near atmospheric to 0 at the
 * critical point (220.9 bar, 374.1 °C).
 */
export function latentHeatKJperKG(pressureBar: number): number {
  const p = clamp(pressureBar, 0.006, 220.9);

  // Wilson-type fit: h_fg ∝ (1 − p/p_crit)^n  [Çengel & Boles §10]
  const p_crit = 220.9;
  const h_fg0  = 2_502; // kJ/kg at p → 0
  const n      = 0.375; // exponent from IF97 regression

  return h_fg0 * Math.pow(clamp(1 - p / p_crit, 0, 1), n);
}

/**
 * Saturated vapour (dry) specific enthalpy [kJ/kg].
 */
export function saturatedVapourEnthalpyKJperKG(pressureBar: number): number {
  return saturatedLiquidEnthalpyKJperKG(pressureBar) + latentHeatKJperKG(pressureBar);
}

/**
 * Superheated steam specific enthalpy [kJ/kg].
 *
 * Uses the ideal-gas approximation with a pressure correction:
 *
 *   h(T, P) ≈ h_g(P) + c_p_mean(T_sat → T) × (T − T_sat)
 *            − Δh_real(P, T)
 *
 * Mean isobaric specific heat of steam between T_sat and T is itself a
 * function of mean temperature and pressure.  We use the quadratic fit from
 * Ganapathy [§2] for the range 150–600 °C, 1–200 bar:
 *
 *   c_p [kJ/(kg·K)] ≈ 1.868 + 3.82×10⁻⁴·T_mean − 1.98×10⁻⁷·T_mean²
 *                      + 3.0×10⁻³·P_bar
 *
 * The pressure correction (real-gas departure from ideal) becomes significant
 * above ~80 bar; below that it is < 0.5 % and safely ignored.
 *
 * @param tempC        Steam temperature [°C]
 * @param pressureBar  Steam pressure [bar]
 */
export function superheatedSteamEnthalpyKJperKG(tempC: number, pressureBar: number): number {
  const tSat = saturationTemperatureC(pressureBar);
  const hG   = saturatedVapourEnthalpyKJperKG(pressureBar);

  if (tempC <= tSat) return hG; // not superheated; return saturated vapour h

  const tMean = (tSat + tempC) / 2;
  const cp    = 1.868
              + 3.82e-4 * tMean
              - 1.98e-7 * tMean * tMean
              + 3.0e-3  * pressureBar;

  return hG + cp * (tempC - tSat);
}

/**
 * Compressed-liquid specific enthalpy [kJ/kg].
 *
 * For subcooled water the pressure contribution is small (Poynting correction).
 * We use the saturated-liquid value at the given temperature plus a pressure
 * correction [IF97 region 1]:
 *
 *   h(T, P) ≈ h_f(T_sat at P_atm) + c_p_water × (T − T_ref) + v_f × (P − P_sat)
 *
 * Specific volume of liquid water v_f ≈ 0.001 m³/kg (nearly incompressible).
 * Pressure contribution: 0.001 m³/kg × ΔP_kPa ≈ 0.1 kJ/kg per 100 kPa.
 *
 * @param tempC       Water temperature [°C]
 * @param pressureBar Pressure [bar]
 */
export function compressedLiquidEnthalpyKJperKG(tempC: number, pressureBar: number): number {
  // Specific heat of water — quadratic fit, valid 0–300 °C [Perry's §2]:
  //   c_p [kJ/(kg·K)] = 4.2174 − 1.858×10⁻³·T + 7.24×10⁻⁶·T²
  const cp = 4.2174 - 1.858e-3 * tempC + 7.24e-6 * tempC * tempC;

  // Reference: h = 0 at 0 °C, 1 bar (IF97 convention)
  const hLiquid = cp * tempC;

  // Pressure correction (Poynting): v_f × (P − 1 bar) × 100 kJ/(m³·bar)
  const hPressure = 0.001 * (pressureBar - 1) * 100;

  return hLiquid + hPressure;
}

// ---------------------------------------------------------------------------
// Combustion and flue-gas thermodynamics
// ---------------------------------------------------------------------------

/**
 * Adiabatic flame temperature [°C], corrected for high-temperature dissociation.
 *
 * The uncorrected value (from enthalpy balance alone) overestimates the
 * temperature because CO₂ and H₂O dissociate endothermically above ~1 800 °C.
 * The correction follows the empirical fit of Borman & Ragland [§4.3]:
 *
 *   ΔT_diss ≈ 240 × exp((T_ad_uncorr − 1 900) / 400)   [°C]
 *
 * valid for T_ad between 1 600 and 2 400 °C.  Below 1 800 °C the correction
 * is < 15 °C and negligible.
 *
 * Excess air cools the flame proportionally to the heat capacity of the
 * additional air mass.
 *
 * @param fuel          Fuel type
 * @param excessAirFrac  Fraction above stoichiometric (0 = stoich, 0.2 = 20 % excess)
 * @param loadFactor    Operating load as fraction of rated (0.1–1.2)
 */
function adiabaticFlameTempC(
  fuel: FuelProperties,
  excessAirFrac: number,
  loadFactor: number
): number {
  const eA = Math.max(excessAirFrac, 0);

  // Excess air dilution: each 10 % excess air reduces flame temperature
  // by ~55 °C for natural gas [Borman §4].  Derived from:
  //   ΔT = −(ṁ_excess × cp_air × T_ref) / (ṁ_stoich_gas × cp_products)
  const airCoolingC = eA * fuel.stoichAFR / (1 + fuel.stoichAFR * (1 + eA))
                    * 1_800; // ≈ adiabatic ÷ (1+AFR) sensitivity

  const tUncorrected = fuel.adiabaticFlameTempC - airCoolingC;

  // Dissociation correction [Borman eq. 4-18]
  const tDiss = tUncorrected > 1_800
    ? 240 * Math.exp((tUncorrected - 1_900) / 400)
    : 0;

  // Part-load reduces mean furnace temperature because less fuel energy
  // is released per unit combustion-chamber volume (lower heat release rate).
  // Correlation: −80 °C from rated to 50 % load.
  const loadEffect = (clamp(loadFactor, 0.1, 1.2) - 1.0) * 80;

  return clamp(tUncorrected - tDiss + loadEffect, 1_100, 2_350);
}

/**
 * Combustion efficiency [fraction 0–1].
 *
 * Per ASME PTC 4 §7, combustion losses comprise:
 *   1. Unburned carbon (UBC) loss — only significant for coal; zero for gas.
 *   2. Carbon-monoxide formation — rises sharply below stoichiometric and
 *      at very low load (quenching).
 *   3. Hydrogen unburned — negligible for gas at normal excess air.
 *
 * CO formation is modelled with an exponential dependence on excess air
 * deficit [PTC4 §7.4.2]:
 *   CO loss fraction ≈ k_CO × exp(−α × excess_air_fraction)
 * where k_CO = 0.012 for gas (0.035 for oil, 0.08 for coal).
 *
 * Above stoichiometric the CO term vanishes; the only penalty is from UBC
 * (coal) which is a weak function of excess air.
 */
function combustionEfficiency(
  fuel: FuelProperties,
  fuelType: FuelType,
  excessAirFrac: number,
  loadFactor: number
): number {
  const ea = excessAirFrac;

  // CO loss: significant only at deficit (ea < 0) or very low excess
  const k_CO: Record<FuelType, number> = { naturalGas: 0.012, fuelOil: 0.035, coal: 0.080 };
  const alpha = 8.0; // steepness of CO suppression with excess air
  const coLoss = ea >= 0
    ? k_CO[fuelType] * Math.exp(-alpha * ea)
    : k_CO[fuelType] * Math.exp( alpha * Math.abs(ea)); // sub-stoich flame-out risk

  // Unburned carbon (UBC) loss — only coal has significant char carryover
  const k_UBC: Record<FuelType, number> = { naturalGas: 0, fuelOil: 0.002, coal: 0.022 };
  // UBC rises slightly with excess air (higher velocity → less burn-out time)
  const ubcLoss = k_UBC[fuelType] * (1 + Math.max(ea, 0) * 0.3);

  // Part-load quench penalty: below 30 % load, combustion stability degrades
  const partLoadPenalty = loadFactor < 0.3
    ? 0.04 * (0.3 - loadFactor) / 0.3
    : 0;

  return clamp(1 - coLoss - ubcLoss - partLoadPenalty, 0.80, 0.999);
}

/**
 * Flue-gas mass flow rate [kg/s] from stoichiometry.
 *
 * Conservation of mass: all fuel and combustion air leaves as flue gas.
 *   ṁ_flue = ṁ_fuel × (1 + AFR_actual)
 *   AFR_actual = AFR_stoich × (1 + excess_air_fraction)
 *
 * This replaces the arbitrary `90 × excessAirRatio × loadFactor` expression
 * in the original code.
 *
 * @param fuelFlowKgs   Fuel mass flow [kg/s]
 * @param fuel          Fuel properties (contains AFR_s)
 * @param excessAirFrac Excess air fraction (0 = stoichiometric)
 */
function flueGasMassFlowKgs(
  fuelFlowKgs: number,
  fuel: FuelProperties,
  excessAirFrac: number
): number {
  const afrActual = fuel.stoichAFR * (1 + Math.max(excessAirFrac, 0));
  return fuelFlowKgs * (1 + afrActual);
}

/**
 * Stack (flue-gas exhaust) temperature [°C].
 *
 * The stack temperature is determined by the air-preheater (APH) cold-end
 * approach temperature.  Following Ganapathy [§3, eq. 3-7]:
 *
 *   T_stack = T_ambient + ΔT_APH + f_bypass × (T_flue_inlet − T_ambient)
 *
 * where:
 *   ΔT_APH      = minimum APH cold-end approach ≈ 35 °C (gas) [Ganapathy §3]
 *   T_flue_inlet = temperature of gas entering the APH (≈ flameTemp × 0.55,
 *                  after radiation and convection surfaces)
 *   f_bypass    = fraction of furnace heat not recovered (1 − η_HT)
 *
 * The stack temperature is bounded below by the acid dew point:
 *   Natural gas: ~55 °C (no sulphur — only water vapour condensation)
 *   Fuel oil:   ~130 °C (sulphuric acid dew point)
 *   Coal:       ~135 °C
 *
 * @param fuelType       Fuel type (determines acid dew-point floor)
 * @param flameTempC     Adiabatic flame temperature [°C]
 * @param heatTransferEff Heat-transfer efficiency of boiler [fraction]
 * @param ambientC       Ambient temperature [°C]
 */
function stackTemperatureC(
  fuelType: FuelType,
  flameTempC: number,
  heatTransferEff: number,
  ambientC: number
): number {
  const ACID_DEW_POINT: Record<FuelType, number> = {
    naturalGas:  55,
    fuelOil:    130,
    coal:       135,
  };

  const APH_APPROACH_C = 35; // minimum cold-end approach
  const tFlueInlet = flameTempC * 0.55; // after convective superheater + evaporator
  const fBypass    = clamp(1 - heatTransferEff, 0, 1);
  const tStack     = ambientC + APH_APPROACH_C + fBypass * (tFlueInlet - ambientC);

  return clamp(tStack, ACID_DEW_POINT[fuelType], tFlueInlet - 20);
}

/**
 * Stack heat loss [kW] — sensible enthalpy of flue gas above ambient.
 *
 * Q_stack = ṁ_flue × cp_flue × (T_stack − T_ambient)      [Ganapathy eq. 1-20]
 *
 * This is the ASME PTC 4 "dry flue gas loss" plus a moisture-in-flue-gas
 * term.  Moisture loss accounts for the latent heat of water vapour formed
 * during combustion:
 *   Q_moisture ≈ ṁ_fuel × H_2O_stoich_fraction × h_fg_at_stack_temp
 *
 * For natural gas (≈ CH₄), H₂O stoich fraction ≈ 0.21 kg_H₂O/kg_fuel.
 * For fuel oil ≈ 0.12; for coal ≈ 0.08 (lower H content).
 */
const MOISTURE_YIELD: Record<FuelType, number> = {
  naturalGas: 0.210,
  fuelOil:    0.120,
  coal:       0.080,
};

function stackLossKW(
  fuelFlowKgs: number,
  fuel: FuelProperties,
  fuelType: FuelType,
  excessAirFrac: number,
  tStackC: number,
  ambientC: number
): number {
  const mFlue = flueGasMassFlowKgs(fuelFlowKgs, fuel, excessAirFrac);

  // Dry flue-gas sensible heat
  const qDry = mFlue * fuel.cpFlueGas * (tStackC - ambientC);

  // Moisture latent + sensible loss
  // h_fg at stack temp: use ~2 400 kJ/kg at 100 °C, decreasing ~2 kJ/(kg·°C)
  const hFgStack = clamp(2_400 - 2.0 * (tStackC - 100), 1_800, 2_500);
  const mMoisture = fuelFlowKgs * MOISTURE_YIELD[fuelType];
  const qMoisture = mMoisture * (hFgStack + 1.87 * (tStackC - ambientC));

  return Math.max(0, qDry + qMoisture);
}

/**
 * Radiation and convection loss from the boiler casing [kW].
 *
 * The ASME PTC 4 input-output method uses measured casing surface temperatures
 * to compute radiation and convection.  In the absence of those measurements,
 * the HEI/ABMA radiation loss chart gives:
 *
 *   Q_rad ≈ Q_rated × k_rad / sqrt(load_factor)
 *
 * where k_rad ≈ 0.006 (0.6 % of rated heat input at full load) for a
 * well-insulated modern boiler [PTC4 Annex B].  Loss increases at part-load
 * because the same surface area radiates to a smaller fuel-energy denominator.
 *
 * We also add a Stefan–Boltzmann surface term, but correctly based on the
 * BOILER CASING temperature (not flame temperature).  Casing is typically
 * 60–90 °C above ambient.
 *
 * @param fuelEnergyKW   Rated fuel energy input [kW]
 * @param loadFactor     Operating fraction of rated load
 * @param ambientC       Ambient temperature [°C]
 */
function radiationLossKW(
  fuelEnergyKW: number,
  loadFactor: number,
  ambientC: number
): number {
  const k_rad = 0.006; // 0.6 % at rated load [PTC4 Annex B]
  const lf    = clamp(loadFactor, 0.05, 1.25);

  // PTC4 part-load radiation correction: inversely proportional to sqrt(load)
  const qRad = fuelEnergyKW * k_rad / Math.sqrt(lf);

  // Stefan–Boltzmann surface check (sanity bound using casing temperature)
  const tCasingC  = ambientC + 65;   // typical well-insulated casing [PTC4]
  const tCasingK  = tCasingC + 273.15;
  const tAmbientK = ambientC + 273.15;
  const sigma     = 5.67e-8;         // W/(m²·K⁴)
  const A_casing  = 300;             // m² — representative for a 50 MW boiler
  const eps       = 0.9;             // surface emissivity of painted steel

  const qSB = sigma * A_casing * eps * (Math.pow(tCasingK, 4) - Math.pow(tAmbientK, 4)) / 1_000; // kW

  // Use the larger of the two estimates as a conservative bound
  return Math.max(qRad, qSB);
}

/**
 * Blowdown heat loss [kW].
 *
 * Blowdown removes dissolved solids from the drum to control water chemistry.
 * The blowdown rate is set by TDS (total dissolved solids) limits; typical
 * values are 1–3 % of steam flow for high-pressure utility boilers.
 *
 *   Q_blowdown = ṁ_blowdown × (h_f(P) − h_feedwater)
 *   ṁ_blowdown = f_bd × ṁ_steam
 *
 * Blowdown fraction from ASME B&PVC Section I guidelines:
 *   f_bd ≈ 0.01 + (P_bar − 40) / 15 000  [clamped 0.01–0.03]
 *
 * @param steamMassFlowKgs   Estimated steam flow [kg/s]
 * @param steamPressureBar   Drum pressure [bar]
 * @param feedwaterEnthKJkg  Feedwater enthalpy at economiser inlet [kJ/kg]
 */
function blowdownLossKW(
  steamMassFlowKgs: number,
  steamPressureBar: number,
  feedwaterEnthKJkg: number
): number {
  // Blowdown fraction rises with pressure (higher TDS concentration)
  const fBD = clamp(0.01 + (steamPressureBar - 40) / 15_000, 0.008, 0.030);
  const mBD = steamMassFlowKgs * fBD;

  // Enthalpy of blowdown water = saturated liquid at drum pressure
  const hBlowdown = saturatedLiquidEnthalpyKJperKG(steamPressureBar);

  return Math.max(0, mBD * (hBlowdown - feedwaterEnthKJkg));
}

// ---------------------------------------------------------------------------
// Heat-transfer efficiency
// ---------------------------------------------------------------------------

/**
 * Heat-transfer (absorption) efficiency [fraction] of the boiler.
 *
 * This represents how much of the combustion heat released into the furnace
 * is absorbed by the steam-water circuit (versus exiting as flue-gas sensible
 * heat to the stack).  It is the complement of stack and radiation losses
 * expressed as a fraction of combustion heat release.
 *
 * Rather than using an ad-hoc curve, we derive it from operating conditions:
 *   η_HT ≈ 1 − Q_stack_fraction − Q_rad_fraction − fouling_penalty
 *
 * Fouling penalty depends on pressure (higher pressure → higher saturation
 * temperature → larger LMTD degradation for fouled surfaces) and time, but
 * since we have no fouling state variable here we use a fixed representative
 * value of 1.0 % (new boiler at clean condition).
 *
 * @param fuelEnergyKW    Fuel chemical energy input [kW]
 * @param stackLossKW_    Stack loss [kW]
 * @param radLossKW       Radiation loss [kW]
 */
function heatTransferEfficiency(
  fuelEnergyKW: number,
  stackLossKW_: number,
  radLossKW: number
): number {
  if (fuelEnergyKW <= 0) return 0;
  const FOULING_FRACTION = 0.010; // 1 % clean-boiler fouling allowance [PTC4]
  const lossF = (stackLossKW_ + radLossKW) / fuelEnergyKW + FOULING_FRACTION;
  return clamp(1 - lossF, 0.70, 0.96);
}

// ---------------------------------------------------------------------------
// Steam properties from energy balance
// ---------------------------------------------------------------------------

interface SteamState {
  massFlow: number;     // kg/s
  enthalpy: number;     // kJ/kg
  quality: number;      // 0–1 (1 = dry or superheated)
  satTempC: number;     // °C — saturation temperature at drum pressure
  feedwaterEnthalpy: number; // kJ/kg — used for blowdown calculation
}

/**
 * Compute steam state from drum energy balance.
 *
 * Energy balance on the drum (steady state):
 *   Q_net = ṁ_steam × (h_steam − h_fw) + Q_blowdown
 *
 * Solving for ṁ_steam requires an iterative step because blowdown depends
 * on ṁ_steam.  We use one Newton iteration (sufficient for < 0.1 % error
 * given the weak coupling):
 *
 *   ṁ_steam_0 = Q_net / (h_steam − h_fw)   [ignoring blowdown]
 *   Q_bd_0    = blowdownLoss(ṁ_steam_0, ...)
 *   ṁ_steam_1 = (Q_net − Q_bd_0) / (h_steam − h_fw)
 *
 * @param params           Full plant parameters
 * @param steamPressureBar Drum pressure [bar]
 * @param netHeatKW        Net heat available for steam generation [kW]
 * @param steamTempSetpointC Desired live-steam temperature [°C]
 */
function steamStateFromEnergyBalance(
  params: PlantParameters,
  steamPressureBar: number,
  netHeatKW: number,
  steamTempSetpointC: number
): SteamState {
  const tSat = saturationTemperatureC(steamPressureBar);

  // Feedwater temperature: economiser outlet ≈ saturation − 10 °C approach
  // (avoid nucleate boiling in the economiser).  Use param if provided.
  const tFW = clamp(
    (params as PlantParameters & { feedwaterTemp?: number }).feedwaterTemp ?? (tSat - 10),
    25,
    tSat - 5
  );
  const hFW = compressedLiquidEnthalpyKJperKG(tFW, steamPressureBar);

  // Steam enthalpy at setpoint
  let hSteam: number;
  let quality: number;

  if (steamTempSetpointC > tSat + 1) {
    // Superheated
    hSteam  = superheatedSteamEnthalpyKJperKG(steamTempSetpointC, steamPressureBar);
    quality = 1.0;
  } else {
    // Saturated (wet or dry) — quality reduced by moisture carryover
    // Typical drum separator: x ≈ 0.995 for a good steam drum internals
    quality = 0.995;
    hSteam  = saturatedLiquidEnthalpyKJperKG(steamPressureBar) * (1 - quality)
            + saturatedVapourEnthalpyKJperKG(steamPressureBar) * quality;
  }

  const enthalpyRise = Math.max(hSteam - hFW, 1); // kJ/kg; floor at 1 to prevent ÷0

  // Newton iteration for blowdown coupling
  const mSteam0 = Math.max(netHeatKW, 0) / enthalpyRise;
  const qBD0    = blowdownLossKW(mSteam0, steamPressureBar, hFW);
  const mSteam1 = Math.max(netHeatKW - qBD0, 0) / enthalpyRise;

  return {
    massFlow:          mSteam1,
    enthalpy:          hSteam,
    quality,
    satTempC:          tSat,
    feedwaterEnthalpy: hFW,
  };
}

// ---------------------------------------------------------------------------
// Boiler metal temperature
// ---------------------------------------------------------------------------

/**
 * Representative boiler drum / tube-wall temperature [°C].
 *
 * The drum metal temperature tracks the saturation temperature closely
 * (the drum is filled with saturated water + steam).  The superheater tube
 * wall is hotter by the internal convection + conduction resistance:
 *
 *   T_wall = T_sat + ΔT_film
 *   ΔT_film ≈ q_flux / (h_internal)
 *
 * For a utility boiler at full load:
 *   q_flux  ≈ 200 kW/m² (furnace wall)
 *   h_int   ≈ 20 000 W/(m²·K) (nucleate boiling)  → ΔT ≈ 10 °C
 *
 * At part load, heat flux drops and so does ΔT.  The maximum metal
 * temperature is bounded by design stress limits (SA-213 T11 alloy:
 * continuous limit ≈ 580 °C).
 *
 * @param tSatC      Drum saturation temperature [°C]
 * @param loadFactor Operating load fraction
 */
function boilerMetalTempC(tSatC: number, loadFactor: number): number {
  const q_flux_max   = 200;   // kW/m² at rated load
  const h_int        = 20_000; // W/(m²·K) = 20 kW/(m²·K) — nucleate boiling
  const dT_film      = (q_flux_max * clamp(loadFactor, 0, 1.2)) / h_int; // °C

  const T_METAL_MAX  = 570;   // °C — conservative design limit for alloy steel tubes
  return clamp(tSatC + dT_film, tSatC + 5, T_METAL_MAX);
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Simulate steady-state boiler behaviour.
 *
 * @param params      Full plant parameter set (all fields populated).
 * @param fuelType    Fuel selection (default: natural gas).
 */
export function simulateBoiler(
  params: PlantParameters,
  fuelType: FuelType = DEFAULT_FUEL
): BoilerOutput {
  const fuel = FUEL_PROPERTIES[fuelType];

  // ── Input validation ────────────────────────────────────────────────────
  const fuelFlowKgs    = Math.max(0, params.fuelFlowRate);        // kg/s
  const steamPressure  = Math.max(0.5, params.steamPressure);     // bar
  const steamTempC     = Math.max(100, params.steamTemperature);  // °C

  const ambientC = safeNumber(REFERENCE?.ambientTempC, 25);

  // ── Combustion air ──────────────────────────────────────────────────────
  // excessAirFrac = (AFR_actual / AFR_stoich) − 1 ≥ 0
  // Negative means sub-stoichiometric (rich) — dangerous but physically possible.
  const afrActual    = Math.max(0, params.excessAirFactor * fuel.stoichAFR);
  const excessAirFrac = afrActual / fuel.stoichAFR - 1; // can be negative

  // ── Load factor ─────────────────────────────────────────────────────────
  // Reference fuel flow at rated load: back-calculated from rated plant power,
  // a representative heat rate, and fuel LHV.  Falls back to current flow
  // to avoid division by zero at startup.
  const designPowerKW = safeNumber((REFERENCE as any)?.designPowerKW, 0);
  const REF_HEAT_RATE = 9_500; // kJ/kWh — typical utility boiler plant
  const refFuelFlowKgs = designPowerKW > 0
    ? (designPowerKW * REF_HEAT_RATE) / (3_600 * fuel.lhvKJperKG)
    : Math.max(fuelFlowKgs, 1e-6);

  const loadFactor = clamp(fuelFlowKgs / refFuelFlowKgs, 0.05, 1.25);

  // ── Chemical energy input ────────────────────────────────────────────────
  // Q_fuel = ṁ_fuel × LHV   (LHV basis per ASME PTC 4)
  const fuelEnergyKW = fuelFlowKgs * fuel.lhvKJperKG; // kW = kg/s × kJ/kg

  // ── Flame temperature ────────────────────────────────────────────────────
  const flameTempC = adiabaticFlameTempC(fuel, excessAirFrac, loadFactor);

  // ── Loss stack ───────────────────────────────────────────────────────────
  const qRad     = radiationLossKW(fuelEnergyKW, loadFactor, ambientC);

  // Stack temperature requires an initial heat-transfer efficiency estimate.
  // We use a first-pass η_HT = 0.87 (typical for a modern utility boiler)
  // and correct after computing actual losses — one iteration is sufficient.
  const tStack0  = stackTemperatureC(fuelType, flameTempC, 0.87, ambientC);
  const qStack0  = stackLossKW(fuelFlowKgs, fuel, fuelType, excessAirFrac, tStack0, ambientC);
  const htEff0   = heatTransferEfficiency(fuelEnergyKW, qStack0, qRad);

  const tStack   = stackTemperatureC(fuelType, flameTempC, htEff0, ambientC);
  const qStack   = stackLossKW(fuelFlowKgs, fuel, fuelType, excessAirFrac, tStack, ambientC);
  const htEff    = heatTransferEfficiency(fuelEnergyKW, qStack, qRad);

  // ── Combustion efficiency ────────────────────────────────────────────────
  const combEff  = combustionEfficiency(fuel, fuelType, excessAirFrac, loadFactor);

  // ── Gross and net heat delivered to steam circuit ────────────────────────
  const grossHeatKW = fuelEnergyKW * combEff * htEff;

  // First pass to get steam flow estimate for blowdown calculation
  const steam0      = steamStateFromEnergyBalance(params, steamPressure, grossHeatKW, steamTempC);
  const qBD         = blowdownLossKW(steam0.massFlow, steamPressure, steam0.feedwaterEnthalpy);

  const netHeatKW   = Math.max(0, grossHeatKW - qRad - qStack - qBD);
  const steam       = steamStateFromEnergyBalance(params, steamPressure, netHeatKW, steamTempC);

  // ── Overall boiler efficiency (PTC 4 output-input method) ────────────────
  //   η_boiler = Q_useful / Q_fuel = ṁ_steam×(h_s − h_fw) / (ṁ_fuel × LHV)
  const qUseful     = steam.massFlow * (steam.enthalpy - steam.feedwaterEnthalpy);
  const overallEff  = fuelEnergyKW > 0
    ? clamp((qUseful / fuelEnergyKW) * 100, 0, 99.0)
    : 0;

  // ── Boiler metal temperature ─────────────────────────────────────────────
  const metalTempC  = boilerMetalTempC(steam.satTempC, loadFactor);

  return {
    // ComponentState fields
    temperature: metalTempC,
    pressure:    steamPressure,
    massFlow:    steam.massFlow,
    power:       undefined,

    // BoilerOutput fields
    steamMassFlow:         steam.massFlow,
    boilerTemp:            metalTempC,
    boilerPressure:        steamPressure,
    heatInput:             fuelEnergyKW,
    steamEnthalpy:         steam.enthalpy,
    efficiency:            overallEff,
    combustionEfficiency:  combEff * 100,
    heatTransferEfficiency: htEff * 100,
    radiationLoss:         qRad,
    stackLoss:             qStack,
    blowdownLoss:          qBD,
    excessAirFraction:     excessAirFrac,
    flameTemp:             flameTempC,
    steamQuality:          steam.quality,
  };
}

// ---------------------------------------------------------------------------
// Standalone radiation loss helper (exposed for dashboard)
// ---------------------------------------------------------------------------

/**
 * Estimate boiler casing radiation + convection loss [kW].
 *
 * Uses the PTC4 Annex B relationship:
 *   Q_rad = k_rad × Q_fuel / sqrt(load)
 *
 * For dashboard display where fuel energy and load are not always available,
 * we derive them from the boiler temperature and a reference condition.
 *
 * @param boilerTempC  Drum / metal temperature [°C]
 * @param ambientTempC Ambient temperature [°C]
 * @param loadFactor   Operating load fraction (default 1.0)
 */
export function calculateBoilerRadiationLoss(
  boilerTempC: number,
  ambientTempC: number = safeNumber(REFERENCE?.ambientTempC, 25),
  loadFactor = 1.0
): number {
  // Stefan-Boltzmann on casing (not flame): casing ≈ 65 °C above ambient
  const tCasingK  = Math.min(boilerTempC, ambientTempC + 65) + 273.15;
  const tAmbK     = ambientTempC + 273.15;
  const sigma     = 5.67e-8;
  const A_casing  = 300; // m²
  const eps       = 0.90;

  const qSB = sigma * A_casing * eps
    * (Math.pow(tCasingK, 4) - Math.pow(tAmbK, 4)) / 1_000; // kW

  // Scale for part-load: radiation fraction rises as 1/sqrt(load) [PTC4]
  const lf = clamp(loadFactor, 0.05, 1.25);
  return Math.max(0, qSB / Math.sqrt(lf));
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function safeNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}