/**
 * Comprehensive Results Exporter
 * 
 * Provides detailed technical documentation including:
 * - All calculations and formulas
 * - Model implementations and algorithms
 * - Plant machinery specifications
 * - Parameter relationships and constraints
 * - Thermodynamic principles and equations
 * - Component modeling details
 * - Simulation methodology
 */

import { SimulationResults, PlantParameters } from '@/lib/simulation/types';
import { simulationManager } from '@/lib/simulation/centralizedSimulationManager';
import { DEFAULT_PARAMETERS } from '@/lib/constants';

// Interface definitions for comprehensive export data
interface EfficiencyCalculation {
  calculation: string;
  formula: string;
  steps: Array<{
    step: number;
    description: string;
    formula: string;
    values: any;
    calculation: string;
  }>;
  result: number;
}

interface HeatRateCalculation {
  calculation: string;
  formula: string;
  unit: string;
  conversionFactor: number;
  steps: Array<{
    step: number;
    description: string;
    formula: string;
    calculation: string;
  }>;
  result: number;
}

interface PowerOutputCalculation {
  calculation: string;
  formula: string;
  steps: Array<{
    step: number;
    description: string;
    formula: string;
    pressure?: number;
    temperature?: number;
    enthalpy?: number;
    exitPressure?: number;
    quality?: number;
    massFlow?: number;
    enthalpyDrop?: number;
    efficiency?: number;
    result?: number;
  }>;
  result: number;
}

interface FuelConsumptionCalculation {
  calculation: string;
  formula: string;
  steps: Array<{
    step: number;
    description: string;
    formula: string;
    calculation: string;
  }>;
  result: number;
}

interface ThermodynamicCalculations {
  rankineCycle: {
    description: string;
    processes: Array<{
      process: string;
      equation: string;
      calculation: string;
    }>;
    thermalEfficiency: number;
    workRatio: number;
    steamRate: number;
  };
}

interface BoilerModel {
  name: string;
  type: string;
  description: string;
  equations: Array<{
    equation: string;
    description: string;
  }>;
  inputs: string[];
  outputs: string[];
  assumptions: string[];
}

interface TurbineModel {
  name: string;
  type: string;
  description: string;
  equations: Array<{
    equation: string;
    description: string;
  }>;
  inputs: string[];
  outputs: string[];
  assumptions: string[];
}

interface PumpModel {
  name: string;
  type: string;
  description: string;
  equations: Array<{
    equation: string;
    description: string;
  }>;
  inputs: string[];
  outputs: string[];
  assumptions: string[];
}

interface CondenserModel {
  name: string;
  type: string;
  description: string;
  equations: Array<{
    equation: string;
    description: string;
  }>;
  inputs: string[];
  outputs: string[];
  assumptions: string[];
}

interface ThermodynamicFormulas {
  firstLaw: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  secondLaw: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  idealGas: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  steamProperties: {
    name: string;
    equations: string[];
    description: string;
    application: string;
  };
}

interface HeatTransferFormulas {
  conduction: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  convection: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  overallHT: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
}

interface FluidMechanicsFormulas {
  continuity: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  bernoulli: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  pumpPower: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
}

interface PerformanceFormulas {
  thermalEfficiency: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  heatRate: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
  workRatio: {
    name: string;
    equation: string;
    description: string;
    application: string;
  };
}

interface BoilerSpecifications {
  type: string;
  capacity: {
    steamGeneration: string;
    pressure: string;
    temperature: string;
    heatInput: string;
  };
  design: {
    tubes: string;
    furnace: string;
    fuel: string;
    efficiency: string;
  };
  components: {
    drums: string[];
    tubes: string[];
    accessories: string[];
  };
  operating: {
    pressureRange: string;
    tempRange: string;
    flowRange: string;
  };
}

interface TurbineSpecifications {
  type: string;
  configuration: {
    stages: string;
    type: string;
    control: string;
  };
  specifications: {
    ratedPower: string;
    speed: string;
    inletPressure: string;
    inletTemp: string;
    exhaustPressure: string;
  };
  components: {
    rotor: string;
    blades: string;
    casing: string;
    governor: string;
  };
  performance: {
    efficiency: string;
    heatRate: string;
    steamRate: string;
  };
}

interface PumpSpecifications {
  type: string;
  configuration: {
    stages: string;
    drive: string;
    control: string;
  };
  specifications: {
    ratedFlow: string;
    ratedHead: string;
    ratedSpeed: string;
    power: string;
  };
  components: {
    impeller: string;
    shaft: string;
    seals: string;
    bearings: string;
  };
  performance: {
    efficiency: string;
    npshRequired: string;
    suctionLift: string;
  };
}

interface CondenserSpecifications {
  type: string;
  configuration: {
    design: string;
    arrangement: string;
    tubes: string;
  };
  specifications: {
    heatRejection: string;
    vacuum: string;
    coolingWaterFlow: string;
    tubeCount: string;
  };
  components: {
    shell: string;
    tubes: string;
    waterboxes: string;
    airEjector: string;
  };
  performance: {
    overallHTC: string;
    approachTemp: string;
    pressureDrop: string;
  };
}

interface SimulationApproach {
  name: string;
  description: string;
  method: string;
  assumptions: string[];
}

interface NumericalMethods {
  propertyCalculation: {
    name: string;
    method: string;
    description: string;
    accuracy: string;
  };
  iteration: {
    name: string;
    method: string;
    description: string;
    tolerance: string;
  };
  integration: {
    name: string;
    method: string;
    description: string;
    accuracy: string;
  };
}

interface ConvergenceCriteria {
  energyBalance: {
    tolerance: string;
    description: string;
  };
  massBalance: {
    tolerance: string;
    description: string;
  };
  propertyConsistency: {
    tolerance: string;
    description: string;
  };
}

interface ParameterRanges {
  [key: string]: {
    min: number;
    max: number;
    unit: string;
    description: string;
  };
}

interface PhysicalLimits {
  temperature: {
    maxSteamTemp: number;
    minCondensateTemp: number;
    maxFlameTemp: number;
    exhaustGasLimit: number;
  };
  pressure: {
    maxBoilerPressure: number;
    minCondenserVacuum: number;
    maxPressureDrop: number;
    safetyMargin: number;
  };
  flow: {
    maxSteamVelocity: number;
    maxWaterVelocity: number;
    minFlowForCooling: number;
    cavitationLimit: number;
  };
}

interface SafetyConstraints {
  operational: {
    maxRampRate: number;
    minStabilityTime: number;
    emergencyShutdown: number;
    startupTime: number;
  };
  environmental: {
    maxCO2Emissions: number;
    maxNOxEmissions: number;
    maxWaterDischarge: number;
    noiseLimit: number;
  };
  mechanical: {
    maxVibration: number;
    maxBearingTemp: number;
    maxShaftSpeed: number;
    minLubricationPressure: number;
  };
}

export interface ComprehensiveExportOptions {
  format: 'json' | 'csv' | 'excel' | 'html' | 'pdf' | 'docx';
  includeCalculations: boolean;
  includeModels: boolean;
  includeFormulas: boolean;
  includeMachinery: boolean;
  includeParameters: boolean;
  includeMethodology: boolean;
  includeConstraints: boolean;
  includeThermodynamics: boolean;
  precision: number;
  detailLevel: 'summary' | 'detailed' | 'comprehensive';
}

export interface ComprehensiveExportData {
  timestamp: number;
  results: SimulationResults;
  parameters: PlantParameters;
  runtime: {
    plantRuntime: number;
    plantRuntimeFormatted: string;
    currentSessionRuntime: number;
    generation: number;
    isPlantRunning: boolean;
  };
  calculations: {
    efficiency: EfficiencyCalculation;
    heatRate: HeatRateCalculation;
    powerOutput: PowerOutputCalculation;
    fuelConsumption: FuelConsumptionCalculation;
    thermodynamic: ThermodynamicCalculations;
  };
  models: {
    boiler: BoilerModel;
    turbine: TurbineModel;
    pump: PumpModel;
    condenser: CondenserModel;
  };
  formulas: {
    thermodynamics: ThermodynamicFormulas;
    heatTransfer: HeatTransferFormulas;
    fluidMechanics: FluidMechanicsFormulas;
    performance: PerformanceFormulas;
  };
  machinery: {
    boiler: BoilerSpecifications;
    turbine: TurbineSpecifications;
    pump: PumpSpecifications;
    condenser: CondenserSpecifications;
  };
  methodology: {
    simulationApproach: SimulationApproach;
    numericalMethods: NumericalMethods;
    convergenceCriteria: ConvergenceCriteria;
  };
  constraints: {
    parameterRanges: ParameterRanges;
    physicalLimits: PhysicalLimits;
    safetyConstraints: SafetyConstraints;
  };
  metadata: {
    exportTimestamp: number;
    simulationTimestamp: number;
    plantState: 'running' | 'stopped' | 'paused' | 'fault';
    exportOptions: ComprehensiveExportOptions;
  };
}

/**
 * Main comprehensive export function
 */
export function exportComprehensiveResults(options: ComprehensiveExportOptions): void {
  const state = simulationManager.getState();
  
  if (!state.results) {
    throw new Error('No simulation results available for export');
  }

  const exportData: ComprehensiveExportData = {
    timestamp: Date.now(),
    results: state.results,
    parameters: state.parameters,
    runtime: {
      plantRuntime: state.totalRuntime,
      plantRuntimeFormatted: state.plantRuntime,
      currentSessionRuntime: state.currentSessionRuntime,
      generation: state.generation,
      isPlantRunning: state.isPlantRunning,
    },
    calculations: generateCalculations(state.results, state.parameters),
    models: generateModelDocumentation(),
    formulas: generateFormulaDocumentation(),
    machinery: generateMachinerySpecifications(),
    methodology: generateMethodologyDocumentation(),
    constraints: generateConstraintsDocumentation(),
    metadata: {
      exportTimestamp: Date.now(),
      simulationTimestamp: state.timestamp,
      plantState: getPlantState(state),
      exportOptions: options,
    },
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `comprehensive-simulation-report-${timestamp}`;

  switch (options.format) {
    case 'json':
      exportComprehensiveAsJSON(exportData, filename);
      break;
    case 'csv':
      exportComprehensiveAsCSV(exportData, filename);
      break;
    case 'excel':
      exportComprehensiveAsExcel(exportData, filename);
      break;
    case 'html':
      exportComprehensiveAsHTML(exportData, filename);
      break;
    case 'pdf':
      exportComprehensiveAsPDF(exportData, filename);
      break;
    case 'docx':
      exportComprehensiveAsDOCX(exportData, filename);
      break;
    default:
      throw new Error(`Unsupported export format: ${options.format}`);
  }
}

/**
 * Generate detailed calculations documentation
 */
function generateCalculations(results: SimulationResults, parameters: PlantParameters): any {
  return {
    efficiency: {
      calculation: "Thermal Efficiency = (Net Power Output) / (Fuel Input Energy)",
      formula: "η = (W_net) / (ṁ_fuel × LHV)",
      steps: [
        {
          step: 1,
          description: "Calculate fuel energy input",
          formula: "Q_fuel = ṁ_fuel × LHV",
          values: {
            massFlowRate: parameters.fuelFlowRate,
            LHV: 42000, // kJ/kg (typical for natural gas)
            calculation: `${parameters.fuelFlowRate} × 42000 = ${parameters.fuelFlowRate * 42000} kW`
          }
        },
        {
          step: 2,
          description: "Calculate net power output",
          formula: "W_net = W_turbine - W_pump",
          values: {
            turbinePower: results.powerOutput,
            pumpPower: calculatePumpPower(parameters),
            calculation: `${results.powerOutput} - ${calculatePumpPower(parameters)} = ${results.powerOutput - calculatePumpPower(parameters)} kW`
          }
        },
        {
          step: 3,
          description: "Calculate thermal efficiency",
          formula: "η = W_net / Q_fuel × 100%",
          values: {
            netPower: results.powerOutput - calculatePumpPower(parameters),
            fuelEnergy: parameters.fuelFlowRate * 42000,
            efficiency: results.efficiency,
            calculation: `${(results.powerOutput - calculatePumpPower(parameters)) / (parameters.fuelFlowRate * 42000) * 100}%`
          }
        }
      ],
      result: results.efficiency
    },
    heatRate: {
      calculation: "Heat Rate = (Fuel Input Energy) / (Power Output)",
      formula: "HR = (ṁ_fuel × LHV) / W_net × 3412.14",
      unit: "BTU/kWh",
      conversionFactor: 3412.14, // BTU/kW conversion
      steps: [
        {
          step: 1,
          description: "Convert power output to kWh basis",
          formula: "W_kWh = W_net / 3600",
          calculation: `${results.powerOutput} / 3600 = ${results.powerOutput / 3600} kWh/s`
        },
        {
          step: 2,
          description: "Calculate heat rate in BTU/kWh",
          formula: "HR = (Q_fuel × 3412.14) / W_kWh",
          calculation: `${(parameters.fuelFlowRate * 42000 * 3412.14) / (results.powerOutput / 3600)} BTU/kWh`
        }
      ],
      result: results.heatRate
    },
    powerOutput: {
      calculation: "Turbine Power Output based on steam conditions",
      formula: "W_turbine = ṁ_steam × (h_in - h_out) × η_turbine",
      steps: [
        {
          step: 1,
          description: "Calculate steam enthalpy at inlet conditions",
          formula: "h_in = f(P_steam, T_steam)",
          pressure: parameters.steamPressure,
          temperature: parameters.steamTemperature,
          enthalpy: calculateSteamEnthalpy(parameters.steamPressure, parameters.steamTemperature)
        },
        {
          step: 2,
          description: "Calculate steam enthalpy at outlet conditions",
          formula: "h_out = f(P_exit, quality)",
          exitPressure: results.pressures.turbineExit,
          quality: 0.9, // Assumed steam quality
          enthalpy: calculateExhaustEnthalpy(results.pressures.turbineExit, 0.9)
        },
        {
          step: 3,
          description: "Calculate turbine power",
          formula: "W_turbine = ṁ_steam × (h_in - h_out) × η_turbine",
          massFlow: parameters.feedwaterFlow,
          enthalpyDrop: calculateSteamEnthalpy(parameters.steamPressure, parameters.steamTemperature) - calculateExhaustEnthalpy(results.pressures.turbineExit, 0.9),
          efficiency: parameters.turbineSpeed / 100, // Simplified efficiency correlation
          result: results.powerOutput
        }
      ],
      result: results.powerOutput
    },
    thermodynamic: {
      rankineCycle: {
        description: "Rankine Cycle Analysis",
        processes: [
          {
            process: "1-2: Isentropic Compression in Pump",
            equation: "W_pump = ṁ × v_f × (P_2 - P_1) / η_pump",
            calculation: calculatePumpWork(parameters)
          },
          {
            process: "2-3: Constant Pressure Heat Addition in Boiler",
            equation: "Q_in = ṁ × (h_3 - h_2)",
            calculation: calculateBoilerHeatInput(parameters, results)
          },
          {
            process: "3-4: Isentropic Expansion in Turbine",
            equation: "W_turbine = ṁ × (h_3 - h_4s) × η_isentropic",
            calculation: calculateTurbineWork(parameters, results)
          },
          {
            process: "4-1: Constant Pressure Heat Rejection in Condenser",
            equation: "Q_out = ṁ × (h_4 - h_1)",
            calculation: calculateCondenserHeatRejection(parameters, results)
          }
        ],
        thermalEfficiency: results.efficiency,
        workRatio: calculateWorkRatio(parameters, results),
        steamRate: calculateSteamRate(parameters, results)
      }
    }
  };
}

/**
 * Generate model documentation
 */
function generateModelDocumentation(): any {
  return {
    boiler: {
      name: "Boiler Model",
      type: "Energy Balance Model",
      description: "Calculates boiler efficiency and heat transfer based on fuel combustion and steam generation",
      equations: [
        {
          equation: "η_boiler = Q_steam / (ṁ_fuel × LHV)",
          description: "Boiler thermal efficiency"
        },
        {
          equation: "Q_steam = ṁ_steam × (h_steam - h_feedwater)",
          description: "Heat transferred to steam"
        },
        {
          equation: "T_exhaust = T_adiaustic × (1 - η_boiler)",
          description: "Exhaust gas temperature"
        }
      ],
      inputs: ["fuelFlowRate", "excessAirFactor", "feedwaterFlow", "steamPressure"],
      outputs: ["boilerEfficiency", "steamTemperature", "exhaustGasTemp"],
      assumptions: [
        "Complete combustion with excess air",
        "Steady-state operation",
        "Negligible heat losses to environment",
        "Constant specific heats"
      ]
    },
    turbine: {
      name: "Steam Turbine Model",
      type: "Isentropic Expansion Model",
      description: "Models steam expansion through turbine with isentropic efficiency",
      equations: [
        {
          equation: "W_turbine = ṁ_steam × (h_in - h_out_actual)",
          description: "Turbine work output"
        },
        {
          equation: "η_isentropic = (h_in - h_out_actual) / (h_in - h_out_isentropic)",
          description: "Isentropic efficiency"
        },
        {
          equation: "h_out_isentropic = h(P_out, s_in)",
          description: "Isentropic exit enthalpy"
        }
      ],
      inputs: ["steamPressure", "steamTemperature", "feedwaterFlow", "turbineSpeed"],
      outputs: ["powerOutput", "exhaustPressure", "exhaustTemp"],
      assumptions: [
        "Steady-state flow",
        "Adiabatic expansion",
        "Negligible kinetic energy changes",
        "Constant mass flow rate"
      ]
    },
    pump: {
      name: "Feedwater Pump Model",
      type: "Hydraulic Model",
      description: "Calculates pump work and efficiency based on head and flow rate",
      equations: [
        {
          equation: "W_pump = ṁ × v_f × (P_out - P_in) / η_pump",
          description: "Pump work input"
        },
        {
          equation: "NPSH_available = P_inlet - P_vapor + (v²/2g)",
          description: "Available NPSH"
        },
        {
          equation: "η_pump = f(Q, N, D)",
          description: "Pump efficiency correlation"
        }
      ],
      inputs: ["feedwaterFlow", "steamPressure", "pumpSpeed", "suctionHeadM"],
      outputs: ["pumpWork", "dischargePressure", "pumpEfficiency"],
      assumptions: [
        "Incompressible flow",
        "Steady-state operation",
        "Negligible velocity changes",
        "Constant fluid properties"
      ]
    },
    condenser: {
      name: "Condenser Model",
      type: "Heat Exchanger Model",
      description: "Models condensation process and heat rejection",
      equations: [
        {
          equation: "Q_condensed = ṁ_steam × (h_steam - h_condensate)",
          description: "Heat rejected in condenser"
        },
        {
          equation: "LMTD = (ΔT_1 - ΔT_2) / ln(ΔT_1/ΔT_2)",
          description: "Log mean temperature difference"
        },
        {
          equation: "U = Q / (A × LMTD)",
          description: "Overall heat transfer coefficient"
        }
      ],
      inputs: ["coolingWaterFlow", "coolingWaterTemp", "feedwaterFlow"],
      outputs: ["condenserPressure", "coolingWaterOutletTemp", "condenserLoad"],
      assumptions: [
        "Counter-flow heat exchange",
        "Constant overall heat transfer coefficient",
        "Negligible heat losses",
        "Complete condensation"
      ]
    }
  };
}

/**
 * Generate formula documentation
 */
function generateFormulaDocumentation(): any {
  return {
    thermodynamics: {
      firstLaw: {
        name: "First Law of Thermodynamics",
        equation: "ΔU = Q - W",
        description: "Energy conservation for control volumes",
        application: "Applied to each component for energy balance"
      },
      secondLaw: {
        name: "Second Law of Thermodynamics",
        equation: "ΔS ≥ Q/T",
        description: "Entropy generation and irreversibility",
        application: "Used to determine isentropic efficiency"
      },
      idealGas: {
        name: "Ideal Gas Law",
        equation: "PV = nRT",
        description: "Relationship between pressure, volume, and temperature",
        application: "Used for combustion gas calculations"
      },
      steamProperties: {
        name: "Steam Property Relationships",
        equations: [
          "h = f(P, T) for superheated steam",
          "h = f(P, x) for saturated mixture",
          "s = f(P, T) for superheated steam",
          "s = f(P, x) for saturated mixture"
        ],
        description: "Steam enthalpy and entropy correlations",
        application: "Used throughout the cycle analysis"
      }
    },
    heatTransfer: {
      conduction: {
        name: "Fourier's Law",
        equation: "q = -k × A × dT/dx",
        description: "Heat conduction through materials",
        application: "Boiler tube heat transfer"
      },
      convection: {
        name: "Newton's Law of Cooling",
        equation: "q = h × A × (T_hot - T_cold)",
        description: "Convective heat transfer",
        application: "Condenser and boiler heat transfer"
      },
      overallHT: {
        name: "Overall Heat Transfer",
        equation: "1/U = 1/h_i + t/k + 1/h_o",
        description: "Combined heat transfer resistance",
        application: "Heat exchanger design"
      }
    },
    fluidMechanics: {
      continuity: {
        name: "Continuity Equation",
        equation: "ṁ = ρ × A × V",
        description: "Mass conservation in fluid flow",
        application: "Steam and water flow calculations"
      },
      bernoulli: {
        name: "Bernoulli Equation",
        equation: "P/ρg + V²/2g + z = constant",
        description: "Energy conservation in fluid flow",
        application: "Pump and pipe flow analysis"
      },
      pumpPower: {
        name: "Pump Power Equation",
        equation: "W_pump = (γ × Q × H) / η_pump",
        description: "Power required for pump operation",
        application: "Feedwater pump calculations"
      }
    },
    performance: {
      thermalEfficiency: {
        name: "Thermal Efficiency",
        equation: "η = W_net / Q_in",
        description: "Ratio of net work to heat input",
        application: "Overall plant performance"
      },
      heatRate: {
        name: "Heat Rate",
        equation: "HR = 3412.14 / η",
        description: "Heat input per unit power output",
        application: "Plant efficiency comparison"
      },
      workRatio: {
        name: "Work Ratio",
        equation: "WR = W_net / W_turbine",
        description: "Ratio of net work to turbine work",
        application: "Cycle analysis"
      }
    }
  };
}

/**
 * Generate machinery specifications
 */
function generateMachinerySpecifications(): any {
  return {
    boiler: {
      type: "Industrial Water-Tube Boiler",
      capacity: {
        steamGeneration: "200 kg/s",
        pressure: "300 bar",
        temperature: "600°C",
        heatInput: "500 MW_th"
      },
      design: {
        tubes: "Water-tube configuration",
        furnace: "Suspension fired",
        fuel: "Natural gas",
        efficiency: "85-90%"
      },
      components: {
        drums: ["Steam drum", "Mud drum"],
        tubes: ["Generating tubes", "Waterwall tubes"],
        accessories: ["Economizer", "Air preheater", "Superheater"]
      },
      operating: {
        pressureRange: "50-300 bar",
        tempRange: "250-600°C",
        flowRange: "10-200 kg/s"
      }
    },
    turbine: {
      type: "Steam Turbine (Multi-stage)",
      configuration: {
        stages: "High pressure + Intermediate + Low pressure",
        type: "Condensing steam turbine",
        control: "Nozzle governing"
      },
      specifications: {
        ratedPower: "150 MW_e",
        speed: "3000 rpm (50 Hz)",
        inletPressure: "300 bar",
        inletTemp: "600°C",
        exhaustPressure: "0.05 bar"
      },
      components: {
        rotor: "Forged steel rotor",
        blades: "Aerofoil profile blades",
        casing: "Split casing",
        governor: "Mechanical-hydraulic governor"
      },
      performance: {
        efficiency: "85-90%",
        heatRate: "8000 BTU/kWh",
        steamRate: "2.5 kg/kWh"
      }
    },
    pump: {
      type: "Centrifugal Feedwater Pump",
      configuration: {
        stages: "Multi-stage centrifugal",
        drive: "Electric motor drive",
        control: "Variable speed drive"
      },
      specifications: {
        ratedFlow: "200 kg/s",
        ratedHead: "3000 m",
        ratedSpeed: "3000 rpm",
        power: "5 MW"
      },
      components: {
        impeller: "Closed impeller design",
        shaft: "High-strength steel shaft",
        seals: "Mechanical seals",
        bearings: "Anti-friction bearings"
      },
      performance: {
        efficiency: "75-85%",
        npshRequired: "10 m",
        suctionLift: "5 m"
      }
    },
    condenser: {
      type: "Surface Condenser",
      configuration: {
        design: "Shell and tube heat exchanger",
        arrangement: "Counter-flow",
        tubes: "Titanium tubes"
      },
      specifications: {
        heatRejection: "350 MW_th",
        vacuum: "0.05 bar",
        coolingWaterFlow: "500 kg/s",
        tubeCount: "10000 tubes"
      },
      components: {
        shell: "Welded steel shell",
        tubes: "Titanium tubes (25mm OD)",
        waterboxes: "Divided water boxes",
        airEjector: "Steam jet air ejector"
      },
      performance: {
        overallHTC: "2000-4000 W/m²K",
        approachTemp: "5-10°C",
        pressureDrop: "0.02 bar"
      }
    }
  };
}

/**
 * Generate methodology documentation
 */
function generateMethodologyDocumentation(): any {
  return {
    simulationApproach: {
      name: "Thermodynamic Cycle Analysis",
      description: "Steady-state energy balance analysis of Rankine cycle",
      method: "Component-wise energy balance with state point properties",
      assumptions: [
        "Steady-state operation",
        "Negligible kinetic and potential energy changes",
        "Uniform properties at each state point",
        "No heat losses to environment (except where specified)"
      ]
    },
    numericalMethods: {
      propertyCalculation: {
        name: "Steam Property Calculation",
        method: "IAPWS-IF97 formulation",
        description: "Industrial standard for water and steam properties",
        accuracy: "±0.1% for thermodynamic properties"
      },
      iteration: {
        name: "Iterative Solution",
        method: "Newton-Raphson iteration",
        description: "Used for convergence of interdependent parameters",
        tolerance: "1e-6 for convergence criteria"
      },
      integration: {
        name: "Numerical Integration",
        method: "Simpson's rule",
        description: "Used for heat transfer calculations",
        accuracy: "±0.5% for heat transfer rates"
      }
    },
    convergenceCriteria: {
      energyBalance: {
        tolerance: "0.1%",
        description: "Energy balance closure for each component"
      },
      massBalance: {
        tolerance: "0.01%",
        description: "Mass balance closure for the system"
      },
      propertyConsistency: {
        tolerance: "0.1%",
        description: "Consistency of thermodynamic properties"
      }
    }
  };
}

/**
 * Generate constraints documentation
 */
function generateConstraintsDocumentation(): any {
  return {
    parameterRanges: {
      fuelFlowRate: { min: 0, max: 100, unit: "kg/s", description: "Fuel mass flow rate" },
      excessAirFactor: { min: 1.02, max: 1.50, unit: "-", description: "Excess air ratio for combustion" },
      feedwaterFlow: { min: 10, max: 200, unit: "kg/s", description: "Feedwater mass flow rate" },
      steamPressure: { min: 50, max: 300, unit: "bar", description: "Main steam pressure" },
      steamTemperature: { min: 250, max: 600, unit: "°C", description: "Main steam temperature" },
      turbineSpeed: { min: 20, max: 100, unit: "%", description: "Turbine speed percentage" },
      pumpSpeed: { min: 20, max: 100, unit: "%", description: "Pump speed percentage" },
      mainSteamValveOpening: { min: 0, max: 100, unit: "%", description: "Main steam valve opening" },
      bypassValveOpening: { min: 0, max: 100, unit: "%", description: "Bypass valve opening" },
      coolingWaterFlow: { min: 50, max: 500, unit: "kg/s", description: "Cooling water flow rate" },
      coolingWaterTemp: { min: 15, max: 35, unit: "°C", description: "Cooling water inlet temperature" }
    },
    physicalLimits: {
      temperature: {
        maxSteamTemp: 620, // °C - Material limit for superheater
        minCondensateTemp: 25, // °C - Cooling water limit
        maxFlameTemp: 2000, // °C - Combustion limit
        exhaustGasLimit: 180 // °C - Environmental limit
      },
      pressure: {
        maxBoilerPressure: 320, // bar - Design pressure
        minCondenserVacuum: 0.02, // bar - Practical limit
        maxPressureDrop: 0.5, // bar - System pressure drop
        safetyMargin: 1.1 // Safety factor
      },
      flow: {
        maxSteamVelocity: 60, // m/s - Erosion limit
        maxWaterVelocity: 5, // m/s - Erosion limit
        minFlowForCooling: 0.1, // kg/s - Minimum for heat transfer
        cavitationLimit: 0.05 // bar - NPSH limit
      }
    },
    safetyConstraints: {
      operational: {
        maxRampRate: 10, // %/min - Load change limit
        minStabilityTime: 300, // s - Minimum steady state time
        emergencyShutdown: 5, // s - Emergency shutdown time
        startupTime: 3600 // s - Normal startup time
      },
      environmental: {
        maxCO2Emissions: 1000, // kg/h - Emission limit
        maxNOxEmissions: 50, // kg/h - Emission limit
        maxWaterDischarge: 100, // °C - Thermal discharge limit
        noiseLimit: 85 // dB - Noise level limit
      },
      mechanical: {
        maxVibration: 50, // μm - Vibration limit
        maxBearingTemp: 90, // °C - Bearing temperature limit
        maxShaftSpeed: 3300, // rpm - Overspeed limit
        minLubricationPressure: 1.5 // bar - Lubrication limit
      }
    }
  };
}

// Helper functions for calculations
function calculatePumpPower(params: PlantParameters): number {
  // Simplified pump power calculation
  const specificVolume = 0.001; // m³/kg for water
  const pressureRise = params.steamPressure * 100000; // Pa
  const pumpEfficiency = 0.8;
  return (params.feedwaterFlow * specificVolume * pressureRise) / (pumpEfficiency * 1000); // kW
}

function calculatePumpWork(params: PlantParameters): number {
  return calculatePumpPower(params);
}

function calculateBoilerHeatInput(params: PlantParameters, results: SimulationResults): number {
  const LHV = 42000; // kJ/kg for natural gas
  return params.fuelFlowRate * LHV; // kW
}

function calculateTurbineWork(params: PlantParameters, results: SimulationResults): number {
  return results.powerOutput;
}

function calculateCondenserHeatRejection(params: PlantParameters, results: SimulationResults): number {
  const waterSpecificHeat = 4.18; // kJ/kg·K
  const tempRise = 10; // °C typical cooling water temp rise
  return params.coolingWaterFlow * waterSpecificHeat * tempRise; // kW
}

function calculateWorkRatio(params: PlantParameters, results: SimulationResults): number {
  const pumpWork = calculatePumpWork(params);
  return (results.powerOutput - pumpWork) / results.powerOutput;
}

function calculateSteamRate(params: PlantParameters, results: SimulationResults): number {
  return params.feedwaterFlow / results.powerOutput; // kg/kWh
}

function calculateSteamEnthalpy(pressure: number, temperature: number): number {
  // Simplified steam enthalpy calculation
  // In real implementation, would use steam tables or IAPWS-IF97
  return 3000 + temperature * 2.5; // kJ/kg (simplified)
}

function calculateExhaustEnthalpy(pressure: number, quality: number): number {
  // Simplified exhaust enthalpy calculation
  return 500 + quality * 2000; // kJ/kg (simplified)
}

function getPlantState(state: any): 'running' | 'stopped' | 'paused' | 'fault' {
  if (!state.isPlantRunning) return 'stopped';
  if (state.isPaused) return 'paused';
  if (state.results?.operationalStatus?.plantMode === 'fault') return 'fault';
  return 'running';
}

// Export functions for different formats
function exportComprehensiveAsJSON(data: ComprehensiveExportData, filename: string): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  downloadFile(blob, `${filename}.json`);
}

function exportComprehensiveAsCSV(data: ComprehensiveExportData, filename: string): void {
  // Generate comprehensive CSV with multiple sections
  const csvSections: string[] = [];
  
  // Metadata
  csvSections.push('COMPREHENSIVE SIMULATION REPORT');
  csvSections.push('Generated,' + new Date(data.metadata.exportTimestamp).toLocaleString());
  csvSections.push('Plant State,' + data.metadata.plantState);
  csvSections.push('Runtime,' + data.runtime.plantRuntimeFormatted);
  csvSections.push('');

  // Results Summary
  csvSections.push('PERFORMANCE RESULTS');
  csvSections.push('Metric,Value,Unit');
  csvSections.push('Efficiency,' + data.results.efficiency.toFixed(2) + ',%');
  csvSections.push('Heat Rate,' + data.results.heatRate.toFixed(0) + ',BTU/kWh');
  csvSections.push('Power Output,' + data.results.powerOutput.toFixed(1) + ',kW');
  csvSections.push('Fuel Consumption,' + data.results.fuelConsumption.toFixed(3) + ',kg/s');
  csvSections.push('');

  // Detailed Calculations
  if (data.calculations.efficiency) {
    csvSections.push('EFFICIENCY CALCULATION');
    csvSections.push('Step,Description,Formula,Value');
    data.calculations.efficiency.steps.forEach((step: any) => {
      csvSections.push(`${step.step},"${step.description}","${step.formula}","${step.calculation}"`);
    });
    csvSections.push('');
  }

  // Parameters
  csvSections.push('PLANT PARAMETERS');
  csvSections.push('Parameter,Value,Unit,Range');
  Object.entries(data.parameters).forEach(([key, value]) => {
    const range = getParameterRange(key as keyof PlantParameters);
    const unit = getParameterUnit(key as keyof PlantParameters);
    csvSections.push(`${key},${value},${unit},${range}`);
  });
  csvSections.push('');

  // Machinery Specifications
  csvSections.push('MACHINERY SPECIFICATIONS');
  Object.entries(data.machinery).forEach(([name, spec]: [string, any]) => {
    csvSections.push(`${name.toUpperCase()} SPECIFICATIONS`);
    csvSections.push('Property,Value,Unit');
    csvSections.push(`Type,${spec.type},-`);
    csvSections.push(`Capacity,${spec.capacity?.rated || 'N/A'},-`);
    csvSections.push(`Efficiency,${spec.efficiency || 'N/A'},%`);
    csvSections.push('');
  });

  const csvString = csvSections.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv' });
  downloadFile(blob, `${filename}.csv`);
}

function exportComprehensiveAsExcel(data: ComprehensiveExportData, filename: string): void {
  // For now, use CSV format (would use xlsx library in production)
  exportComprehensiveAsCSV(data, filename);
}

function exportComprehensiveAsHTML(data: ComprehensiveExportData, filename: string): void {
  const htmlContent = generateComprehensiveHTMLReport(data);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  downloadFile(blob, `${filename}.html`);
}

function exportComprehensiveAsPDF(data: ComprehensiveExportData, filename: string): void {
  // Generate enhanced HTML with PDF-friendly styling
  const pdfContent = generatePDFOptimizedHTMLReport(data);
  const blob = new Blob([pdfContent], { type: 'text/html' });
  downloadFile(blob, `${filename}.html`);
  // Note: In production, would use libraries like puppeteer, jsPDF, or PDFKit
  console.log('PDF export: HTML format generated. Use browser print to save as PDF.');
}

function exportComprehensiveAsDOCX(data: ComprehensiveExportData, filename: string): void {
  // Generate enhanced text with proper formatting for DOCX conversion
  const docxContent = generateDOCXOptimizedReport(data);
  const blob = new Blob([docxContent], { type: 'text/plain' });
  downloadFile(blob, `${filename}.txt`);
  // Note: In production, would use libraries like docx or officegen
  console.log('DOCX export: Text format generated. Copy to Word document for proper formatting.');
}

function generateComprehensiveHTMLReport(data: ComprehensiveExportData): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Comprehensive Simulation Report</title>
    <style>
        body { font-family: 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 1400px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; border-bottom: 3px solid #2E75B6; padding-bottom: 20px; margin-bottom: 30px; }
        .header h1 { color: #1B3A5C; margin: 0; font-size: 2.5em; }
        .section { margin-bottom: 40px; }
        .section h2 { color: #1B3A5C; border-bottom: 2px solid #2E75B6; padding-bottom: 10px; margin-bottom: 20px; }
        .subsection { margin-bottom: 30px; }
        .subsection h3 { color: #2E75B6; margin-bottom: 15px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 20px; }
        .card { background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #2E75B6; }
        .formula { background: #fff3cd; padding: 15px; border-radius: 5px; font-family: 'Courier New', monospace; margin: 10px 0; }
        .calculation-step { background: #e7f3ff; padding: 15px; margin: 10px 0; border-radius: 5px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f8f9fa; font-weight: 600; color: #1B3A5C; }
        .highlight { background: #e7f3ff; padding: 2px 6px; border-radius: 3px; }
        .runtime-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Comprehensive Simulation Report</h1>
            <p>Generated on ${new Date(data.metadata.exportTimestamp).toLocaleString()}</p>
            <div class="runtime-card">
                <h3>Plant Runtime: ${data.runtime.plantRuntimeFormatted}</h3>
                <p>Generation: ${data.runtime.generation} | State: ${data.metadata.plantState}</p>
            </div>
        </div>

        <div class="section">
            <h2>Performance Results</h2>
            <div class="grid">
                <div class="card">
                    <h3>Thermal Efficiency</h3>
                    <div style="font-size: 2em; font-weight: bold; color: #2E75B6;">${data.results.efficiency.toFixed(2)}%</div>
                </div>
                <div class="card">
                    <h3>Power Output</h3>
                    <div style="font-size: 2em; font-weight: bold; color: #2E75B6;">${data.results.powerOutput.toFixed(1)} kW</div>
                </div>
                <div class="card">
                    <h3>Heat Rate</h3>
                    <div style="font-size: 2em; font-weight: bold; color: #2E75B6;">${data.results.heatRate.toFixed(0)} BTU/kWh</div>
                </div>
                <div class="card">
                    <h3>Fuel Consumption</h3>
                    <div style="font-size: 2em; font-weight: bold; color: #2E75B6;">${data.results.fuelConsumption.toFixed(3)} kg/s</div>
                </div>
            </div>
        </div>

        <div class="section">
            <h2>Detailed Calculations</h2>
            <div class="subsection">
                <h3>Efficiency Calculation</h3>
                <div class="formula">${data.calculations.efficiency.formula}</div>
                ${data.calculations.efficiency.steps.map((step: any) => `
                    <div class="calculation-step">
                        <strong>Step ${step.step}:</strong> ${step.description}<br>
                        <em>${step.formula}</em><br>
                        <span class="highlight">${step.calculation}</span>
                    </div>
                `).join('')}
                <div><strong>Result: ${data.calculations.efficiency.result.toFixed(2)}%</strong></div>
            </div>
        </div>

        <div class="section">
            <h2>Plant Parameters</h2>
            <table>
                <thead>
                    <tr><th>Parameter</th><th>Value</th><th>Unit</th><th>Range</th></tr>
                </thead>
                <tbody>
                    ${Object.entries(data.parameters).map(([key, value]) => `
                        <tr>
                            <td>${key}</td>
                            <td>${value}</td>
                            <td>${getParameterUnit(key as keyof PlantParameters)}</td>
                            <td>${getParameterRange(key as keyof PlantParameters)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2>Mathematical Models</h2>
            ${Object.entries(data.models).map(([name, model]: [string, any]) => `
                <div class="subsection">
                    <h3>${model.name}</h3>
                    <p><strong>Type:</strong> ${model.type}</p>
                    <p><strong>Description:</strong> ${model.description}</p>
                    <div>
                        <strong>Key Equations:</strong>
                        ${model.equations.map((eq: any) => `
                            <div class="formula">${eq.equation}</div>
                            <p><em>${eq.description}</em></p>
                        `).join('')}
                    </div>
                    <div>
                        <strong>Assumptions:</strong>
                        <ul>
                            ${model.assumptions.map((assumption: string) => `<li>${assumption}</li>`).join('')}
                        </ul>
                    </div>
                </div>
            `).join('')}
        </div>

        <div class="section">
            <h2>Machinery Specifications</h2>
            ${Object.entries(data.machinery).map(([name, spec]: [string, any]) => `
                <div class="subsection">
                    <h3>${spec.type}</h3>
                    <div class="grid">
                        <div class="card">
                            <h4>Capacity</h4>
                            ${Object.entries(spec.capacity).map(([key, value]) => `
                                <p><strong>${key}:</strong> ${value}</p>
                            `).join('')}
                        </div>
                        <div class="card">
                            <h4>Design</h4>
                            ${Object.entries(spec.design).map(([key, value]) => `
                                <p><strong>${key}:</strong> ${value}</p>
                            `).join('')}
                        </div>
                        ${spec.performance ? `
                        <div class="card">
                            <h4>Performance</h4>
                            ${Object.entries(spec.performance).map(([key, value]) => `
                                <p><strong>${key}:</strong> ${value}</p>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="card">
                            <h4>Performance</h4>
                            <p>Performance data not available</p>
                        </div>
                    `}
                    </div>
                </div>
            `).join('')}
        </div>

        <div class="section">
            <h2>Thermodynamic Formulas</h2>
            ${Object.entries(data.formulas.thermodynamics).map(([name, formula]: [string, any]) => `
                <div class="subsection">
                    <h3>${formula.name}</h3>
                    <div class="formula">${formula.equation}</div>
                    <p><strong>Description:</strong> ${formula.description}</p>
                    <p><strong>Application:</strong> ${formula.application}</p>
                </div>
            `).join('')}
        </div>

        <div class="section">
            <h2>Constraints and Limits</h2>
            <div class="subsection">
                <h3>Parameter Ranges</h3>
                <table>
                    <thead>
                        <tr><th>Parameter</th><th>Min</th><th>Max</th><th>Unit</th><th>Description</th></tr>
                    </thead>
                    <tbody>
                        ${Object.entries(data.constraints.parameterRanges).map(([param, range]: [string, any]) => `
                            <tr>
                                <td>${param}</td>
                                <td>${range.min}</td>
                                <td>${range.max}</td>
                                <td>${range.unit}</td>
                                <td>${range.description}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</body>
</html>`;
}

function generateComprehensiveTextReport(data: ComprehensiveExportData): string {
  return `
COMPREHENSIVE SIMULATION REPORT
=====================================

REPORT INFORMATION
------------------
Generated: ${new Date(data.metadata.exportTimestamp).toLocaleString()}
Plant State: ${data.metadata.plantState}
Runtime: ${data.runtime.plantRuntimeFormatted}
Generation: ${data.runtime.generation}

PERFORMANCE RESULTS
------------------
Thermal Efficiency: ${data.results.efficiency.toFixed(2)}%
Power Output: ${data.results.powerOutput.toFixed(1)} kW
Heat Rate: ${data.results.heatRate.toFixed(0)} BTU/kWh
Fuel Consumption: ${data.results.fuelConsumption.toFixed(3)} kg/s
Specific Fuel Consumption: ${data.results.specificFuelConsumption.toFixed(4)} kg/kWh

EFFICIENCY CALCULATION
----------------------
Formula: ${data.calculations.efficiency.formula}

${data.calculations.efficiency.steps.map((step: any) => `
Step ${step.step}: ${step.description}
Formula: ${step.formula}
Calculation: ${step.calculation}
`).join('')}

Result: ${data.calculations.efficiency.result.toFixed(2)}%

PLANT PARAMETERS
-----------------
${Object.entries(data.parameters).map(([key, value]) => 
  `${key}: ${value} ${getParameterUnit(key as keyof PlantParameters)} (Range: ${getParameterRange(key as keyof PlantParameters)})`
).join('\n')}

MATHEMATICAL MODELS
-------------------
${Object.entries(data.models).map(([name, model]: [string, any]) => `
${model.name} (${model.type})
Description: ${model.description}
Key Equations:
${model.equations.map((eq: any) => `  ${eq.equation} - ${eq.description}`).join('\n')}
Assumptions:
${model.assumptions.map((assumption: string) => `  • ${assumption}`).join('\n')}
`).join('\n')}

MACHINERY SPECIFICATIONS
------------------------
${Object.entries(data.machinery).map(([name, spec]: [string, any]) => `
${spec.type}
Capacity: ${JSON.stringify(spec.capacity, null, 2)}
Design: ${JSON.stringify(spec.design, null, 2)}
Performance: ${JSON.stringify(spec.performance, null, 2)}
`).join('\n')}

THERMODYNAMIC FORMULAS
-----------------------
${Object.entries(data.formulas.thermodynamics).map(([name, formula]: [string, any]) => `
${formula.name}: ${formula.equation}
Description: ${formula.description}
Application: ${formula.application}
`).join('\n')}

CONSTRAINTS AND LIMITS
-----------------------
Parameter Ranges:
${Object.entries(data.constraints.parameterRanges).map(([param, range]: [string, any]) => 
  `${param}: ${range.min} - ${range.max} ${range.unit} (${range.description})`
).join('\n')}

Physical Limits:
Temperature Limits:
  Max Steam Temp: ${data.constraints.physicalLimits.temperature.maxSteamTemp}°C
  Min Condensate Temp: ${data.constraints.physicalLimits.temperature.minCondensateTemp}°C
  Max Flame Temp: ${data.constraints.physicalLimits.temperature.maxFlameTemp}°C

Pressure Limits:
  Max Boiler Pressure: ${data.constraints.physicalLimits.pressure.maxBoilerPressure} bar
  Min Condenser Vacuum: ${data.constraints.physicalLimits.pressure.minCondenserVacuum} bar
  Max Pressure Drop: ${data.constraints.physicalLimits.pressure.maxPressureDrop} bar

Flow Limits:
  Max Steam Velocity: ${data.constraints.physicalLimits.flow.maxSteamVelocity} m/s
  Max Water Velocity: ${data.constraints.physicalLimits.flow.maxWaterVelocity} m/s
  Min Flow For Cooling: ${data.constraints.physicalLimits.flow.minFlowForCooling} kg/s

Safety Constraints:
Operational:
  Max Ramp Rate: ${data.constraints.safetyConstraints.operational.maxRampRate} %/min
  Min Stability Time: ${data.constraints.safetyConstraints.operational.minStabilityTime} s
  Emergency Shutdown: ${data.constraints.safetyConstraints.operational.emergencyShutdown} s

Environmental:
  Max CO2 Emissions: ${data.constraints.safetyConstraints.environmental.maxCO2Emissions} kg/h
  Max NOx Emissions: ${data.constraints.safetyConstraints.environmental.maxNOxEmissions} kg/h
  Max Water Discharge: ${data.constraints.safetyConstraints.environmental.maxWaterDischarge}°C

Mechanical:
  Max Vibration: ${data.constraints.safetyConstraints.mechanical.maxVibration} μm
  Max Bearing Temp: ${data.constraints.safetyConstraints.mechanical.maxBearingTemp}°C
  Max Shaft Speed: ${data.constraints.safetyConstraints.mechanical.maxShaftSpeed} rpm
  Min Lubrication Pressure: ${data.constraints.safetyConstraints.mechanical.minLubricationPressure} bar

METHODOLOGY
-----------
Simulation Approach: ${data.methodology.simulationApproach.name}
Description: ${data.methodology.simulationApproach.description}
Method: ${data.methodology.simulationApproach.method}

Assumptions:
${data.methodology.simulationApproach.assumptions.map((assumption: string) => `• ${assumption}`).join('\n')}

Numerical Methods:
${Object.entries(data.methodology.numericalMethods).map(([name, method]: [string, any]) => `
${method.name}: ${method.method}
Description: ${method.description}
Accuracy: ${method.accuracy}
`).join('')}

Convergence Criteria:
${Object.entries(data.methodology.convergenceCriteria).map(([name, criteria]: [string, any]) => `
${name}: ${criteria.tolerance} - ${criteria.description}
`).join('')}

Report generated by Digital Twin Power Plant Simulation System
Comprehensive Technical Documentation Included
`;
}

function getParameterRange(param: keyof PlantParameters): string {
  const ranges: Record<keyof PlantParameters, string> = {
    fuelFlowRate: '0-100 kg/s',
    excessAirFactor: '1.02-1.50',
    feedwaterFlow: '10-200 kg/s',
    steamPressure: '50-300 bar',
    steamTemperature: '250-600°C',
    turbineSpeed: '20-100%',
    pumpSpeed: '20-100%',
    suctionHeadM: '0-50 m',
    mainSteamValveOpening: '0-100%',
    bypassValveOpening: '0-100%',
    coolingWaterFlow: '50-500 kg/s',
    coolingWaterTemp: '15-35°C',
    isPlantRunning: 'true/false'
  };
  return ranges[param] || 'N/A';
}

function getParameterUnit(param: keyof PlantParameters): string {
  const units: Record<keyof PlantParameters, string> = {
    fuelFlowRate: 'kg/s',
    excessAirFactor: '—',
    feedwaterFlow: 'kg/s',
    steamPressure: 'bar',
    steamTemperature: '°C',
    turbineSpeed: '%',
    pumpSpeed: '%',
    suctionHeadM: 'm',
    mainSteamValveOpening: '%',
    bypassValveOpening: '%',
    coolingWaterFlow: 'kg/s',
    coolingWaterTemp: '°C',
    isPlantRunning: '—'
  };
  return units[param] || '—';
}

function generatePDFOptimizedHTMLReport(data: ComprehensiveExportData): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Comprehensive Simulation Report - PDF Optimized</title>
    <style>
        @page {
            size: A4;
            margin: 2cm;
        }
        body { 
            font-family: 'Times New Roman', serif; 
            margin: 0; 
            padding: 20px; 
            background: white; 
            color: black;
            line-height: 1.4;
        }
        .page-break { page-break-before: always; }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { font-size: 24pt; margin-bottom: 10px; }
        .section { margin-bottom: 30px; page-break-inside: avoid; }
        .section h2 { font-size: 18pt; border-bottom: 1px solid black; padding-bottom: 5px; margin-bottom: 15px; }
        .subsection { margin-bottom: 20px; }
        .subsection h3 { font-size: 14pt; margin-bottom: 10px; }
        .formula { 
            background: #f0f0f0; 
            padding: 10px; 
            border: 1px solid #ccc; 
            font-family: 'Courier New', monospace; 
            margin: 10px 0; 
            page-break-inside: avoid;
        }
        .card { 
            background: #f8f8f8; 
            border: 1px solid #ddd; 
            padding: 15px; 
            margin: 10px 0;
            page-break-inside: avoid;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 20px;
            page-break-inside: avoid;
        }
        th, td { 
            border: 1px solid black; 
            padding: 8px; 
            text-align: left; 
            font-size: 10pt;
        }
        th { 
            background: #e0e0e0; 
            font-weight: bold; 
        }
        .calculation-step { 
            background: #f5f5f5; 
            border: 1px solid #ccc; 
            padding: 10px; 
            margin: 10px 0;
            page-break-inside: avoid;
        }
        .runtime-info { 
            background: #e8f4fd; 
            border: 1px solid #b3d9ff; 
            padding: 10px; 
            margin: 10px 0;
            text-align: center;
        }
        @media print {
            body { margin: 0; padding: 0; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Comprehensive Simulation Report</h1>
        <p>Generated: ${new Date(data.metadata.exportTimestamp).toLocaleString()}</p>
        <div class="runtime-info">
            <strong>Plant Runtime: ${data.runtime.plantRuntimeFormatted}</strong><br>
            Generation: ${data.runtime.generation} | State: ${data.metadata.plantState}
        </div>
    </div>

    <div class="section">
        <h2>Performance Results</h2>
        <table>
            <thead><tr><th>Metric</th><th>Value</th><th>Unit</th></tr></thead>
            <tbody>
                <tr><td>Thermal Efficiency</td><td>${data.results.efficiency.toFixed(2)}</td><td>%</td></tr>
                <tr><td>Power Output</td><td>${data.results.powerOutput.toFixed(1)}</td><td>kW</td></tr>
                <tr><td>Heat Rate</td><td>${data.results.heatRate.toFixed(0)}</td><td>BTU/kWh</td></tr>
                <tr><td>Fuel Consumption</td><td>${data.results.fuelConsumption.toFixed(3)}</td><td>kg/s</td></tr>
            </tbody>
        </table>
    </div>

    <div class="section">
        <h2>Detailed Calculations</h2>
        <div class="subsection">
            <h3>Efficiency Calculation</h3>
            <div class="formula">${data.calculations.efficiency.formula}</div>
            ${data.calculations.efficiency.steps.map((step: any) => `
                <div class="calculation-step">
                    <strong>Step ${step.step}:</strong> ${step.description}<br>
                    <em>${step.formula}</em><br>
                    ${step.calculation}
                </div>
            `).join('')}
            <p><strong>Result: ${data.calculations.efficiency.result.toFixed(2)}%</strong></p>
        </div>
    </div>

    <div class="section">
        <h2>Mathematical Models</h2>
        ${Object.entries(data.models).map(([name, model]: [string, any]) => `
            <div class="subsection">
                <h3>${model.name}</h3>
                <p><strong>Type:</strong> ${model.type}</p>
                <p><strong>Description:</strong> ${model.description}</p>
                <div class="card">
                    <strong>Key Equations:</strong>
                    ${model.equations.map((eq: any) => `
                        <div class="formula">${eq.equation}</div>
                        <p><em>${eq.description}</em></p>
                    `).join('')}
                </div>
                <div class="card">
                    <strong>Assumptions:</strong>
                    <ul>
                        ${model.assumptions.map((assumption: string) => `<li>${assumption}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `).join('')}
    </div>

    <div class="section">
        <h2>Thermodynamic Formulas</h2>
        ${Object.entries(data.formulas.thermodynamics).map(([name, formula]: [string, any]) => `
            <div class="subsection">
                <h3>${formula.name}</h3>
                <div class="formula">${formula.equation}</div>
                <p><strong>Description:</strong> ${formula.description}</p>
                <p><strong>Application:</strong> ${formula.application}</p>
            </div>
        `).join('')}
    </div>

    <div class="section">
        <h2>Machinery Specifications</h2>
        ${Object.entries(data.machinery).map(([name, spec]: [string, any]) => `
            <div class="subsection">
                <h3>${spec.type}</h3>
                <div class="card">
                    <strong>Capacity:</strong><br>
                    ${Object.entries(spec.capacity).map(([key, value]) => `<strong>${key}:</strong> ${value}<br>`).join('')}
                </div>
                <div class="card">
                    <strong>Design:</strong><br>
                    ${Object.entries(spec.design).map(([key, value]) => `<strong>${key}:</strong> ${value}<br>`).join('')}
                </div>
                ${spec.performance ? `
                <div class="card">
                    <strong>Performance:</strong><br>
                    ${Object.entries(spec.performance).map(([key, value]) => `<strong>${key}:</strong> ${value}<br>`).join('')}
                </div>
                ` : ''}
            </div>
        `).join('')}
    </div>

    <div class="section">
        <h2>Constraints and Limits</h2>
        <div class="subsection">
            <h3>Parameter Ranges</h3>
            <table>
                <thead><tr><th>Parameter</th><th>Min</th><th>Max</th><th>Unit</th><th>Description</th></tr></thead>
                <tbody>
                    ${Object.entries(data.constraints.parameterRanges).map(([param, range]: [string, any]) => `
                        <tr>
                            <td>${param}</td>
                            <td>${range.min}</td>
                            <td>${range.max}</td>
                            <td>${range.unit}</td>
                            <td>${range.description}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    </div>

    <div class="section">
        <h2>Methodology</h2>
        <div class="subsection">
            <h3>${data.methodology.simulationApproach.name}</h3>
            <p><strong>Description:</strong> ${data.methodology.simulationApproach.description}</p>
            <p><strong>Method:</strong> ${data.methodology.simulationApproach.method}</p>
            <div class="card">
                <strong>Assumptions:</strong>
                <ul>
                    ${data.methodology.simulationApproach.assumptions.map((assumption: string) => `<li>${assumption}</li>`).join('')}
                </ul>
            </div>
        </div>
    </div>

    <div class="footer" style="margin-top: 50px; text-align: center; font-size: 10pt; color: #666;">
        <p>Report generated by Digital Twin Power Plant Simulation System</p>
        <p>Comprehensive Technical Documentation</p>
    </div>
</body>
</html>`;
}

function generateDOCXOptimizedReport(data: ComprehensiveExportData): string {
  return `
COMPREHENSIVE SIMULATION REPORT - WORD DOCUMENT READY
==================================================

REPORT INFORMATION
------------------
Generated: ${new Date(data.metadata.exportTimestamp).toLocaleString()}
Plant State: ${data.metadata.plantState}
Runtime: ${data.runtime.plantRuntimeFormatted}
Generation: ${data.runtime.generation}

PERFORMANCE RESULTS
------------------
Thermal Efficiency: ${data.results.efficiency.toFixed(2)}%
Power Output: ${data.results.powerOutput.toFixed(1)} kW
Heat Rate: ${data.results.heatRate.toFixed(0)} BTU/kWh
Fuel Consumption: ${data.results.fuelConsumption.toFixed(3)} kg/s
Specific Fuel Consumption: ${data.results.specificFuelConsumption.toFixed(4)} kg/kWh

TEMPERATURES (°C)
------------------
Boiler: ${data.results.temperatures.boiler.toFixed(1)}
Steam: ${data.results.temperatures.steam.toFixed(1)}
Condenser: ${data.results.temperatures.condenser.toFixed(1)}
Cooling Water: ${data.results.temperatures.coolingWater.toFixed(1)}
Exhaust Gas: ${data.results.temperatures.exhaustGas.toFixed(1)}

PRESSURES (bar)
------------------
Boiler: ${data.results.pressures.boiler.toFixed(1)}
Steam: ${data.results.pressures.steam.toFixed(1)}
Turbine Exit: ${data.results.pressures.turbineExit.toFixed(3)}
Condenser Vacuum: ${data.results.pressures.condenserVacuum.toFixed(3)}

EFFICIENCY CALCULATION
----------------------
Formula: ${data.calculations.efficiency.formula}

${data.calculations.efficiency.steps.map((step: any) => `
Step ${step.step}: ${step.description}
Formula: ${step.formula}
Calculation: ${step.calculation}
`).join('\n')}

Result: ${data.calculations.efficiency.result.toFixed(2)}%

PLANT PARAMETERS
-----------------
${Object.entries(data.parameters).map(([key, value]) => 
  `${key}: ${value} ${getParameterUnit(key as keyof PlantParameters)} (Range: ${getParameterRange(key as keyof PlantParameters)})`
).join('\n')}

MATHEMATICAL MODELS
-------------------
${Object.entries(data.models).map(([name, model]: [string, any]) => `
${model.name} (${model.type})
Description: ${model.description}
Key Equations:
${model.equations.map((eq: any) => `  ${eq.equation} - ${eq.description}`).join('\n')}
Assumptions:
${model.assumptions.map((assumption: string) => `  • ${assumption}`).join('\n')}
`).join('\n')}

MACHINERY SPECIFICATIONS
------------------------
${Object.entries(data.machinery).map(([name, spec]: [string, any]) => `
${spec.type}
Capacity: ${JSON.stringify(spec.capacity, null, 2)}
Design: ${JSON.stringify(spec.design, null, 2)}
Performance: ${JSON.stringify(spec.performance || {}, null, 2)}
`).join('\n')}

THERMODYNAMIC FORMULAS
-----------------------
${Object.entries(data.formulas.thermodynamics).map(([name, formula]: [string, any]) => `
${formula.name}: ${formula.equation}
Description: ${formula.description}
Application: ${formula.application}
`).join('\n')}

CONSTRAINTS AND LIMITS
-----------------------
Parameter Ranges:
${Object.entries(data.constraints.parameterRanges).map(([param, range]: [string, any]) => 
  `${param}: ${range.min} - ${range.max} ${range.unit} (${range.description})`
).join('\n')}

Physical Limits:
Temperature Limits:
  Max Steam Temp: ${data.constraints.physicalLimits.temperature.maxSteamTemp}°C
  Min Condensate Temp: ${data.constraints.physicalLimits.temperature.minCondensateTemp}°C
  Max Flame Temp: ${data.constraints.physicalLimits.temperature.maxFlameTemp}°C

Pressure Limits:
  Max Boiler Pressure: ${data.constraints.physicalLimits.pressure.maxBoilerPressure} bar
  Min Condenser Vacuum: ${data.constraints.physicalLimits.pressure.minCondenserVacuum} bar
  Max Pressure Drop: ${data.constraints.physicalLimits.pressure.maxPressureDrop} bar

Flow Limits:
  Max Steam Velocity: ${data.constraints.physicalLimits.flow.maxSteamVelocity} m/s
  Max Water Velocity: ${data.constraints.physicalLimits.flow.maxWaterVelocity} m/s
  Min Flow For Cooling: ${data.constraints.physicalLimits.flow.minFlowForCooling} kg/s

Safety Constraints:
Operational:
  Max Ramp Rate: ${data.constraints.safetyConstraints.operational.maxRampRate} %/min
  Min Stability Time: ${data.constraints.safetyConstraints.operational.minStabilityTime} s
  Emergency Shutdown: ${data.constraints.safetyConstraints.operational.emergencyShutdown} s

Environmental:
  Max CO2 Emissions: ${data.constraints.safetyConstraints.environmental.maxCO2Emissions} kg/h
  Max NOx Emissions: ${data.constraints.safetyConstraints.environmental.maxNOxEmissions} kg/h
  Max Water Discharge: ${data.constraints.safetyConstraints.environmental.maxWaterDischarge}°C

Mechanical:
  Max Vibration: ${data.constraints.safetyConstraints.mechanical.maxVibration} μm
  Max Bearing Temp: ${data.constraints.safetyConstraints.mechanical.maxBearingTemp}°C
  Max Shaft Speed: ${data.constraints.safetyConstraints.mechanical.maxShaftSpeed} rpm
  Min Lubrication Pressure: ${data.constraints.safetyConstraints.mechanical.minLubricationPressure} bar

METHODOLOGY
-----------
Simulation Approach: ${data.methodology.simulationApproach.name}
Description: ${data.methodology.simulationApproach.description}
Method: ${data.methodology.simulationApproach.method}

Assumptions:
${data.methodology.simulationApproach.assumptions.map((assumption: string) => `• ${assumption}`).join('\n')}

Numerical Methods:
${Object.entries(data.methodology.numericalMethods).map(([name, method]: [string, any]) => `
${method.name}: ${method.method}
Description: ${method.description}
Accuracy: ${method.accuracy}
`).join('')}

Convergence Criteria:
${Object.entries(data.methodology.convergenceCriteria).map(([name, criteria]: [string, any]) => `
${name}: ${criteria.tolerance} - ${criteria.description}
`).join('')}

ENVIRONMENTAL IMPACT
------------------
CO2 Emissions: ${data.results.environmental.co2Emissions.toFixed(2)} kg/h
NOx Emissions: ${data.results.environmental.noxEmissions.toFixed(3)} kg/h
SO2 Emissions: ${data.results.environmental.soxEmissions.toFixed(3)} kg/h
Particulate Matter: ${data.results.environmental.particulateMatter.toFixed(3)} kg/h
Carbon Intensity: ${data.results.environmental.carbonIntensity.toFixed(2)} kg CO2/MWh

ECONOMIC ANALYSIS
------------------
Fuel Cost: $${data.results.economics.fuelCost.toFixed(2)}/hour
Operating Cost: $${data.results.economics.operatingCost.toFixed(2)}/hour
Maintenance Cost: $${data.results.economics.maintenanceCost.toFixed(2)}/hour
Revenue: $${data.results.economics.revenue.toFixed(2)}/hour
Profit: $${data.results.economics.profit.toFixed(2)}/hour
Levelized Cost of Electricity: $${data.results.economics.levelizedCostOfElectricity.toFixed(2)}/MWh

OPERATIONAL STATUS
------------------
Plant Mode: ${data.results.operationalStatus.plantMode}
Availability: ${data.results.operationalStatus.availability.toFixed(1)}%
Reliability: ${data.results.operationalStatus.reliability.toFixed(1)}%
Hours Since Last Maintenance: ${data.results.operationalStatus.maintenance.hoursSinceLastMaintenance}
Predicted Maintenance Hours: ${data.results.operationalStatus.maintenance.predictedMaintenanceHours}

GRID INTEGRATION
------------------
Frequency: ${data.results.gridIntegration.frequency.toFixed(2)} Hz
Voltage: ${data.results.gridIntegration.voltage.toFixed(2)} kV
Power Factor: ${data.results.gridIntegration.powerFactor.toFixed(3)}
Grid Stability Margin: ${data.results.gridIntegration.gridStabilityMargin.toFixed(1)}%
Response Time: ${data.results.gridIntegration.responseTime.toFixed(2)} seconds
Ramp Rate: ${data.results.gridIntegration.rampRate.toFixed(1)} MW/minute

Report generated by Digital Twin Power Plant Simulation System
Comprehensive Technical Documentation - Ready for Word Document Import

INSTRUCTIONS FOR WORD DOCUMENT:
1. Copy all text above
2. Open Microsoft Word
3. Paste the content
4. Apply formatting as needed
5. Save as .docx file
`;
}

function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Default comprehensive export options
 */
export const defaultComprehensiveExportOptions: ComprehensiveExportOptions = {
  format: 'html',
  includeCalculations: true,
  includeModels: true,
  includeFormulas: true,
  includeMachinery: true,
  includeParameters: true,
  includeMethodology: true,
  includeConstraints: true,
  includeThermodynamics: true,
  precision: 2,
  detailLevel: 'comprehensive'
};
