/**
 * Core type definitions for the plant simulation system
 * These define all data structures used throughout the engine
 */

export interface PlantParameters {
  // Fuel system
  fuelFlowRate: number; // kg/s (0-100)
  excessAirFactor: number; // dimensionless λ = actual_AFR / stoich_AFR (1.02-1.50)
  
  // Steam system
  feedwaterFlow: number; // kg/s (10-200)
  steamPressure: number; // bar (50-300)
  steamTemperature: number; // °C (250-600)
  
  // Turbine & Pump
  turbineSpeed: number; // % of max (20-100)
  pumpSpeed: number; // % of max (20-100)
  suctionHeadM?: number; // Static suction head [m] for pump calculations
  
  // Control valves
  mainSteamValveOpening: number; // % (0-100)
  bypassValveOpening: number; // % (0-100)
  
  // Cooling
  coolingWaterFlow: number; // kg/s (50-500)
  coolingWaterTemp: number; // °C (15-35)
  
  // Runtime control (for variation management)
  isPlantRunning?: boolean; // Internal flag for simulation variations
}

export interface ComponentState {
  temperature: number; // °C
  pressure: number; // bar
  massFlow: number; // kg/s
  power?: number; // kW
  efficiency?: number; // %
}

// Environmental impact metrics
export interface EnvironmentalImpact {
  co2Emissions: number; // kg/h
  noxEmissions: number; // kg/h
  soxEmissions: number; // kg/h
  particulateMatter: number; // kg/h
  carbonIntensity: number; // kg CO2/MWh
}

// Economic analysis
export interface EconomicAnalysis {
  fuelCost: number; // $/hour
  operatingCost: number; // $/hour
  maintenanceCost: number; // $/hour
  revenue: number; // $/hour (based on power output)
  profit: number; // $/hour
  levelizedCostOfElectricity: number; // $/MWh
}

// Operational status and health
export interface OperationalStatus {
  plantMode: 'startup' | 'steady-state' | 'part-load' | 'shutdown' | 'maintenance' | 'emergency' | 'fault';
  availability: number; // % (uptime)
  reliability: number; // % (mean time between failures)
  maintenance: {
    hoursSinceLastMaintenance: number;
    predictedMaintenanceHours: number;
    componentHealthRatings: {
      boiler: number; // 0-100%
      turbine: number;
      pump: number;
      condenser: number;
    };
  };
  faultMessage?: string; // Optional fault description for fault mode
}

// Grid integration metrics
export interface GridIntegration {
  frequency: number; // Hz
  voltage: number; // kV
  powerFactor: number; // 0-1
  gridStabilityMargin: number; // %
  responseTime: number; // seconds (for load changes)
  rampRate: number; // MW/minute
}

// Advanced thermodynamic details
export interface ThermodynamicDetails {
  steamQuality: number; // % (dryness fraction)
  enthalpy: {
    inlet: number; // kJ/kg
    outlet: number; // kJ/kg
  };
  entropy: {
    inlet: number; // kJ/kg·K
    outlet: number; // kJ/kg·K
  };
  massBalance: {
    waterInput: number; // kg/s
    steamOutput: number; // kg/s
    condensateReturn: number; // kg/s
    makeupWater: number; // kg/s
  };
}

// Safety and compliance
export interface SafetyCompliance {
  pressureReliefValveStatus: 'normal' | 'activated' | 'fault';
  temperatureExcursions: number; // count per hour
  pressureExcursions: number; // count per hour
  emergencyShutdowns: number; // count per hour
  complianceStatus: {
    emissions: boolean;
    safety: boolean;
    efficiency: boolean;
  };
}

// Predictive analytics
export interface PredictiveAnalytics {
  nextHourEfficiency: number; // %
  nextHourPowerOutput: number; // MW
  recommendedActions: string[];
  failureProbability: {
    boiler: number; // 0-1
    turbine: number;
    pump: number;
  };
  optimalOperatingPoint: PlantParameters;
}

// Historical context
export interface HistoricalContext {
  baselineEfficiency: number; // %
  bestEfficiencyThisMonth: number; // %
  averageEfficiency: number; // % (last 24 hours)
  performanceTrend: 'improving' | 'stable' | 'declining';
  totalOperatingHours: number;
  totalEnergyProduced: number; // MWh (lifetime)
}

export interface SimulationResults {
  // Performance metrics
  efficiency: number; // % (gross thermal efficiency)
  heatRate: number; // BTU/kWh (inverse of efficiency)
  powerOutput: number; // kW (net)
  fuelConsumption: number; // kg/s
  specificFuelConsumption: number; // kg/kWh
  
  // System state
  temperatures: {
    boiler: number; // °C
    steam: number; // °C
    condenser: number; // °C
    coolingWater: number; // °C
    exhaustGas: number; // °C
  };
  pressures: {
    boiler: number; // bar
    steam: number; // bar
    turbineExit: number; // bar
    condenserVacuum: number; // bar
  };
  
  // Losses & details
  losses: {
    boilerLoss: number; // %
    turbineExhaustLoss: number; // %
    pipelineLoss: number; // %
    condenser: number; // %
    total: number; // %
  };
  
  // Component details
  componentStates: {
    boiler: ComponentState;
    turbine: ComponentState;
    pump: ComponentState;
    condenser: ComponentState;
  };

  // NEW: Comprehensive digital twin features
  environmental: EnvironmentalImpact;
  economics: EconomicAnalysis;
  operationalStatus: OperationalStatus;
  gridIntegration: GridIntegration;
  thermodynamics: ThermodynamicDetails;
  safety: SafetyCompliance;
  predictions: PredictiveAnalytics;
  historical: HistoricalContext;
  
  // Timing
  timestamp: number; // ms since start
  
  // Runtime information
  plantRuntime: number; // Runtime in seconds when these results were generated
  plantRuntimeFormatted: string; // Human-readable runtime string
}

export interface OptimizationResult {
  parameters: PlantParameters;
  metrics: {
    efficiency: number;
    heatRate: number;
    powerOutput: number;
  };
  improvement: {
    efficiencyGain: number; // percentage points
    heatRateReduction: number; // %
  };
  generation: number;
}

export interface SimulationHistoryPoint {
  timestamp: number;
  efficiency: number;
  heatRate: number;
  powerOutput: number;
  fuelConsumption: number;
}
