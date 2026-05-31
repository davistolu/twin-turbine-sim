/**
 * Control Parameter Identification and Optimization System
 * Implements the research methodology for identifying critical plant parameters
 * and applying optimization techniques to determine optimal operating conditions
 */

import { PlantParameters, SimulationResults } from './types';
import { simulatePlant } from './simulationEngine';
import { optimizePSO, objectiveMaxEfficiency, objectiveMinHeatRate } from './optimization/pso';

export interface ControlParameter {
  name: keyof PlantParameters;
  description: string;
  category: 'fuel' | 'steam' | 'turbine' | 'cooling' | 'valve';
  min: number;
  max: number;
  current: number;
  optimal: number;
  sensitivity: number; // Impact on efficiency (% change per % parameter change)
  controllability: 'high' | 'medium' | 'low'; // Ease of adjustment
  responseTime: number; // seconds
  constraints: string[];
}

export interface ControlParameters {
  fuelFlowRate?: { min?: number; max?: number };
  excessAirFactor?: { min?: number; max?: number };
  feedwaterFlow?: { min?: number; max?: number };
  steamPressure?: { min?: number; max?: number };
  steamTemperature?: { min?: number; max?: number };
  turbineSpeed?: { min?: number; max?: number };
  pumpSpeed?: { min?: number; max?: number };
  mainSteamValveOpening?: { min?: number; max?: number };
  bypassValveOpening?: { min?: number; max?: number };
  coolingWaterFlow?: { min?: number; max?: number };
  coolingWaterTemp?: { min?: number; max?: number };
  isPlantRunning?: { min?: number; max?: number };
}

export interface OptimizationScenario {
  name: string;
  description: string;
  objective: 'efficiency' | 'heatRate' | 'fuelConsumption' | 'emissions' | 'cost';
  constraints: ControlParameters;
  weights: {
    efficiency?: number;
    heatRate?: number;
    powerOutput?: number;
    emissions?: number;
    cost?: number;
  };
  priority: 'high' | 'medium' | 'low';
}

export interface ParameterSensitivity {
  parameter: keyof PlantParameters;
  sensitivity: number;
  elasticity: number;
  ranking: number;
  impactDirection: 'positive' | 'negative' | 'neutral';
  nonlinearEffects: boolean;
}

export interface OptimizationResult {
  scenario: string;
  optimalParameters: PlantParameters;
  baselineResults: SimulationResults;
  optimizedResults: SimulationResults;
  improvements: {
    efficiency: number; // percentage points
    heatRate: number; // % reduction
    powerOutput: number; // % increase
    fuelConsumption: number; // % reduction
    emissions: number; // % reduction
    cost: number; // % reduction
  };
  convergenceMetrics: {
    iterations: number;
    convergenceRate: number;
    finalFitness: number;
  };
  parameterChanges: {
    [key in keyof PlantParameters]?: {
      from: number;
      to: number;
      change: number; // % change
      impact: string;
    };
  };
  recommendations: string[];
  implementationPlan: {
    immediate: string[];
    shortTerm: string[]; // 1-3 months
    longTerm: string[]; // 3-12 months
  };
}

export class ControlParameterOptimizer {
  private controlParameters: ControlParameter[] = [];
  private optimizationScenarios: OptimizationScenario[] = [];
  
  constructor() {
    this.initializeControlParameters();
    this.initializeOptimizationScenarios();
  }

  /**
   * Initialize control parameters with their characteristics
   */
  private initializeControlParameters(): void {
    this.controlParameters = [
      {
        name: 'fuelFlowRate',
        description: 'Fuel flow rate to boiler',
        category: 'fuel',
        min: 10,
        max: 100,
        current: 40,
        optimal: 0,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 5,
        constraints: ['Combustion stability', 'Emission limits'],
      },
      {
        name: 'excessAirFactor',
        description: 'Excess air factor (λ) for combustion',
        category: 'fuel',
        min: 1.02,
        max: 1.50,
        current: 1.15,
        optimal: 1.15,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 2,
        constraints: ['Complete combustion', 'Minimum excess air'],
      },
      {
        name: 'feedwaterFlow',
        description: 'Feedwater flow rate to boiler',
        category: 'steam',
        min: 50,
        max: 200,
        current: 100,
        optimal: 0,
        sensitivity: 0,
        controllability: 'medium',
        responseTime: 10,
        constraints: ['Boiler water level', 'Steam demand'],
      },
      {
        name: 'steamPressure',
        description: 'Main steam pressure',
        category: 'steam',
        min: 50,
        max: 300,
        current: 100,
        optimal: 0,
        sensitivity: 0,
        controllability: 'medium',
        responseTime: 30,
        constraints: ['Material limits', 'Turbine design'],
      },
      {
        name: 'steamTemperature',
        description: 'Main steam temperature',
        category: 'steam',
        min: 250,
        max: 600,
        current: 540,
        optimal: 0,
        sensitivity: 0,
        controllability: 'medium',
        responseTime: 60,
        constraints: ['Material limits', 'Superheater capacity'],
      },
      {
        name: 'turbineSpeed',
        description: 'Turbine rotational speed',
        category: 'turbine',
        min: 20,
        max: 100,
        current: 90,
        optimal: 0,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 1,
        constraints: ['Grid frequency', 'Mechanical limits'],
      },
      {
        name: 'pumpSpeed',
        description: 'Feedwater pump speed',
        category: 'turbine',
        min: 20,
        max: 100,
        current: 80,
        optimal: 0,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 3,
        constraints: ['NPSH requirements', 'Flow demand'],
      },
      {
        name: 'mainSteamValveOpening',
        description: 'Main steam control valve opening',
        category: 'valve',
        min: 0,
        max: 100,
        current: 85,
        optimal: 0,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 5,
        constraints: ['Pressure drop', 'Control stability'],
      },
      {
        name: 'bypassValveOpening',
        description: 'Steam bypass valve opening',
        category: 'valve',
        min: 0,
        max: 100,
        current: 5,
        optimal: 0,
        sensitivity: 0,
        controllability: 'high',
        responseTime: 3,
        constraints: ['Minimum flow', 'Temperature control'],
      },
      {
        name: 'coolingWaterFlow',
        description: 'Cooling water flow rate',
        category: 'cooling',
        min: 50,
        max: 500,
        current: 200,
        optimal: 0,
        sensitivity: 0,
        controllability: 'medium',
        responseTime: 15,
        constraints: ['Pump capacity', 'Heat load'],
      },
      {
        name: 'coolingWaterTemp',
        description: 'Cooling water inlet temperature',
        category: 'cooling',
        min: 15,
        max: 35,
        current: 25,
        optimal: 0,
        sensitivity: 0,
        controllability: 'low',
        responseTime: 3600,
        constraints: ['Ambient conditions', 'Cooling tower performance'],
      },
    ];
  }

  /**
   * Initialize optimization scenarios
   */
  private initializeOptimizationScenarios(): void {
    this.optimizationScenarios = [
      {
        name: 'Maximum Efficiency',
        description: 'Optimize for maximum thermal efficiency',
        objective: 'efficiency',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          steamTemperature: { min: 480, max: 600 },
          fuelFlowRate: { min: 20, max: 80 },
        },
        weights: {
          efficiency: 1.0,
        },
        priority: 'high',
      },
      {
        name: 'Minimum Heat Rate',
        description: 'Optimize for minimum heat rate (maximum fuel efficiency)',
        objective: 'heatRate',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          steamTemperature: { min: 480, max: 600 },
          excessAirFactor: { min: 1.02, max: 1.50 },
        },
        weights: {
          heatRate: 1.0,
        },
        priority: 'high',
      },
      {
        name: 'Minimum Fuel Consumption',
        description: 'Optimize for minimum specific fuel consumption',
        objective: 'fuelConsumption',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          fuelFlowRate: { min: 20, max: 80 },
        },
        weights: {
          efficiency: 1.0,
        },
        priority: 'high',
      },
      {
        name: 'Minimum Emissions',
        description: 'Optimize for minimum environmental impact',
        objective: 'emissions',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          fuelFlowRate: { min: 25, max: 75 },
        },
        weights: {
          emissions: 0.6,
          efficiency: 0.4,
        },
        priority: 'medium',
      },
      {
        name: 'Minimum Operating Cost',
        description: 'Optimize for minimum total operating cost',
        objective: 'cost',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          fuelFlowRate: { min: 20, max: 70 },
        },
        weights: {
          cost: 0.5,
          efficiency: 0.3,
          emissions: 0.2,
        },
        priority: 'medium',
      },
      {
        name: 'Balanced Operation',
        description: 'Balance efficiency, emissions, and cost',
        objective: 'efficiency',
        constraints: {
          steamPressure: { min: 80, max: 250 },
          fuelFlowRate: { min: 25, max: 75 },
        },
        weights: {
          efficiency: 0.4,
          emissions: 0.3,
          cost: 0.3,
        },
        priority: 'high',
      },
    ];
  }

  /**
   * Analyze parameter sensitivity
   */
  analyzeParameterSensitivity(baseParameters: PlantParameters): ParameterSensitivity[] {
    const sensitivities: ParameterSensitivity[] = [];
    const baseResults = simulatePlant(baseParameters);
    
    this.controlParameters.forEach(param => {
      // Test ±5% variation
      const variation = 0.05;
      const upValue = param.current * (1 + variation);
      const downValue = param.current * (1 - variation);
      
      // Constrain to parameter limits
      const testUp = Math.min(param.max, Math.max(param.min, upValue));
      const testDown = Math.min(param.max, Math.max(param.min, downValue));
      
      // Test variations
      const upParams = { ...baseParameters, [param.name]: testUp };
      const downParams = { ...baseParameters, [param.name]: testDown };
      
      const upResults = simulatePlant(upParams);
      const downResults = simulatePlant(downParams);
      
      // Calculate sensitivity (efficiency change per parameter change)
      const efficiencyChangeUp = upResults.efficiency - baseResults.efficiency;
      const efficiencyChangeDown = baseResults.efficiency - downResults.efficiency;
      const avgEfficiencyChange = (efficiencyChangeUp + efficiencyChangeDown) / 2;
      const parameterChange = variation * 2; // Total change (up + down)
      
      const sensitivity = (avgEfficiencyChange / parameterChange) * 100; // % efficiency per % parameter
      const elasticity = Math.abs(avgEfficiencyChange / baseResults.efficiency) / variation;
      
      // Determine impact direction
      let impactDirection: 'positive' | 'negative' | 'neutral';
      if (Math.abs(avgEfficiencyChange) < 0.1) {
        impactDirection = 'neutral';
      } else if (avgEfficiencyChange > 0) {
        impactDirection = 'positive';
      } else {
        impactDirection = 'negative';
      }
      
      // Check for nonlinear effects
      const linearPrediction = (efficiencyChangeUp - efficiencyChangeDown) / 2;
      const actualChange = efficiencyChangeUp;
      const nonlinearEffects = Math.abs(linearPrediction - actualChange) > 0.1;
      
      sensitivities.push({
        parameter: param.name,
        sensitivity,
        elasticity,
        ranking: 0, // Will be set after sorting
        impactDirection,
        nonlinearEffects,
      });
    });
    
    // Sort by sensitivity and assign rankings
    sensitivities.sort((a, b) => Math.abs(b.sensitivity) - Math.abs(a.sensitivity));
    sensitivities.forEach((sens, index) => {
      sens.ranking = index + 1;
      // Update the control parameter sensitivity
      const controlParam = this.controlParameters.find(p => p.name === sens.parameter);
      if (controlParam) {
        controlParam.sensitivity = sens.sensitivity;
      }
    });
    
    return sensitivities;
  }

  /**
   * Identify critical control parameters
   */
  identifyCriticalParameters(baseParameters: PlantParameters): {
    critical: ControlParameter[];
    important: ControlParameter[];
    secondary: ControlParameter[];
  } {
    const sensitivities = this.analyzeParameterSensitivity(baseParameters);
    
    const critical: ControlParameter[] = [];
    const important: ControlParameter[] = [];
    const secondary: ControlParameter[] = [];
    
    sensitivities.forEach((sens, index) => {
      const param = this.controlParameters.find(p => p.name === sens.parameter)!;
      
      // Categorize based on sensitivity and controllability
      const sensitivityScore = Math.abs(sens.sensitivity);
      const controllabilityScore = param.controllability === 'high' ? 3 : 
                                  param.controllability === 'medium' ? 2 : 1;
      const totalScore = sensitivityScore * controllabilityScore;
      
      if (index < 3 && totalScore > 2) {
        critical.push(param);
      } else if (index < 6 && totalScore > 1) {
        important.push(param);
      } else {
        secondary.push(param);
      }
    });
    
    return { critical, important, secondary };
  }

  /**
   * Run optimization for a specific scenario
   */
  async runOptimization(
    scenarioName: string,
    baseParameters: PlantParameters
  ): Promise<OptimizationResult> {
    const scenario = this.optimizationScenarios.find(s => s.name === scenarioName);
    if (!scenario) {
      throw new Error(`Optimization scenario '${scenarioName}' not found`);
    }
    
    // Get baseline results
    const baselineResults = simulatePlant(baseParameters);
    
    // Create custom objective function based on scenario
    const objectiveFunction = this.createObjectiveFunction(scenario);
    
    // Configure PSO with scenario constraints
    const psoConfig = {
      bounds: {
        min: {} as Partial<PlantParameters>,
        max: {} as Partial<PlantParameters>,
      },
      maxIterations: 100,
      swarmSize: 30,
    };
    
    // Apply scenario constraints
    Object.entries(scenario.constraints).forEach(([param, constraint]) => {
      const key = param as keyof PlantParameters;
      if (constraint.min !== undefined) {
        (psoConfig.bounds.min as any)[key] = constraint.min;
      }
      if (constraint.max !== undefined) {
        (psoConfig.bounds.max as any)[key] = constraint.max;
      }
    });
    
    // Run optimization
    const optimizationResult = optimizePSO(psoConfig, objectiveFunction);
    
    // Get optimized results
    const optimizedResults = simulatePlant(optimizationResult.bestParameters);
    
    // Calculate improvements
    const improvements = this.calculateImprovements(baselineResults, optimizedResults);
    
    // Analyze parameter changes
    const parameterChanges = this.analyzeParameterChanges(baseParameters, optimizationResult.bestParameters);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(scenario, parameterChanges, improvements);
    
    // Create implementation plan
    const implementationPlan = this.createImplementationPlan(parameterChanges, scenario.priority);
    
    return {
      scenario: scenarioName,
      optimalParameters: optimizationResult.bestParameters,
      baselineResults,
      optimizedResults,
      improvements,
      convergenceMetrics: {
        iterations: optimizationResult.iterations,
        convergenceRate: 0.95, // Simplified
        finalFitness: optimizationResult.bestFitness,
      },
      parameterChanges,
      recommendations,
      implementationPlan,
    };
  }

  /**
   * Create custom objective function based on scenario
   */
  private createObjectiveFunction(scenario: OptimizationScenario): (results: SimulationResults) => number {
    return (results: SimulationResults) => {
      let score = 0;
      
      // Weighted combination of objectives
      if (scenario.weights.efficiency) {
        score += results.efficiency * scenario.weights.efficiency;
      }
      
      if (scenario.weights.heatRate) {
        score -= results.heatRate / 1000 * scenario.weights.heatRate; // Normalize and invert
      }
      
      if (scenario.weights.powerOutput) {
        score += (results.powerOutput / 1000000) * scenario.weights.powerOutput; // Normalize to MW
      }
      
      if (scenario.weights.emissions) {
        score -= (results.environmental.co2Emissions / 1000) * scenario.weights.emissions; // Normalize and invert
      }
      
      if (scenario.weights.cost) {
        score += (results.economics.profit / 10000) * scenario.weights.cost; // Normalize to $10k units
      }
      
      return score;
    };
  }

  /**
   * Calculate improvements between baseline and optimized results
   */
  private calculateImprovements(baseline: SimulationResults, optimized: SimulationResults) {
    return {
      efficiency: optimized.efficiency - baseline.efficiency,
      heatRate: ((baseline.heatRate - optimized.heatRate) / baseline.heatRate) * 100,
      powerOutput: ((optimized.powerOutput - baseline.powerOutput) / baseline.powerOutput) * 100,
      fuelConsumption: ((baseline.fuelConsumption - optimized.fuelConsumption) / baseline.fuelConsumption) * 100,
      emissions: ((baseline.environmental.co2Emissions - optimized.environmental.co2Emissions) / baseline.environmental.co2Emissions) * 100,
      cost: ((optimized.economics.profit - baseline.economics.profit) / Math.abs(baseline.economics.profit)) * 100,
    };
  }

  /**
   * Analyze parameter changes
   */
  private analyzeParameterChanges(base: PlantParameters, optimized: PlantParameters) {
    const changes: OptimizationResult['parameterChanges'] = {};
    
    Object.keys(optimized).forEach(key => {
      const paramKey = key as keyof PlantParameters;
      const from = base[paramKey] as number;
      const to = optimized[paramKey] as number;
      const change = from !== 0 ? ((to - from) / from) * 100 : 0;
      
      if (Math.abs(change) > 1) { // Only include significant changes
        const param = this.controlParameters.find(p => p.name === paramKey);
        const impact = this.getParameterImpact(paramKey, change);
        
        changes[paramKey] = {
          from,
          to,
          change,
          impact,
        };
      }
    });
    
    return changes;
  }

  /**
   * Get parameter impact description
   */
  private getParameterImpact(parameter: keyof PlantParameters, change: number): string {
    const impacts: Record<string, string> = {
      fuelFlowRate: change > 0 ? 'Increases heat input and power output' : 'Reduces fuel consumption and emissions',
      airToFuelRatio: change > 0 ? 'Improves combustion completeness, reduces excess air losses' : 'May cause incomplete combustion',
      feedwaterFlow: change > 0 ? 'Improves heat transfer, reduces boiler metal temperature' : 'May cause inadequate cooling',
      steamPressure: change > 0 ? 'Increases thermodynamic efficiency, stresses equipment' : 'Reduces efficiency, improves safety margin',
      steamTemperature: change > 0 ? 'Significantly improves cycle efficiency' : 'Reduces efficiency, extends equipment life',
      turbineSpeed: change > 0 ? 'Increases power output, affects grid frequency' : 'Reduces power output',
      pumpSpeed: change > 0 ? 'Improves feedwater pressure, increases auxiliary load' : 'Reduces auxiliary power',
      mainSteamValveOpening: change > 0 ? 'Increases steam flow, reduces pressure drop' : 'Reduces steam flow, improves control',
      bypassValveOpening: change > 0 ? 'Improves temperature control, wastes energy' : 'Reduces energy waste',
      coolingWaterFlow: change > 0 ? 'Improves condenser vacuum, reduces turbine exhaust pressure' : 'Reduces auxiliary load',
      coolingWaterTemp: change > 0 ? 'Reduces condenser performance, increases exhaust pressure' : 'Improves condenser performance',
    };
    
    return impacts[parameter] || 'Parameter change affects plant performance';
  }

  /**
   * Generate optimization recommendations
   */
  private generateRecommendations(
    scenario: OptimizationScenario,
    parameterChanges: OptimizationResult['parameterChanges'],
    improvements: OptimizationResult['improvements']
  ): string[] {
    const recommendations: string[] = [];
    
    // Add scenario-specific recommendations
    switch (scenario.objective) {
      case 'efficiency':
        recommendations.push('Focus on steam parameters (pressure and temperature) for maximum efficiency gains');
        recommendations.push('Ensure optimal air-to-fuel ratio for complete combustion');
        break;
      case 'heatRate':
        recommendations.push('Minimize all heat losses in the system');
        recommendations.push('Optimize boiler combustion and heat transfer');
        break;
      case 'fuelConsumption':
        recommendations.push('Reduce unnecessary fuel consumption while maintaining power output');
        recommendations.push('Improve overall plant efficiency to reduce fuel per unit energy');
        break;
      case 'emissions':
        recommendations.push('Optimize combustion to minimize formation of pollutants');
        recommendations.push('Consider emission control technologies if targets not met');
        break;
      case 'cost':
        recommendations.push('Balance fuel costs with maintenance requirements');
        recommendations.push('Optimize load factor for economic operation');
        break;
    }
    
    // Add parameter-specific recommendations
    Object.entries(parameterChanges).forEach(([param, change]) => {
      const paramInfo = this.controlParameters.find(p => p.name === param);
      if (paramInfo && Math.abs(change.change) > 5) {
        recommendations.push(`Adjust ${paramInfo.description} from ${change.from.toFixed(1)} to ${change.to.toFixed(1)} (${paramInfo.category})`);
      }
    });
    
    // Add improvement-based recommendations
    if (improvements.efficiency > 2) {
      recommendations.push('Significant efficiency improvement achieved - monitor for stability');
    }
    
    if (improvements.emissions > 10) {
      recommendations.push('Excellent emissions reduction - consider environmental certification');
    }
    
    return recommendations.slice(0, 10); // Limit to top 10 recommendations
  }

  /**
   * Create implementation plan
   */
  private createImplementationPlan(
    parameterChanges: OptimizationResult['parameterChanges'],
    priority: 'high' | 'medium' | 'low'
  ): OptimizationResult['implementationPlan'] {
    const immediate: string[] = [];
    const shortTerm: string[] = [];
    const longTerm: string[] = [];
    
    Object.entries(parameterChanges).forEach(([param, change]) => {
      const paramInfo = this.controlParameters.find(p => p.name === param);
      if (!paramInfo) return;
      
      const action = `Adjust ${paramInfo.description} to ${change.to.toFixed(1)}`;
      
      if (paramInfo.controllability === 'high' && paramInfo.responseTime < 10) {
        immediate.push(action);
      } else if (paramInfo.controllability === 'medium' || paramInfo.responseTime < 300) {
        shortTerm.push(action);
      } else {
        longTerm.push(action);
      }
    });
    
    // Add priority-based actions
    if (priority === 'high') {
      immediate.push('Implement real-time monitoring of key parameters');
      shortTerm.push('Install advanced control systems');
      longTerm.push('Consider equipment upgrades for sustained optimization');
    }
    
    return { immediate, shortTerm, longTerm };
  }

  /**
   * Get all control parameters
   */
  getControlParameters(): ControlParameter[] {
    return [...this.controlParameters];
  }

  /**
   * Get optimization scenarios
   */
  getOptimizationScenarios(): OptimizationScenario[] {
    return [...this.optimizationScenarios];
  }

  /**
   * Update parameter current values
   */
  updateParameterValues(currentParameters: PlantParameters): void {
    this.controlParameters.forEach(param => {
      param.current = currentParameters[param.name] as number;
    });
  }

  /**
   * Get parameter optimization summary
   */
  getOptimizationSummary(baseParameters: PlantParameters): {
    criticalParameters: ControlParameter[];
    recommendedScenarios: OptimizationScenario[];
    quickWins: string[];
  } {
    const { critical } = this.identifyCriticalParameters(baseParameters);
    
    // Recommend scenarios based on current performance
    const baseResults = simulatePlant(baseParameters);
    const recommendedScenarios = this.optimizationScenarios
      .filter(s => s.priority === 'high')
      .sort((a, b) => {
        // Prioritize scenarios that address current weaknesses
        if (baseResults.efficiency < 35 && a.objective === 'efficiency') return -1;
        if (baseResults.heatRate > 9000 && a.objective === 'heatRate') return -1;
        if (baseResults.environmental.co2Emissions > 500 && a.objective === 'emissions') return -1;
        return 0;
      })
      .slice(0, 3);
    
    // Identify quick wins (high sensitivity, high controllability parameters)
    const quickWins = critical
      .filter(p => p.controllability === 'high' && Math.abs(p.sensitivity) > 0.5)
      .map(p => `Optimize ${p.description} (potential ${Math.abs(p.sensitivity).toFixed(1)}% efficiency impact)`);
    
    return {
      criticalParameters: critical,
      recommendedScenarios,
      quickWins,
    };
  }
}

/**
 * Default optimizer instance
 */
export const defaultOptimizer = new ControlParameterOptimizer();
