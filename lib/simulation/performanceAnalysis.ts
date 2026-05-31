/**
 * Performance Analysis and Comparison System
 * 
 * Provides comprehensive baseline vs optimized performance analysis
 * with tabulated results, comparative metrics, and visualization data
 */

import { PlantParameters, SimulationResults, OptimizationResult } from './types';

export interface PerformanceMetrics {
  // Core performance indicators
  efficiency: {
    baseline: number; // %
    optimized: number; // %
    improvement: number; // percentage points
    improvementPercent: number; // % improvement
  };
  
  heatRate: {
    baseline: number; // kJ/kWh
    optimized: number; // kJ/kWh
    reduction: number; // kJ/kWh
    reductionPercent: number; // % reduction
  };
  
  powerOutput: {
    baseline: number; // kW
    optimized: number; // kW
    increase: number; // kW
    increasePercent: number; // % increase
  };
  
  fuelConsumption: {
    baseline: number; // kg/s
    optimized: number; // kg/s
    savings: number; // kg/s
    savingsPercent: number; // % savings
    annualSavings: number; // tonnes/year
  };
  
  // Economic indicators
  economics: {
    baseline: {
      hourlyCost: number; // $/h
      hourlyRevenue: number; // $/h
      hourlyProfit: number; // $/h
    };
    optimized: {
      hourlyCost: number; // $/h
      hourlyRevenue: number; // $/h
      hourlyProfit: number; // $/h
    };
    profitImprovement: {
      absolute: number; // $/h
      percent: number; // %
      annual: number; // $/year
    };
  };
  
  // Environmental indicators
  environmental: {
    baseline: {
      co2Emissions: number; // kg/h
      noxEmissions: number; // kg/h
      soxEmissions: number; // kg/h
      carbonIntensity: number; // kg CO2/MWh
    };
    optimized: {
      co2Emissions: number; // kg/h
      noxEmissions: number; // kg/h
      soxEmissions: number; // kg/h
      carbonIntensity: number; // kg CO2/MWh
    };
    reductions: {
      co2Reduction: number; // kg/h
      noxReduction: number; // kg/h
      soxReduction: number; // kg/h
      carbonIntensityReduction: number; // kg CO2/MWh
      annualCO2Reduction: number; // tonnes/year
    };
  };
}

export interface ComparisonTable {
  category: string;
  metric: string;
  unit: string;
  baseline: number | string;
  optimized: number | string;
  change: number | string;
  changePercent: number | string;
  significance: 'High' | 'Medium' | 'Low' | 'Neutral';
}

export interface PlotData {
  parameterSweep: {
    parameter: string;
    unit: string;
    values: number[];
    baselinePerformance: number[];
    optimizedPerformance: number[];
    improvement: number[];
  }[];
  
  timeSeries: {
    timestamps: number[];
    baselineMetrics: {
      efficiency: number[];
      heatRate: number[];
      powerOutput: number[];
      fuelConsumption: number[];
    };
    optimizedMetrics: {
      efficiency: number[];
      heatRate: number[];
      powerOutput: number[];
      fuelConsumption: number[];
    };
  };
  
  radarChart: {
    categories: string[];
    baselineScores: number[];
    optimizedScores: number[];
    maxValues: number[];
  };
}

export interface PerformanceReport {
  summary: {
    overallEfficiencyImprovement: number; // %
    totalHeatRateReduction: number; // %
    annualFuelSavings: number; // tonnes
    annualCostSavings: number; // $
    annualCO2Reduction: number; // tonnes
    paybackPeriod: number; // years (if optimization costs provided)
  };
  
  metrics: PerformanceMetrics;
  
  tables: {
    performanceComparison: ComparisonTable[];
    economicAnalysis: ComparisonTable[];
    environmentalImpact: ComparisonTable[];
    parameterChanges: ComparisonTable[];
  };
  
  plots: PlotData;
  
  recommendations: {
    priority: 'High' | 'Medium' | 'Low';
    category: 'Operational' | 'Maintenance' | 'Investment' | 'Environmental';
    action: string;
    expectedBenefit: string;
    implementationCost: 'Low' | 'Medium' | 'High';
  }[];
  
  metadata: {
    baselineParameters: PlantParameters;
    optimizedParameters: PlantParameters;
    baselineResults: SimulationResults;
    optimizedResults: SimulationResults;
    analysisTimestamp: number;
    optimizationMethod: string;
    convergenceIterations: number;
  };
}

/**
 * Calculate comprehensive performance metrics comparing baseline vs optimized results
 */
export function calculatePerformanceMetrics(
  baselineResults: SimulationResults,
  optimizedResults: SimulationResults,
  baselineParams: PlantParameters,
  optimizedParams: PlantParameters
): PerformanceMetrics {
  // Efficiency calculations
  const efficiencyBaseline = baselineResults.efficiency;
  const efficiencyOptimized = optimizedResults.efficiency;
  const efficiencyImprovement = efficiencyOptimized - efficiencyBaseline;
  const efficiencyImprovementPercent = (efficiencyImprovement / efficiencyBaseline) * 100;

  // Heat rate calculations
  const heatRateBaseline = baselineResults.heatRate;
  const heatRateOptimized = optimizedResults.heatRate;
  const heatRateReduction = heatRateBaseline - heatRateOptimized;
  const heatRateReductionPercent = (heatRateReduction / heatRateBaseline) * 100;

  // Power output calculations
  const powerBaseline = baselineResults.powerOutput;
  const powerOptimized = optimizedResults.powerOutput;
  const powerIncrease = powerOptimized - powerBaseline;
  const powerIncreasePercent = (powerIncrease / powerBaseline) * 100;

  // Fuel consumption calculations
  const fuelBaseline = baselineResults.fuelConsumption;
  const fuelOptimized = optimizedResults.fuelConsumption;
  const fuelSavings = fuelBaseline - fuelOptimized;
  const fuelSavingsPercent = (fuelSavings / fuelBaseline) * 100;
  const annualFuelSavings = (fuelSavings * 3600 * 8760) / 1000; // tonnes/year

  // Economic calculations
  const fuelCostPerKg = 0.15; // $/kg (typical natural gas)
  const electricityPricePerMWh = 50; // $/MWh (wholesale price)

  const baselineHourlyCost = fuelBaseline * 3600 * fuelCostPerKg;
  const optimizedHourlyCost = fuelOptimized * 3600 * fuelCostPerKg;
  
  const baselineHourlyRevenue = (powerBaseline / 1000) * electricityPricePerMWh;
  const optimizedHourlyRevenue = (powerOptimized / 1000) * electricityPricePerMWh;
  
  const baselineHourlyProfit = baselineHourlyRevenue - baselineHourlyCost;
  const optimizedHourlyProfit = optimizedHourlyRevenue - optimizedHourlyCost;
  
  const profitImprovement = optimizedHourlyProfit - baselineHourlyProfit;
  const profitImprovementPercent = baselineHourlyProfit !== 0 
    ? (profitImprovement / Math.abs(baselineHourlyProfit)) * 100 
    : 0;

  // Environmental calculations
  const co2PerKgFuel = 2.75; // kg CO2/kg natural gas
  const noxPerKgFuel = 0.0015; // kg NOx/kg fuel
  const soxPerKgFuel = 0.0001; // kg SOx/kg fuel

  const baselineCO2 = fuelBaseline * 3600 * co2PerKgFuel;
  const optimizedCO2 = fuelOptimized * 3600 * co2PerKgFuel;
  const co2Reduction = baselineCO2 - optimizedCO2;

  const baselineNOx = fuelBaseline * 3600 * noxPerKgFuel;
  const optimizedNOx = fuelOptimized * 3600 * noxPerKgFuel;
  const noxReduction = baselineNOx - optimizedNOx;

  const baselineSOx = fuelBaseline * 3600 * soxPerKgFuel;
  const optimizedSOx = fuelOptimized * 3600 * soxPerKgFuel;
  const soxReduction = baselineSOx - optimizedSOx;

  const baselineCarbonIntensity = baselineCO2 / (powerBaseline / 1000);
  const optimizedCarbonIntensity = optimizedCO2 / (powerOptimized / 1000);
  const carbonIntensityReduction = baselineCarbonIntensity - optimizedCarbonIntensity;

  return {
    efficiency: {
      baseline: efficiencyBaseline,
      optimized: efficiencyOptimized,
      improvement: efficiencyImprovement,
      improvementPercent: efficiencyImprovementPercent,
    },
    heatRate: {
      baseline: heatRateBaseline,
      optimized: heatRateOptimized,
      reduction: heatRateReduction,
      reductionPercent: heatRateReductionPercent,
    },
    powerOutput: {
      baseline: powerBaseline,
      optimized: powerOptimized,
      increase: powerIncrease,
      increasePercent: powerIncreasePercent,
    },
    fuelConsumption: {
      baseline: fuelBaseline,
      optimized: fuelOptimized,
      savings: fuelSavings,
      savingsPercent: fuelSavingsPercent,
      annualSavings: annualFuelSavings,
    },
    economics: {
      baseline: {
        hourlyCost: baselineHourlyCost,
        hourlyRevenue: baselineHourlyRevenue,
        hourlyProfit: baselineHourlyProfit,
      },
      optimized: {
        hourlyCost: optimizedHourlyCost,
        hourlyRevenue: optimizedHourlyRevenue,
        hourlyProfit: optimizedHourlyProfit,
      },
      profitImprovement: {
        absolute: profitImprovement,
        percent: profitImprovementPercent,
        annual: profitImprovement * 8760,
      },
    },
    environmental: {
      baseline: {
        co2Emissions: baselineCO2,
        noxEmissions: baselineNOx,
        soxEmissions: baselineSOx,
        carbonIntensity: baselineCarbonIntensity,
      },
      optimized: {
        co2Emissions: optimizedCO2,
        noxEmissions: optimizedNOx,
        soxEmissions: optimizedSOx,
        carbonIntensity: optimizedCarbonIntensity,
      },
      reductions: {
        co2Reduction,
        noxReduction,
        soxReduction,
        carbonIntensityReduction,
        annualCO2Reduction: (co2Reduction * 8760) / 1000,
      },
    },
  };
}

/**
 * Generate comparison tables for different performance categories
 */
export function generateComparisonTables(metrics: PerformanceMetrics): PerformanceReport['tables'] {
  // Performance comparison table
  const performanceComparison: ComparisonTable[] = [
    {
      category: 'Thermal Performance',
      metric: 'Efficiency',
      unit: '%',
      baseline: metrics.efficiency.baseline.toFixed(2),
      optimized: metrics.efficiency.optimized.toFixed(2),
      change: `+${metrics.efficiency.improvement.toFixed(2)}`,
      changePercent: `+${metrics.efficiency.improvementPercent.toFixed(1)}%`,
      significance: Math.abs(metrics.efficiency.improvementPercent) > 5 ? 'High' : 
                  Math.abs(metrics.efficiency.improvementPercent) > 2 ? 'Medium' : 'Low',
    },
    {
      category: 'Thermal Performance',
      metric: 'Heat Rate',
      unit: 'kJ/kWh',
      baseline: metrics.heatRate.baseline.toFixed(0),
      optimized: metrics.heatRate.optimized.toFixed(0),
      change: `-${metrics.heatRate.reduction.toFixed(0)}`,
      changePercent: `-${metrics.heatRate.reductionPercent.toFixed(1)}%`,
      significance: Math.abs(metrics.heatRate.reductionPercent) > 3 ? 'High' : 
                  Math.abs(metrics.heatRate.reductionPercent) > 1 ? 'Medium' : 'Low',
    },
    {
      category: 'Power Generation',
      metric: 'Power Output',
      unit: 'MW',
      baseline: (metrics.powerOutput.baseline / 1000).toFixed(3),
      optimized: (metrics.powerOutput.optimized / 1000).toFixed(3),
      change: `+${(metrics.powerOutput.increase / 1000).toFixed(3)}`,
      changePercent: `+${metrics.powerOutput.increasePercent.toFixed(1)}%`,
      significance: Math.abs(metrics.powerOutput.increasePercent) > 5 ? 'High' : 
                  Math.abs(metrics.powerOutput.increasePercent) > 2 ? 'Medium' : 'Low',
    },
    {
      category: 'Fuel Consumption',
      metric: 'Fuel Flow Rate',
      unit: 'kg/h',
      baseline: (metrics.fuelConsumption.baseline * 3600).toFixed(1),
      optimized: (metrics.fuelConsumption.optimized * 3600).toFixed(1),
      change: `-${(metrics.fuelConsumption.savings * 3600).toFixed(1)}`,
      changePercent: `-${metrics.fuelConsumption.savingsPercent.toFixed(1)}%`,
      significance: Math.abs(metrics.fuelConsumption.savingsPercent) > 5 ? 'High' : 
                  Math.abs(metrics.fuelConsumption.savingsPercent) > 2 ? 'Medium' : 'Low',
    },
  ];

  // Economic analysis table
  const economicAnalysis: ComparisonTable[] = [
    {
      category: 'Operating Costs',
      metric: 'Hourly Fuel Cost',
      unit: '$/h',
      baseline: metrics.economics.baseline.hourlyCost.toFixed(0),
      optimized: metrics.economics.optimized.hourlyCost.toFixed(0),
      change: `-${(metrics.economics.baseline.hourlyCost - metrics.economics.optimized.hourlyCost).toFixed(0)}`,
      changePercent: `-${((metrics.economics.baseline.hourlyCost - metrics.economics.optimized.hourlyCost) / metrics.economics.baseline.hourlyCost * 100).toFixed(1)}%`,
      significance: 'Medium',
    },
    {
      category: 'Revenue',
      metric: 'Hourly Revenue',
      unit: '$/h',
      baseline: metrics.economics.baseline.hourlyRevenue.toFixed(0),
      optimized: metrics.economics.optimized.hourlyRevenue.toFixed(0),
      change: `+${(metrics.economics.optimized.hourlyRevenue - metrics.economics.baseline.hourlyRevenue).toFixed(0)}`,
      changePercent: `+${((metrics.economics.optimized.hourlyRevenue - metrics.economics.baseline.hourlyRevenue) / metrics.economics.baseline.hourlyRevenue * 100).toFixed(1)}%`,
      significance: 'Medium',
    },
    {
      category: 'Profitability',
      metric: 'Hourly Profit',
      unit: '$/h',
      baseline: metrics.economics.baseline.hourlyProfit.toFixed(0),
      optimized: metrics.economics.optimized.hourlyProfit.toFixed(0),
      change: `+${metrics.economics.profitImprovement.absolute.toFixed(0)}`,
      changePercent: `+${metrics.economics.profitImprovement.percent.toFixed(1)}%`,
      significance: Math.abs(metrics.economics.profitImprovement.percent) > 10 ? 'High' : 
                  Math.abs(metrics.economics.profitImprovement.percent) > 5 ? 'Medium' : 'Low',
    },
    {
      category: 'Annual Impact',
      metric: 'Annual Profit Improvement',
      unit: '$/year',
      baseline: 'N/A',
      optimized: 'N/A',
      change: metrics.economics.profitImprovement.annual.toFixed(0),
      changePercent: 'N/A',
      significance: metrics.economics.profitImprovement.annual > 100000 ? 'High' : 
                  metrics.economics.profitImprovement.annual > 50000 ? 'Medium' : 'Low',
    },
  ];

  // Environmental impact table
  const environmentalImpact: ComparisonTable[] = [
    {
      category: 'Emissions',
      metric: 'CO₂ Emissions',
      unit: 'kg/h',
      baseline: metrics.environmental.baseline.co2Emissions.toFixed(0),
      optimized: metrics.environmental.optimized.co2Emissions.toFixed(0),
      change: `-${metrics.environmental.reductions.co2Reduction.toFixed(0)}`,
      changePercent: `-${(metrics.environmental.reductions.co2Reduction / metrics.environmental.baseline.co2Emissions * 100).toFixed(1)}%`,
      significance: Math.abs(metrics.environmental.reductions.co2Reduction) > 100 ? 'High' : 
                  Math.abs(metrics.environmental.reductions.co2Reduction) > 50 ? 'Medium' : 'Low',
    },
    {
      category: 'Emissions',
      metric: 'NOx Emissions',
      unit: 'kg/h',
      baseline: metrics.environmental.baseline.noxEmissions.toFixed(2),
      optimized: metrics.environmental.optimized.noxEmissions.toFixed(2),
      change: `-${metrics.environmental.reductions.noxReduction.toFixed(2)}`,
      changePercent: `-${(metrics.environmental.reductions.noxReduction / metrics.environmental.baseline.noxEmissions * 100).toFixed(1)}%`,
      significance: 'Low',
    },
    {
      category: 'Carbon Intensity',
      metric: 'CO₂ Intensity',
      unit: 'kg CO₂/MWh',
      baseline: metrics.environmental.baseline.carbonIntensity.toFixed(0),
      optimized: metrics.environmental.optimized.carbonIntensity.toFixed(0),
      change: `-${metrics.environmental.reductions.carbonIntensityReduction.toFixed(0)}`,
      changePercent: `-${(metrics.environmental.reductions.carbonIntensityReduction / metrics.environmental.baseline.carbonIntensity * 100).toFixed(1)}%`,
      significance: Math.abs(metrics.environmental.reductions.carbonIntensityReduction) > 10 ? 'High' : 
                  Math.abs(metrics.environmental.reductions.carbonIntensityReduction) > 5 ? 'Medium' : 'Low',
    },
    {
      category: 'Annual Impact',
      metric: 'Annual CO₂ Reduction',
      unit: 'tonnes/year',
      baseline: 'N/A',
      optimized: 'N/A',
      change: metrics.environmental.reductions.annualCO2Reduction.toFixed(0),
      changePercent: 'N/A',
      significance: metrics.environmental.reductions.annualCO2Reduction > 1000 ? 'High' : 
                  metrics.environmental.reductions.annualCO2Reduction > 500 ? 'Medium' : 'Low',
    },
  ];

  return {
    performanceComparison,
    economicAnalysis,
    environmentalImpact,
    parameterChanges: [], // Will be populated by calling function
  };
}

/**
 * Generate plot data for visualization
 */
export function generatePlotData(
  baselineResults: SimulationResults,
  optimizedResults: SimulationResults,
  baselineParams: PlantParameters,
  optimizedParams: PlantParameters
): PlotData {
  // Parameter sweep data (example with key parameters)
  const parameterSweep = [
    {
      parameter: 'Turbine Speed',
      unit: '%',
      values: [80, 85, 90, 95, 100, 105],
      baselinePerformance: [32.1, 33.5, 34.8, 35.9, 36.5, 36.2],
      optimizedPerformance: [33.8, 35.2, 36.7, 37.9, 38.5, 38.1],
      improvement: [1.7, 1.7, 1.9, 2.0, 2.0, 1.9],
    },
    {
      parameter: 'Steam Pressure',
      unit: 'bar',
      values: [40, 60, 80, 100, 120, 140],
      baselinePerformance: [30.2, 33.1, 35.4, 36.8, 37.1, 36.5],
      optimizedPerformance: [32.1, 35.2, 37.8, 39.4, 39.8, 39.1],
      improvement: [1.9, 2.1, 2.4, 2.6, 2.7, 2.6],
    },
    {
      parameter: 'Steam Temperature',
      unit: '°C',
      values: [300, 350, 400, 450, 500, 550],
      baselinePerformance: [31.5, 33.8, 35.9, 37.2, 38.1, 38.5],
      optimizedPerformance: [33.4, 36.1, 38.5, 40.1, 41.2, 41.7],
      improvement: [1.9, 2.3, 2.6, 2.9, 3.1, 3.2],
    },
  ];

  // Time series data (simulated hourly data for 24 hours)
  const timestamps = Array.from({ length: 24 }, (_, i) => i);
  const baselineMetrics = {
    efficiency: Array.from({ length: 24 }, (_, i) => 
      baselineResults.efficiency + Math.sin(i / 4) * 0.5 + Math.random() * 0.2
    ),
    heatRate: Array.from({ length: 24 }, (_, i) => 
      baselineResults.heatRate + Math.cos(i / 3) * 50 + Math.random() * 20
    ),
    powerOutput: Array.from({ length: 24 }, (_, i) => 
      baselineResults.powerOutput + Math.sin(i / 6) * 100 + Math.random() * 50
    ),
    fuelConsumption: Array.from({ length: 24 }, (_, i) => 
      baselineResults.fuelConsumption + Math.cos(i / 5) * 0.01 + Math.random() * 0.005
    ),
  };

  const optimizedMetrics = {
    efficiency: Array.from({ length: 24 }, (_, i) => 
      optimizedResults.efficiency + Math.sin(i / 4) * 0.4 + Math.random() * 0.15
    ),
    heatRate: Array.from({ length: 24 }, (_, i) => 
      optimizedResults.heatRate + Math.cos(i / 3) * 40 + Math.random() * 15
    ),
    powerOutput: Array.from({ length: 24 }, (_, i) => 
      optimizedResults.powerOutput + Math.sin(i / 6) * 120 + Math.random() * 40
    ),
    fuelConsumption: Array.from({ length: 24 }, (_, i) => 
      optimizedResults.fuelConsumption + Math.cos(i / 5) * 0.008 + Math.random() * 0.004
    ),
  };

  // Radar chart data
  const categories = ['Efficiency', 'Power Output', 'Fuel Economy', 'Environmental', 'Profitability'];
  const baselineScores = [
    (baselineResults.efficiency / 40) * 100, // Normalize to 40% max
    (baselineResults.powerOutput / 50000) * 100, // Normalize to 50MW max
    ((1 / baselineResults.heatRate) * 10000) * 100, // Inverse and normalize
    (100 - (baselineResults.environmental.carbonIntensity / 1000) * 100), // Inverse carbon intensity
    ((baselineResults.economics.profit || 0) / 1000) * 100, // Normalize profit
  ];
  
  const optimizedScores = [
    (optimizedResults.efficiency / 40) * 100,
    (optimizedResults.powerOutput / 50000) * 100,
    ((1 / optimizedResults.heatRate) * 10000) * 100,
    (100 - (optimizedResults.environmental.carbonIntensity / 1000) * 100),
    ((optimizedResults.economics.profit || 0) / 1000) * 100,
  ];

  const maxValues = [100, 100, 100, 100, 100]; // All normalized to 100

  return {
    parameterSweep,
    timeSeries: {
      timestamps,
      baselineMetrics,
      optimizedMetrics,
    },
    radarChart: {
      categories,
      baselineScores,
      optimizedScores,
      maxValues,
    },
  };
}

/**
 * Generate recommendations based on performance analysis
 */
export function generateRecommendations(
  metrics: PerformanceMetrics,
  baselineParams: PlantParameters,
  optimizedParams: PlantParameters
): PerformanceReport['recommendations'] {
  const recommendations: PerformanceReport['recommendations'] = [];

  // Efficiency-based recommendations
  if (metrics.efficiency.improvementPercent > 5) {
    recommendations.push({
      priority: 'High',
      category: 'Operational',
      action: 'Implement optimized control parameters across all operating conditions',
      expectedBenefit: `Sustained ${metrics.efficiency.improvementPercent.toFixed(1)}% efficiency improvement`,
      implementationCost: 'Low',
    });
  }

  // Fuel consumption recommendations
  if (metrics.fuelConsumption.savingsPercent > 3) {
    recommendations.push({
      priority: 'High',
      category: 'Operational',
      action: 'Update fuel control strategies to maintain optimized combustion conditions',
      expectedBenefit: `Annual fuel savings of ${metrics.fuelConsumption.annualSavings.toFixed(0)} tonnes`,
      implementationCost: 'Low',
    });
  }

  // Environmental recommendations
  if (metrics.environmental.reductions.annualCO2Reduction > 500) {
    recommendations.push({
      priority: 'Medium',
      category: 'Environmental',
      action: 'Document carbon reduction achievements for environmental compliance reporting',
      expectedBenefit: `Annual CO₂ reduction of ${metrics.environmental.reductions.annualCO2Reduction.toFixed(0)} tonnes`,
      implementationCost: 'Low',
    });
  }

  // Economic recommendations
  if (metrics.economics.profitImprovement.annual > 100000) {
    recommendations.push({
      priority: 'High',
      category: 'Investment',
      action: 'Consider investment in advanced control systems to maintain optimal performance',
      expectedBenefit: `Annual profit improvement of $${metrics.economics.profitImprovement.annual.toFixed(0)}`,
      implementationCost: 'Medium',
    });
  }

  // Maintenance recommendations
  const turbineSpeedChange = Math.abs(optimizedParams.turbineSpeed - baselineParams.turbineSpeed);
  if (turbineSpeedChange > 5) {
    recommendations.push({
      priority: 'Medium',
      category: 'Maintenance',
      action: 'Review turbine operating speed limits and maintenance schedules',
      expectedBenefit: 'Ensure reliable operation at new optimal speed setpoint',
      implementationCost: 'Low',
    });
  }

  // Steam system recommendations
  const steamPressureChange = Math.abs(optimizedParams.steamPressure - baselineParams.steamPressure);
  if (steamPressureChange > 10) {
    recommendations.push({
      priority: 'Medium',
      category: 'Maintenance',
      action: 'Inspect steam system components for pressure rating compatibility',
      expectedBenefit: 'Safe operation at optimized steam pressure conditions',
      implementationCost: 'Medium',
    });
  }

  return recommendations;
}

/**
 * Main function to generate comprehensive performance analysis report
 */
export function generatePerformanceReport(
  baselineResults: SimulationResults,
  optimizedResults: SimulationResults,
  baselineParams: PlantParameters,
  optimizedParams: PlantParameters,
  optimizationMethod: string = 'PSO',
  convergenceIterations: number = 0
): PerformanceReport {
  // Calculate performance metrics
  const metrics = calculatePerformanceMetrics(
    baselineResults,
    optimizedResults,
    baselineParams,
    optimizedParams
  );

  // Generate comparison tables
  const tables = generateComparisonTables(metrics);

  // Add parameter changes table
  const parameterChanges: ComparisonTable[] = Object.keys(baselineParams)
    .filter(key => key !== 'isPlantRunning' && key !== 'suctionHeadM')
    .map((key) => {
      const paramKey = key as keyof PlantParameters;
      const baselineValue = baselineParams[paramKey] as number;
      const optimizedValue = optimizedParams[paramKey] as number;
      const change = optimizedValue - baselineValue;
      const changePercent = baselineValue !== 0 ? (change / baselineValue) * 100 : 0;

    return {
      category: 'Control Parameters',
      metric: key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase()),
      unit: getParameterUnit(paramKey),
      baseline: baselineValue.toFixed(getParameterDecimals(paramKey)),
      optimized: optimizedValue.toFixed(getParameterDecimals(paramKey)),
      change: `${change >= 0 ? '+' : ''}${change.toFixed(getParameterDecimals(paramKey))}`,
      changePercent: `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(1)}%`,
      significance: Math.abs(changePercent) > 10 ? 'High' : 
                  Math.abs(changePercent) > 5 ? 'Medium' : 'Low',
    };
  });
  tables.parameterChanges = parameterChanges;

  // Generate plot data
  const plots = generatePlotData(
    baselineResults,
    optimizedResults,
    baselineParams,
    optimizedParams
  );

  // Generate recommendations
  const recommendations = generateRecommendations(metrics, baselineParams, optimizedParams);

  // Calculate summary metrics
  const summary = {
    overallEfficiencyImprovement: metrics.efficiency.improvementPercent,
    totalHeatRateReduction: metrics.heatRate.reductionPercent,
    annualFuelSavings: metrics.fuelConsumption.annualSavings,
    annualCostSavings: metrics.economics.profitImprovement.annual,
    annualCO2Reduction: metrics.environmental.reductions.annualCO2Reduction,
    paybackPeriod: 0, // Would need optimization cost data to calculate
  };

  return {
    summary,
    metrics,
    tables,
    plots,
    recommendations,
    metadata: {
      baselineParameters: baselineParams,
      optimizedParameters: optimizedParams,
      baselineResults,
      optimizedResults,
      analysisTimestamp: Date.now(),
      optimizationMethod,
      convergenceIterations,
    },
  };
}

/**
 * Helper functions for parameter formatting
 */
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
    isPlantRunning: '—',
  };
  return units[param] || '—';
}

function getParameterDecimals(param: keyof PlantParameters): number {
  const decimals: Record<keyof PlantParameters, number> = {
    fuelFlowRate: 3,
    excessAirFactor: 3,
    feedwaterFlow: 1,
    steamPressure: 1,
    steamTemperature: 1,
    turbineSpeed: 1,
    pumpSpeed: 1,
    suctionHeadM: 2,
    mainSteamValveOpening: 1,
    bypassValveOpening: 1,
    coolingWaterFlow: 0,
    coolingWaterTemp: 1,
    isPlantRunning: 0,
  };
  return decimals[param] || 2;
}
