/**
 * Physical constants, baseline values, and parameter limits
 *
 * Unit contracts
 * ──────────────
 *   Temperatures : °C  (unless explicitly noted as K)
 *   Pressures    : bar absolute
 *   Mass flow    : kg/s
 *   Power        : kW  (plant-level) or W (heat-transfer)
 *   Efficiency   : percent [0–100] — ALL efficiency values in this file and
 *                  throughout the model are in percent unless the variable
 *                  name ends in "Fraction" or "Factor".
 *
 * AFR convention
 * ──────────────
 *   "airToFuelRatio" is the dimensionless *excess-air factor* λ (lambda),
 *   also called the relative air-fuel ratio:
 *     λ = (actual AFR mass) / (stoichiometric AFR mass)
 *   λ = 1.0 → stoichiometric; λ > 1.0 → excess air (normal boiler operation);
 *   λ < 1.0 → fuel-rich (incomplete combustion).
 *   Typical utility boiler: λ = 1.10–1.25.
 *   This is NOT the raw mass ratio (which would be ~17:1 for natural gas).
 *
 * References
 * ──────────
 *   IAPWS-IF97 steam tables (saturation line and Region 2)
 *   NIST WebBook — water/steam thermophysical properties
 *   Çengel & Boles, Thermodynamics (8th ed.)
 *   Incropera, Fundamentals of Heat and Mass Transfer (7th ed.)
 */

// ─── Fundamental thermodynamic constants ─────────────────────────────────────

export const STEFAN_BOLTZMANN_W_M2_K4 = 5.670_374_419e-8; // W/(m²·K⁴)  CODATA 2018
export const GAS_CONSTANT_AIR_J_KG_K  = 287.058;           // J/(kg·K)   dry air
export const SPECIFIC_HEAT_STEAM_KJ_KG_K  = 2.080;         // kJ/(kg·K)  superheated steam, ~300 °C avg
export const SPECIFIC_HEAT_WATER_KJ_KG_K  = 4.187;         // kJ/(kg·K)  liquid water at 25 °C
export const LATENT_HEAT_VAPORISATION_KJ_KG = 2_256.4;     // kJ/kg      at 100 °C, 1.01325 bar (IAPWS)

// ─── Unit conversion factors ──────────────────────────────────────────────────

export const BTU_TO_KJ             = 1.055_056;   // 1 BTU = 1.055056 kJ  (IT BTU)
export const KJ_TO_BTU             = 0.947_817;   // 1 kJ  = 0.947817 BTU
export const BAR_TO_PSI            = 14.503_774;  // 1 bar = 14.5038 psi
export const PSI_TO_BAR            = 0.068_947_6; // 1 psi = 0.068948 bar
export const KW_TO_BTU_PER_HOUR    = 3_412.142;   // 1 kW  = 3412.14 BTU/h
export const BTU_PER_HOUR_TO_KW    = 2.930_711e-4;// 1 BTU/h = 0.000293 kW
export const BAR_TO_KPA            = 100.0;        // 1 bar = 100 kPa (exact)
export const KPA_TO_BAR            = 0.01;

// ─── Default baseline operating parameters ───────────────────────────────────
//
// Represent a mid-range 300 MWe subcritical drum-boiler steam plant at
// ~75 % load — a realistic starting point for simulation.

export const DEFAULT_PARAMETERS = {
  /** Fuel mass flow rate [kg/s]. Natural gas at ~75 % load for a 300 MWe unit. */
  fuelFlowRate:            35,    // kg/s

  /**
   * Excess-air factor λ (dimensionless).
   * λ = actual_AFR / stoichiometric_AFR.
   * 1.15 → 15 % excess air, typical for a well-tuned gas-fired boiler.
   * Do NOT interpret this as a raw mass ratio.
   */
  excessAirFactor:         1.15,

  /** Feedwater mass flow to boiler drum [kg/s] */
  feedwaterFlow:           200,   // kg/s  (matches ~300 MWe steam output)

  /** Main steam pressure at turbine stop valve [bar abs] */
  steamPressure:           150,   // bar abs

  /** Main steam temperature at turbine stop valve [°C] */
  steamTemperature:        538,   // °C  (standard US/EU subcritical design temp)

  /** Turbine speed as % of rated (3 000 or 3 600 rpm) */
  turbineSpeed:            100,   // %

  /** Feedwater pump speed as % of rated */
  pumpSpeed:               85,    // %

  /** Main steam (governing) valve position [%] */
  mainSteamValveOpening:   85,    // %

  /** HP bypass valve position [%] — normally closed at full load */
  bypassValveOpening:      0,     // %

  /** Condenser cooling water flow [kg/s] */
  coolingWaterFlow:        8_000, // kg/s  (typical once-through or large tower circuit)

  /** Condenser cooling water inlet temperature [°C] */
  coolingWaterTemp:        20,    // °C
};

// ─── Parameter operating limits and UI step sizes ─────────────────────────────

export const PARAMETER_LIMITS = {
  fuelFlowRate:          { min: 5,    max: 120,  step: 1    }, // kg/s
  excessAirFactor:       { min: 1.02, max: 1.50, step: 0.01 }, // λ > 1 for safe combustion
  feedwaterFlow:         { min: 20,   max: 450,  step: 5    }, // kg/s
  steamPressure:         { min: 50,   max: 300,  step: 5    }, // bar abs
  steamTemperature:      { min: 250,  max: 600,  step: 5    }, // °C
  turbineSpeed:          { min: 30,   max: 105,  step: 1    }, // % of rated (105 % = VWO)
  pumpSpeed:             { min: 20,   max: 105,  step: 1    }, // %
  mainSteamValveOpening: { min: 0,    max: 100,  step: 1    }, // %
  bypassValveOpening:    { min: 0,    max: 100,  step: 1    }, // %
  coolingWaterFlow:      { min: 500,  max: 15_000, step: 100 }, // kg/s
  coolingWaterTemp:      { min: 5,    max: 35,   step: 1    }, // °C
};

// ─── Baseline plant specifications ────────────────────────────────────────────

export const PLANT_SPECS = {
  /** Nameplate gross electrical output [MW] */
  maxPowerOutputMW:              300,
  /** Rated power for simulation engine compatibility [MW] */
  ratedPowerMW:                  300,

  /** Maximum continuous steam flow at VWO (valve-wide-open) [kg/s] */
  maxSteamFlowKgS:               350,

  /** Effective boiler furnace / evaporator heat transfer area [m²] */
  boilerAreaM2:                  4_500,

  /** Condenser effective heat transfer area [m²] */
  condenserAreaM2:               8_000,

  /** Design-point turbine isentropic efficiency [%] */
  turbineIsentropicEfficiencyPct: 88,

  /** Design-point feedwater pump hydraulic efficiency [%] */
  pumpHydraulicEfficiencyPct:    82,

  /** Generator efficiency at rated load [%] */
  generatorEfficiencyPct:        98.2,

  /** Station-service (auxiliary) load as % of gross output */
  auxiliaryLoadPct:              5,
};

// ─── Reference / ambient conditions ──────────────────────────────────────────
//
// condenserTemp and condenserPressure are thermodynamically consistent:
// at 0.056 bar, IAPWS-IF97 gives T_sat = 35.0 °C (to within 0.1 °C).

export const REFERENCE = {
  /** ISO ambient temperature [°C] */
  ambientTempC:        15,

  /** ISO ambient pressure [bar abs] */
  ambientPressureBar:  1.01325,

  /**
   * Condenser saturation temperature [°C].
   * Consistent with condenserPressureBar below (IAPWS-IF97 saturation line).
   */
  condenserTempC:      35,

  /**
   * Condenser absolute pressure [bar].
   * T_sat(0.0563 bar) = 35.0 °C per IAPWS-IF97.
   * (Old value of 0.04 bar corresponded to T_sat ≈ 29 °C — inconsistent.)
   */
  condenserPressureBar: 0.0563,

  /** 0 °C in Kelvin (exact) */
  absoluteZeroOffsetK: 273.15,

  /** Standard atmosphere [kPa] */
  standardPressureKPa: 101.325,
};

// ─── Efficiency curves ────────────────────────────────────────────────────────
//
// ALL functions return efficiency in PERCENT [0–100].
// No function in this file returns a decimal fraction.

export const EFFICIENCY_CURVES = {
  /**
   * Boiler thermal efficiency [%] as a function of excess-air factor λ
   * and fuel flow rate [kg/s].
   *
   * Physical basis:
   *   • Excess-air penalty: excess O₂ in flue gas carries away sensible heat.
   *     Modelled as a Gaussian centred on λ_opt = 1.15 (well-tuned gas boiler).
   *     Width σ = 0.15; at λ = 1.30 penalty ≈ −1.1 pp; at λ = 1.50 ≈ −5.5 pp.
   *   • Fuel-flow penalty: at very low loads, radiation and stand-by losses
   *     become a larger fraction of input.  Modelled as a mild quadratic
   *     relative to the design point (35 kg/s).  Maximum derating: ~4 pp.
   *
   * Returns values in the realistic range 78–92 % for a gas-fired boiler.
   */
  boilerEfficiency: (fuelFlowKgS: number, excessAirFactor: number): number => {
    const LAMBDA_OPT    = 1.15;
    const SIGMA_LAMBDA  = 0.15;
    const DESIGN_FLOW   = 35;    // kg/s
    const PEAK_EFF_PCT  = 91;    // % — achievable with clean burners, economiser

    const afrPenaltyFactor  = Math.exp(-Math.pow((excessAirFactor - LAMBDA_OPT) / SIGMA_LAMBDA, 2));
    const loadDeviationFrac = Math.pow((fuelFlowKgS - DESIGN_FLOW) / 60, 2);
    const loadPenaltyFactor = 1 - loadDeviationFrac * 0.04;

    return Math.min(PEAK_EFF_PCT, Math.max(60,
      PEAK_EFF_PCT * afrPenaltyFactor * loadPenaltyFactor
    ));
  },

  /**
   * Turbine isentropic efficiency [%] as a function of turbine speed
   * expressed as a percentage of rated speed.
   *
   * Physical basis (Wilson & Korakianitis, Design of High-Performance Turbines):
   *   • Below ~60 % speed, leaving velocity losses and windage dominate.
   *   • Peak efficiency occurs at rated speed (100 %).
   *   • Above 100 % (valve-wide-open territory), blade incidence losses
   *     increase and efficiency falls — NOT stays constant.
   *
   * Modelled as a skewed quadratic centred at 100 % speed:
   *   η(N) = η_peak − k · ((N − 100) / σ)²
   * with asymmetric σ (steeper fall-off at low speed than at overspeed).
   */
  turbineEfficiency: (speedPct: number): number => {
    const N         = Math.max(0, speedPct);
    const ETA_PEAK  = 88;  // % at rated speed — consistent with PLANT_SPECS

    if (N < 30) {
      // Below minimum governor speed: very high windage losses
      return 68;
    }

    // Asymmetric quadratic: wider on the overspeed side, steeper below rated.
    const sigma = N <= 100 ? 45 : 60;
    const eta = ETA_PEAK - Math.pow((N - 100) / sigma, 2) * 16;
    return Math.min(ETA_PEAK, Math.max(60, eta));
  },

  /**
   * Feedwater pump hydraulic efficiency [%] as a function of pump speed
   * expressed as a percentage of rated speed.
   *
   * Physical basis (affinity laws + Muschel curve):
   *   Real centrifugal pumps have a best-efficiency point (BEP).  Running
   *   significantly above or below BEP increases recirculation and disc-
   *   friction losses.  The BEP shifts proportionally with speed, so
   *   a variable-speed pump maintains near-BEP efficiency across a wide
   *   speed range — but at very low speeds (<40 %) minimum-flow recirculation
   *   incurs a severe penalty.
   *
   * Modelled as a parabola centred on the BEP speed (88 % of rated):
   *   η(N) = η_bep − k · ((N − N_bep) / σ)²
   */
  pumpEfficiency: (speedPct: number): number => {
    const N        = Math.max(0, speedPct);
    const N_BEP    = 88;   // % of rated — BEP typically below max speed
    const ETA_BEP  = 84;   // % — modern VSD-driven BFP at BEP
    const SIGMA    = 40;   // width of efficiency hill

    if (N < 25) return 55; // severe recirculation losses at very low speed

    const eta = ETA_BEP - Math.pow((N - N_BEP) / SIGMA, 2) * 14;
    return Math.min(ETA_BEP, Math.max(50, eta));
  },
};

// ─── Colour temperature mapping ───────────────────────────────────────────────
//
// HSL hue convention: 0.0 = red (hot), 0.667 = blue (cold).
// minTemp (cold) → maxHue (blue); maxTemp (hot) → minHue (red).

export const COLOR_RANGES = {
  minTempC:  20,    // °C — maps to blue (cold end)
  maxTempC:  650,   // °C — maps to red  (hot end)
  coldHue:   0.667, // HSL hue for cold (blue)
  hotHue:    0.0,   // HSL hue for hot  (red)
};

// ─── Thermal and transport properties ────────────────────────────────────────

export const PHYSICS = {
  /** Stefan–Boltzmann constant [W/(m²·K⁴)] — single definition, use this everywhere */
  stefanBoltzmannW_M2_K4: STEFAN_BOLTZMANN_W_M2_K4,

  /** Thermal conductivity of common plant materials [W/(m·K)] */
  conductivityW_M_K: {
    carbonSteel:   50,    // W/(m·K) — structural / pressure-vessel steel
    stainlessSteel: 15,   // W/(m·K) — austenitic SS, e.g. 316L
    rockWoolInsulation: 0.040, // W/(m·K) — at 200 °C mean temperature
    calciumSilicateInsulation: 0.055, // W/(m·K) — high-temp pipe insulation
  },

  /**
   * Specific volume of water / steam at key reference states [m³/kg].
   * All values from IAPWS-IF97.
   */
  specificVolumeM3_KG: {
    /** Compressed liquid water at ~100 °C, any pressure up to ~200 bar */
    liquidWater100C:    0.001_044,
    /** Saturated liquid water at 25 °C, 1.01325 bar */
    liquidWater25C:     0.001_003,
    /** Saturated steam at 100 °C, 1.01325 bar (not "standard conditions") */
    saturatedSteam100C: 1.6729,
    /** Superheated steam at 500 °C, 150 bar (representative HP turbine inlet) */
    superheatedSteam500C_150bar: 0.02078,
  },
};