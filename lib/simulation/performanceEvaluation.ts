/**
 * Comprehensive Performance Evaluation System
 * Implements all performance indicators from the research methodology:
 * - Heat Rate
 * - Thermal Efficiency  
 * - Specific Fuel Consumption
 * - Power Output
 * - Energy Losses
 * - Environmental Impact
 * - Economic Analysis
 */

import { SimulationResults, PlantParameters, EnvironmentalImpact, EconomicAnalysis } from './types';

export interface PerformanceIndicators {
  // Core performance metrics
  heatRate: {
    current: number; // BTU/kWh
    baseline: number;
    improvement: number; // % reduction
    target: number;
    status: 'excellent' | 'good' | 'fair' | 'poor';
  };
  
  thermalEfficiency: {
    current: number; // %
    baseline: number;
    improvement: number; // % points
    target: number;
    status: 'excellent' | 'good' | 'fair' | 'poor';
  };
  
  specificFuelConsumption: {
    current: number; // kg/kWh
    baseline: number;
    improvement: number; // % reduction
    target: number;
    status: 'excellent' | 'good' | 'fair' | 'poor';
  };
  
  powerOutput: {
    current: number; // kW
    baseline: number;
    improvement: number; // % increase
    target: number;
    capacityFactor: number; // %
    status: 'excellent' | 'good' | 'fair' | 'poor';
  };
  
  // Energy losses breakdown
  energyLosses: {
    boiler: {
      loss: number; // %
      causes: string[];
      recommendations: string[];
    };
    turbineExhaust: {
      loss: number; // %
      causes: string[];
      recommendations: string[];
    };
    condenser: {
      loss: number; // %
      causes: string[];
      recommendations: string[];
    };
    piping: {
      loss: number; // %
      causes: string[];
      recommendations: string[];
    };
    auxiliary: {
      loss: number; // %
      causes: string[];
      recommendations: string[];
    };
    total: number; // %
  };
  
  // Environmental performance
  environmental: {
    co2Intensity: {
      current: number; // kg CO2/MWh
      baseline: number;
      improvement: number; // % reduction
      target: number;
    };
    noxEmissions: {
      current: number; // kg/h
      baseline: number;
      improvement: number; // % reduction
    };
    soxEmissions: {
      current: number; // kg/h
      baseline: number;
      improvement: number; // % reduction
    };
    complianceStatus: {
      emissions: boolean;
      efficiency: boolean;
      safety: boolean;
    };
  };
  
  // Economic performance
  economic: {
    fuelCost: {
      current: number; // $/hour
      baseline: number;
      improvement: number; // % reduction
    };
    operatingCost: {
      current: number; // $/hour
      baseline: number;
      improvement: number; // % reduction
    };
    revenue: {
      current: number; // $/hour
      baseline: number;
      improvement: number; // % increase
    };
    profit: {
      current: number; // $/hour
      baseline: number;
      improvement: number; // % increase
    };
    levelizedCostOfElectricity: {
      current: number; // $/MWh
      baseline: number;
      improvement: number; // % reduction
      marketCompetitive: boolean;
    };
  };
  
  // Operational performance
  operational: {
    availability: {
      current: number; // %
      target: number;
      status: 'excellent' | 'good' | 'fair' | 'poor';
    };
    reliability: {
      current: number; // %
      target: number;
      mtbf: number; // hours
      status: 'excellent' | 'good' | 'fair' | 'poor';
    };
    maintenance: {
      hoursSinceLast: number;
      predictedNext: number;
      componentHealth: {
        boiler: number; // %
        turbine: number; // %
        pump: number; // %
        condenser: number; // %
      };
    };
  };
  
  // Overall performance score
  overallScore: {
    current: number; // 0-100
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    trend: 'improving' | 'stable' | 'declining';
    keyStrengths: string[];
    keyWeaknesses: string[];
  };
}

export interface PerformanceTargets {
  heatRate: number; // BTU/kWh
  thermalEfficiency: number; // %
  specificFuelConsumption: number; // kg/kWh
  powerOutput: number; // kW
  co2Intensity: number; // kg CO2/MWh
  availability: number; // %
  reliability: number; // %
}

export class PerformanceEvaluator {
  private targets: PerformanceTargets;
  
  constructor(targets: Partial<PerformanceTargets> = {}) {
    this.targets = {
      heatRate: 7600, // Industry best practice
      thermalEfficiency: 45, // Modern combined cycle
      specificFuelConsumption: 0.18, // kg/kWh
      powerOutput: 500000, // 500 MW design capacity
      co2Intensity: 350, // kg CO2/MWh
      availability: 95, // %
      reliability: 98, // %
      ...targets,
    };
  }

  /**
   * Evaluate comprehensive plant performance
   */
  evaluatePerformance(
    current: SimulationResults,
    baseline: SimulationResults,
    parameters: PlantParameters
  ): PerformanceIndicators {
    return {
      heatRate: this.evaluateHeatRate(current, baseline),
      thermalEfficiency: this.evaluateThermalEfficiency(current, baseline),
      specificFuelConsumption: this.evaluateSpecificFuelConsumption(current, baseline),
      powerOutput: this.evaluatePowerOutput(current, baseline),
      energyLosses: this.evaluateEnergyLosses(current),
      environmental: this.evaluateEnvironmentalPerformance(current, baseline),
      economic: this.evaluateEconomicPerformance(current, baseline),
      operational: this.evaluateOperationalPerformance(current),
      overallScore: this.calculateOverallScore(current, baseline),
    };
  }

  /**
   * Evaluate heat rate performance
   */
  private evaluateHeatRate(current: SimulationResults, baseline: SimulationResults) {
    const improvement = ((baseline.heatRate - current.heatRate) / baseline.heatRate) * 100;
    const status = this.getPerformanceStatus(current.heatRate, this.targets.heatRate, true);
    
    return {
      current: current.heatRate,
      baseline: baseline.heatRate,
      improvement,
      target: this.targets.heatRate,
      status,
    };
  }

  /**
   * Evaluate thermal efficiency performance
   */
  private evaluateThermalEfficiency(current: SimulationResults, baseline: SimulationResults) {
    const improvement = current.efficiency - baseline.efficiency;
    const status = this.getPerformanceStatus(current.efficiency, this.targets.thermalEfficiency, false);
    
    return {
      current: current.efficiency,
      baseline: baseline.efficiency,
      improvement,
      target: this.targets.thermalEfficiency,
      status,
    };
  }

  /**
   * Evaluate specific fuel consumption
   */
  private evaluateSpecificFuelConsumption(current: SimulationResults, baseline: SimulationResults) {
    const improvement = ((baseline.specificFuelConsumption - current.specificFuelConsumption) / baseline.specificFuelConsumption) * 100;
    const status = this.getPerformanceStatus(current.specificFuelConsumption, this.targets.specificFuelConsumption, true);
    
    return {
      current: current.specificFuelConsumption,
      baseline: baseline.specificFuelConsumption,
      improvement,
      target: this.targets.specificFuelConsumption,
      status,
    };
  }

  /**
   * Evaluate power output performance
   */
  private evaluatePowerOutput(current: SimulationResults, baseline: SimulationResults) {
    const improvement = ((current.powerOutput - baseline.powerOutput) / baseline.powerOutput) * 100;
    const capacityFactor = (current.powerOutput / this.targets.powerOutput) * 100;
    const status = this.getPerformanceStatus(capacityFactor, 85, false); // Target 85% capacity factor
    
    return {
      current: current.powerOutput,
      baseline: baseline.powerOutput,
      improvement,
      target: this.targets.powerOutput,
      capacityFactor,
      status,
    };
  }

  /**
   * Evaluate energy losses with detailed analysis
   */
  private evaluateEnergyLosses(current: SimulationResults) {
    const boilerLoss = {
      loss: current.losses.boilerLoss,
      causes: this.identifyBoilerLossCauses(current),
      recommendations: this.getBoilerLossRecommendations(current),
    };
    
    const turbineExhaustLoss = {
      loss: current.losses.turbineExhaustLoss,
      causes: this.identifyTurbineLossCauses(current),
      recommendations: this.getTurbineLossRecommendations(current),
    };
    
    const condenserLoss = {
      loss: current.losses.condenser,
      causes: this.identifyCondenserLossCauses(current),
      recommendations: this.getCondenserLossRecommendations(current),
    };
    
    const pipingLoss = {
      loss: current.losses.pipelineLoss,
      causes: this.identifyPipingLossCauses(current),
      recommendations: this.getPipingLossRecommendations(current),
    };
    
    const auxiliaryLoss = {
      loss: current.losses.total - (boilerLoss.loss + turbineExhaustLoss.loss + condenserLoss.loss + pipingLoss.loss),
      causes: ['Pump power consumption', 'Control systems', 'Lighting', 'HVAC'],
      recommendations: ['Optimize pump operation', 'Install variable frequency drives', 'Upgrade to efficient lighting'],
    };
    
    return {
      boiler: boilerLoss,
      turbineExhaust: turbineExhaustLoss,
      condenser: condenserLoss,
      piping: pipingLoss,
      auxiliary: auxiliaryLoss,
      total: current.losses.total,
    };
  }

  /**
   * Evaluate environmental performance
   */
  private evaluateEnvironmentalPerformance(current: SimulationResults, baseline: SimulationResults) {
    const co2Improvement = ((baseline.environmental.co2Emissions - current.environmental.co2Emissions) / baseline.environmental.co2Emissions) * 100;
    const co2Intensity = (current.environmental.co2Emissions / current.powerOutput) * 1000; // kg CO2/MWh
    const baselineIntensity = (baseline.environmental.co2Emissions / baseline.powerOutput) * 1000;
    const intensityImprovement = ((baselineIntensity - co2Intensity) / baselineIntensity) * 100;
    
    return {
      co2Intensity: {
        current: co2Intensity,
        baseline: baselineIntensity,
        improvement: intensityImprovement,
        target: this.targets.co2Intensity,
      },
      noxEmissions: {
        current: current.environmental.noxEmissions,
        baseline: baseline.environmental.noxEmissions,
        improvement: ((baseline.environmental.noxEmissions - current.environmental.noxEmissions) / baseline.environmental.noxEmissions) * 100,
      },
      soxEmissions: {
        current: current.environmental.soxEmissions,
        baseline: baseline.environmental.soxEmissions,
        improvement: ((baseline.environmental.soxEmissions - current.environmental.soxEmissions) / baseline.environmental.soxEmissions) * 100,
      },
      complianceStatus: current.safety.complianceStatus,
    };
  }

  /**
   * Evaluate economic performance
   */
  private evaluateEconomicPerformance(current: SimulationResults, baseline: SimulationResults) {
    const fuelCostImprovement = ((baseline.economics.fuelCost - current.economics.fuelCost) / baseline.economics.fuelCost) * 100;
    const operatingCostImprovement = ((baseline.economics.operatingCost - current.economics.operatingCost) / baseline.economics.operatingCost) * 100;
    const revenueImprovement = ((current.economics.revenue - baseline.economics.revenue) / baseline.economics.revenue) * 100;
    const profitImprovement = ((current.economics.profit - baseline.economics.profit) / Math.abs(baseline.economics.profit)) * 100;
    const lcoeImprovement = ((baseline.economics.levelizedCostOfElectricity - current.economics.levelizedCostOfElectricity) / baseline.economics.levelizedCostOfElectricity) * 100;
    
    return {
      fuelCost: {
        current: current.economics.fuelCost,
        baseline: baseline.economics.fuelCost,
        improvement: fuelCostImprovement,
      },
      operatingCost: {
        current: current.economics.operatingCost,
        baseline: baseline.economics.operatingCost,
        improvement: operatingCostImprovement,
      },
      revenue: {
        current: current.economics.revenue,
        baseline: baseline.economics.revenue,
        improvement: revenueImprovement,
      },
      profit: {
        current: current.economics.profit,
        baseline: baseline.economics.profit,
        improvement: profitImprovement,
      },
      levelizedCostOfElectricity: {
        current: current.economics.levelizedCostOfElectricity,
        baseline: baseline.economics.levelizedCostOfElectricity,
        improvement: lcoeImprovement,
        marketCompetitive: current.economics.levelizedCostOfElectricity < 50, // $50/MWh competitive threshold
      },
    };
  }

  /**
   * Evaluate operational performance
   */
  private evaluateOperationalPerformance(current: SimulationResults) {
    const availabilityStatus = this.getPerformanceStatus(current.operationalStatus.availability, this.targets.availability, false);
    const reliabilityStatus = this.getPerformanceStatus(current.operationalStatus.reliability, this.targets.reliability, false);
    
    return {
      availability: {
        current: current.operationalStatus.availability,
        target: this.targets.availability,
        status: availabilityStatus,
      },
      reliability: {
        current: current.operationalStatus.reliability,
        target: this.targets.reliability,
        mtbf: current.operationalStatus.reliability * 24 * 30, // Approximate MTBF in hours
        status: reliabilityStatus,
      },
      maintenance: {
        hoursSinceLast: current.operationalStatus.maintenance.hoursSinceLastMaintenance,
        predictedNext: current.operationalStatus.maintenance.predictedMaintenanceHours,
        componentHealth: current.operationalStatus.maintenance.componentHealthRatings,
      },
    };
  }

  /**
   * Calculate overall performance score
   */
  private calculateOverallScore(current: SimulationResults, baseline: SimulationResults) {
    // Weighted scoring system
    const weights = {
      efficiency: 0.25,
      heatRate: 0.20,
      powerOutput: 0.15,
      environmental: 0.15,
      economic: 0.15,
      operational: 0.10,
    };
    
    const scores = {
      efficiency: Math.min(100, (current.efficiency / this.targets.thermalEfficiency) * 100),
      heatRate: Math.min(100, (this.targets.heatRate / current.heatRate) * 100),
      powerOutput: Math.min(100, (current.powerOutput / this.targets.powerOutput) * 100),
      environmental: Math.min(100, (this.targets.co2Intensity / ((current.environmental.co2Emissions / current.powerOutput) * 1000)) * 100),
      economic: Math.min(100, current.economics.profit > 0 ? 100 : 50),
      operational: Math.min(100, (current.operationalStatus.availability / this.targets.availability) * 100),
    };
    
    const weightedScore = Object.entries(weights).reduce(
      (total, [key, weight]) => total + scores[key as keyof typeof scores] * weight,
      0
    );
    
    const grade = this.getGrade(weightedScore);
    const trend = this.determineTrend(current, baseline);
    const { strengths, weaknesses } = this.identifyKeyAreas(current, baseline);
    
    return {
      current: Math.round(weightedScore),
      grade,
      trend,
      keyStrengths: strengths,
      keyWeaknesses: weaknesses,
    };
  }

  /**
   * Helper methods for loss identification and recommendations
   */
  private identifyBoilerLossCauses(current: SimulationResults): string[] {
    const causes = [];
    if (current.temperatures.boiler > 550) causes.push('High stack temperature');
    if (current.componentStates.boiler.efficiency! < 85) causes.push('Poor combustion efficiency');
    causes.push('Radiation losses', 'Convection losses');
    return causes;
  }

  private getBoilerLossRecommendations(current: SimulationResults): string[] {
    const recommendations = [];
    if (current.temperatures.boiler > 550) recommendations.push('Install economizer');
    if (current.componentStates.boiler.efficiency! < 85) recommendations.push('Optimize air-to-fuel ratio');
    recommendations.push('Improve insulation', 'Clean heat transfer surfaces');
    return recommendations;
  }

  private identifyTurbineLossCauses(current: SimulationResults): string[] {
    const causes = [];
    if (current.temperatures.condenser > 50) causes.push('High exhaust pressure');
    if (current.componentStates.turbine.efficiency! < 85) causes.push('Blade fouling');
    causes.push('Internal leakage', 'Nozzle losses');
    return causes;
  }

  private getTurbineLossRecommendations(current: SimulationResults): string[] {
    const recommendations = [];
    if (current.temperatures.condenser > 50) recommendations.push('Improve condenser vacuum');
    if (current.componentStates.turbine.efficiency! < 85) recommendations.push('Clean turbine blades');
    recommendations.push('Check for internal leaks', 'Optimize nozzle geometry');
    return recommendations;
  }

  private identifyCondenserLossCauses(current: SimulationResults): string[] {
    const causes = [];
    if (current.temperatures.condenser > 45) causes.push('Inadequate cooling water');
    causes.push('Air leakage', 'Tube fouling', 'High cooling water temperature');
    return causes;
  }

  private getCondenserLossRecommendations(current: SimulationResults): string[] {
    const recommendations = [];
    if (current.temperatures.condenser > 45) recommendations.push('Increase cooling water flow');
    recommendations.push('Check for air leaks', 'Clean condenser tubes', 'Optimize cooling tower operation');
    return recommendations;
  }

  private identifyPipingLossCauses(current: SimulationResults): string[] {
    return ['Insulation degradation', 'Pressure drops', 'Heat losses to environment'];
  }

  private getPipingLossRecommendations(current: SimulationResults): string[] {
    return ['Improve pipe insulation', 'Reduce pressure drops', 'Optimize pipe routing'];
  }

  /**
   * Helper methods for performance status and grading
   */
  private getPerformanceStatus(current: number, target: number, lowerIsBetter: boolean): 'excellent' | 'good' | 'fair' | 'poor' {
    const ratio = lowerIsBetter ? target / current : current / target;
    
    if (ratio >= 1.1) return 'excellent';
    if (ratio >= 1.0) return 'good';
    if (ratio >= 0.9) return 'fair';
    return 'poor';
  }

  private getGrade(score: number): 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }

  private determineTrend(current: SimulationResults, baseline: SimulationResults): 'improving' | 'stable' | 'declining' {
    const efficiencyChange = current.efficiency - baseline.efficiency;
    const heatRateChange = baseline.heatRate - current.heatRate;
    
    if (efficiencyChange > 1 && heatRateChange > 100) return 'improving';
    if (efficiencyChange < -1 && heatRateChange < -100) return 'declining';
    return 'stable';
  }

  private identifyKeyAreas(current: SimulationResults, baseline: SimulationResults) {
    const strengths = [];
    const weaknesses = [];
    
    // Efficiency
    if (current.efficiency > baseline.efficiency + 2) {
      strengths.push('Improved thermal efficiency');
    } else if (current.efficiency < baseline.efficiency - 2) {
      weaknesses.push('Reduced thermal efficiency');
    }
    
    // Heat Rate
    if (current.heatRate < baseline.heatRate - 200) {
      strengths.push('Reduced heat rate');
    } else if (current.heatRate > baseline.heatRate + 200) {
      weaknesses.push('Increased heat rate');
    }
    
    // Environmental
    const currentCO2Intensity = (current.environmental.co2Emissions / current.powerOutput) * 1000;
    const baselineCO2Intensity = (baseline.environmental.co2Emissions / baseline.powerOutput) * 1000;
    
    if (currentCO2Intensity < baselineCO2Intensity - 10) {
      strengths.push('Reduced CO2 intensity');
    } else if (currentCO2Intensity > baselineCO2Intensity + 10) {
      weaknesses.push('Increased CO2 intensity');
    }
    
    return { strengths, weaknesses };
  }

  /**
   * Generate performance report
   */
  generateReport(indicators: PerformanceIndicators): string {
    const report = [];
    
    report.push('=== PLANT PERFORMANCE EVALUATION REPORT ===');
    report.push(`Overall Score: ${indicators.overallScore.current}/100 (Grade: ${indicators.overallScore.grade})`);
    report.push(`Trend: ${indicators.overallScore.trend.toUpperCase()}`);
    report.push('');
    
    // Core Metrics
    report.push('CORE PERFORMANCE METRICS:');
    report.push(`Heat Rate: ${indicators.heatRate.current.toFixed(0)} BTU/kWh (${indicators.heatRate.improvement.toFixed(1)}% improvement)`);
    report.push(`Thermal Efficiency: ${indicators.thermalEfficiency.current.toFixed(1)}% (${indicators.thermalEfficiency.improvement.toFixed(1)} pp improvement)`);
    report.push(`Power Output: ${(indicators.powerOutput.current / 1000).toFixed(1)} MW (${indicators.powerOutput.improvement.toFixed(1)}% improvement)`);
    report.push('');
    
    // Losses
    report.push('ENERGY LOSSES:');
    report.push(`Total Losses: ${indicators.energyLosses.total.toFixed(1)}%`);
    report.push(`  Boiler: ${indicators.energyLosses.boiler.loss.toFixed(1)}%`);
    report.push(`  Turbine Exhaust: ${indicators.energyLosses.turbineExhaust.loss.toFixed(1)}%`);
    report.push(`  Condenser: ${indicators.energyLosses.condenser.loss.toFixed(1)}%`);
    report.push(`  Piping: ${indicators.energyLosses.piping.loss.toFixed(1)}%`);
    report.push('');
    
    // Environmental
    report.push('ENVIRONMENTAL PERFORMANCE:');
    report.push(`CO2 Intensity: ${indicators.environmental.co2Intensity.current.toFixed(1)} kg CO2/MWh (${indicators.environmental.co2Intensity.improvement.toFixed(1)}% improvement)`);
    report.push(`NOx Emissions: ${indicators.environmental.noxEmissions.current.toFixed(2)} kg/h`);
    report.push(`SOx Emissions: ${indicators.environmental.soxEmissions.current.toFixed(2)} kg/h`);
    report.push('');
    
    // Economic
    report.push('ECONOMIC PERFORMANCE:');
    report.push(`Profit: $${indicators.economic.profit.current.toFixed(0)}/hour (${indicators.economic.profit.improvement.toFixed(1)}% improvement)`);
    report.push(`LCOE: $${indicators.economic.levelizedCostOfElectricity.current.toFixed(2)}/MWh`);
    report.push('');
    
    // Key Areas
    if (indicators.overallScore.keyStrengths.length > 0) {
      report.push('KEY STRENGTHS:');
      indicators.overallScore.keyStrengths.forEach(strength => report.push(`  + ${strength}`));
      report.push('');
    }
    
    if (indicators.overallScore.keyWeaknesses.length > 0) {
      report.push('AREAS FOR IMPROVEMENT:');
      indicators.overallScore.keyWeaknesses.forEach(weakness => report.push(`  - ${weakness}`));
      report.push('');
    }
    
    // Recommendations
    report.push('TOP RECOMMENDATIONS:');
    indicators.energyLosses.boiler.recommendations.slice(0, 2).forEach(rec => report.push(`  * ${rec}`));
    indicators.energyLosses.turbineExhaust.recommendations.slice(0, 1).forEach(rec => report.push(`  * ${rec}`));
    
    return report.join('\n');
  }
}

/**
 * Default performance evaluator instance
 */
export const defaultEvaluator = new PerformanceEvaluator();
