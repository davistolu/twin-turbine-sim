/**
 * Plot Generation System
 * 
 * Generates various types of response plots for performance analysis
 * including parameter sweeps, time series, and comparative visualizations
 */

import { PerformanceReport, PlotData } from '../simulation/performanceAnalysis';
import { SimulationResults, PlantParameters } from '../simulation/types';

export interface PlotConfig {
  width: number;
  height: number;
  theme: 'light' | 'dark';
  colors: {
    baseline: string;
    optimized: string;
    improvement: string;
    grid: string;
    text: string;
  };
  showDataLabels: boolean;
  showLegend: boolean;
  animationDuration: number;
}

export const DEFAULT_PLOT_CONFIG: PlotConfig = {
  width: 800,
  height: 600,
  theme: 'light',
  colors: {
    baseline: '#3b82f6',
    optimized: '#10b981',
    improvement: '#f59e0b',
    grid: '#e5e7eb',
    text: '#374151',
  },
  showDataLabels: true,
  showLegend: true,
  animationDuration: 1000,
};

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    borderWidth?: number;
    fill?: boolean;
    tension?: number;
  }[];
}

export interface PlotExport {
  type: 'png' | 'svg' | 'pdf';
  quality?: number;
  filename?: string;
}

/**
 * Generate parameter sweep plots
 */
export function generateParameterSweepPlots(
  plotData: PlotData['parameterSweep'],
  config: Partial<PlotConfig> = {}
): ChartData[] {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return plotData.map(sweep => ({
    labels: sweep.values.map(v => v.toString()),
    datasets: [
      {
        label: 'Baseline Performance',
        data: sweep.baselinePerformance,
        borderColor: finalConfig.colors.baseline,
        backgroundColor: finalConfig.colors.baseline + '20',
        borderWidth: 2,
        fill: false,
        tension: 0.4,
      },
      {
        label: 'Optimized Performance',
        data: sweep.optimizedPerformance,
        borderColor: finalConfig.colors.optimized,
        backgroundColor: finalConfig.colors.optimized + '20',
        borderWidth: 2,
        fill: false,
        tension: 0.4,
      },
      {
        label: 'Improvement',
        data: sweep.improvement,
        borderColor: finalConfig.colors.improvement,
        backgroundColor: finalConfig.colors.improvement + '40',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
      },
    ],
  }));
}

/**
 * Generate time series plots
 */
export function generateTimeSeriesPlots(
  plotData: PlotData['timeSeries'],
  config: Partial<PlotConfig> = {}
): { efficiency: ChartData; heatRate: ChartData; powerOutput: ChartData; fuelConsumption: ChartData } {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };
  const labels = plotData.timestamps.map(t => `${t}:00`);

  return {
    efficiency: {
      labels,
      datasets: [
        {
          label: 'Baseline Efficiency',
          data: plotData.baselineMetrics.efficiency,
          borderColor: finalConfig.colors.baseline,
          backgroundColor: finalConfig.colors.baseline + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
        {
          label: 'Optimized Efficiency',
          data: plotData.optimizedMetrics.efficiency,
          borderColor: finalConfig.colors.optimized,
          backgroundColor: finalConfig.colors.optimized + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
      ],
    },
    heatRate: {
      labels,
      datasets: [
        {
          label: 'Baseline Heat Rate',
          data: plotData.baselineMetrics.heatRate,
          borderColor: finalConfig.colors.baseline,
          backgroundColor: finalConfig.colors.baseline + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
        {
          label: 'Optimized Heat Rate',
          data: plotData.optimizedMetrics.heatRate,
          borderColor: finalConfig.colors.optimized,
          backgroundColor: finalConfig.colors.optimized + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
      ],
    },
    powerOutput: {
      labels,
      datasets: [
        {
          label: 'Baseline Power Output',
          data: plotData.baselineMetrics.powerOutput,
          borderColor: finalConfig.colors.baseline,
          backgroundColor: finalConfig.colors.baseline + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
        {
          label: 'Optimized Power Output',
          data: plotData.optimizedMetrics.powerOutput,
          borderColor: finalConfig.colors.optimized,
          backgroundColor: finalConfig.colors.optimized + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
      ],
    },
    fuelConsumption: {
      labels,
      datasets: [
        {
          label: 'Baseline Fuel Consumption',
          data: plotData.baselineMetrics.fuelConsumption,
          borderColor: finalConfig.colors.baseline,
          backgroundColor: finalConfig.colors.baseline + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
        {
          label: 'Optimized Fuel Consumption',
          data: plotData.optimizedMetrics.fuelConsumption,
          borderColor: finalConfig.colors.optimized,
          backgroundColor: finalConfig.colors.optimized + '20',
          borderWidth: 2,
          fill: false,
          tension: 0.3,
        },
      ],
    },
  };
}

/**
 * Generate radar chart data
 */
export function generateRadarChartData(
  plotData: PlotData['radarChart'],
  config: Partial<PlotConfig> = {}
): ChartData {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return {
    labels: plotData.categories,
    datasets: [
      {
        label: 'Baseline Performance',
        data: plotData.baselineScores,
        borderColor: finalConfig.colors.baseline,
        backgroundColor: finalConfig.colors.baseline + '40',
        borderWidth: 2,
        fill: true,
      },
      {
        label: 'Optimized Performance',
        data: plotData.optimizedScores,
        borderColor: finalConfig.colors.optimized,
        backgroundColor: finalConfig.colors.optimized + '40',
        borderWidth: 2,
        fill: true,
      },
    ],
  };
}

/**
 * Generate performance comparison bar chart
 */
export function generateComparisonBarChart(
  report: PerformanceReport,
  config: Partial<PlotConfig> = {}
): ChartData {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  const metrics = [
    'Efficiency (%)',
    'Heat Rate (kJ/kWh)',
    'Power Output (MW)',
    'Fuel Consumption (kg/h)',
  ];

  return {
    labels: metrics,
    datasets: [
      {
        label: 'Baseline',
        data: [
          report.metrics.efficiency.baseline,
          report.metrics.heatRate.baseline,
          report.metrics.powerOutput.baseline / 1000,
          report.metrics.fuelConsumption.baseline * 3600,
        ],
        borderColor: finalConfig.colors.baseline,
        backgroundColor: finalConfig.colors.baseline + '80',
        borderWidth: 1,
        fill: true,
      },
      {
        label: 'Optimized',
        data: [
          report.metrics.efficiency.optimized,
          report.metrics.heatRate.optimized,
          report.metrics.powerOutput.optimized / 1000,
          report.metrics.fuelConsumption.optimized * 3600,
        ],
        borderColor: finalConfig.colors.optimized,
        backgroundColor: finalConfig.colors.optimized + '80',
        borderWidth: 1,
        fill: true,
      },
    ],
  };
}

/**
 * Generate economic impact chart
 */
export function generateEconomicImpactChart(
  report: PerformanceReport,
  config: Partial<PlotConfig> = {}
): ChartData {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return {
    labels: ['Baseline', 'Optimized'],
    datasets: [
      {
        label: 'Hourly Cost ($/h)',
        data: [
          report.metrics.economics.baseline.hourlyCost,
          report.metrics.economics.optimized.hourlyCost,
        ],
        borderColor: '#ef4444',
        backgroundColor: '#ef4444' + '80',
        borderWidth: 2,
        fill: true,
      },
      {
        label: 'Hourly Revenue ($/h)',
        data: [
          report.metrics.economics.baseline.hourlyRevenue,
          report.metrics.economics.optimized.hourlyRevenue,
        ],
        borderColor: '#22c55e',
        backgroundColor: '#22c55e' + '80',
        borderWidth: 2,
        fill: true,
      },
      {
        label: 'Hourly Profit ($/h)',
        data: [
          report.metrics.economics.baseline.hourlyProfit,
          report.metrics.economics.optimized.hourlyProfit,
        ],
        borderColor: '#3b82f6',
        backgroundColor: '#3b82f6' + '80',
        borderWidth: 2,
        fill: true,
      },
    ],
  };
}

/**
 * Generate environmental impact chart
 */
export function generateEnvironmentalImpactChart(
  report: PerformanceReport,
  config: Partial<PlotConfig> = {}
): ChartData {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return {
    labels: ['CO₂ (kg/h)', 'NOx (kg/h)', 'SOx (kg/h)', 'Carbon Intensity (kg CO₂/MWh)'],
    datasets: [
      {
        label: 'Baseline',
        data: [
          report.metrics.environmental.baseline.co2Emissions,
          report.metrics.environmental.baseline.noxEmissions,
          report.metrics.environmental.baseline.soxEmissions,
          report.metrics.environmental.baseline.carbonIntensity,
        ],
        borderColor: finalConfig.colors.baseline,
        backgroundColor: finalConfig.colors.baseline + '80',
        borderWidth: 1,
        fill: true,
      },
      {
        label: 'Optimized',
        data: [
          report.metrics.environmental.optimized.co2Emissions,
          report.metrics.environmental.optimized.noxEmissions,
          report.metrics.environmental.optimized.soxEmissions,
          report.metrics.environmental.optimized.carbonIntensity,
        ],
        borderColor: finalConfig.colors.optimized,
        backgroundColor: finalConfig.colors.optimized + '80',
        borderWidth: 1,
        fill: true,
      },
    ],
  };
}

/**
 * Generate improvement percentage chart
 */
export function generateImprovementChart(
  report: PerformanceReport,
  config: Partial<PlotConfig> = {}
): ChartData {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return {
    labels: [
      'Efficiency',
      'Heat Rate',
      'Power Output',
      'Fuel Consumption',
      'Profit',
      'CO₂ Emissions',
    ],
    datasets: [
      {
        label: 'Improvement (%)',
        data: [
          report.metrics.efficiency.improvementPercent,
          -report.metrics.heatRate.reductionPercent, // Negative because reduction is good
          report.metrics.powerOutput.increasePercent,
          -report.metrics.fuelConsumption.savingsPercent, // Negative because reduction is good
          report.metrics.economics.profitImprovement.percent,
          -(report.metrics.environmental.reductions.co2Reduction / report.metrics.environmental.baseline.co2Emissions) * 100,
        ],
        borderColor: finalConfig.colors.improvement,
        backgroundColor: finalConfig.colors.improvement + '80',
        borderWidth: 2,
        fill: true,
      },
    ],
  };
}

/**
 * Export chart as image
 */
export function exportChart(
  chartData: ChartData,
  exportOptions: PlotExport = { type: 'png' }
): void {
  // This would integrate with a charting library like Chart.js
  // For now, we'll create a placeholder implementation
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Set canvas size
  canvas.width = DEFAULT_PLOT_CONFIG.width;
  canvas.height = DEFAULT_PLOT_CONFIG.height;

  // Create simple visualization (placeholder)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw title
  ctx.fillStyle = '#374151';
  ctx.font = '16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(chartData.datasets[0]?.label || 'Chart', canvas.width / 2, 30);

  // Draw legend
  let legendY = 60;
  chartData.datasets.forEach((dataset, index) => {
    ctx.fillStyle = dataset.borderColor;
    ctx.fillRect(canvas.width - 150, legendY, 20, 10);
    ctx.fillStyle = '#374151';
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(dataset.label, canvas.width - 120, legendY + 8);
    legendY += 20;
  });

  // Export based on type
  const filename = exportOptions.filename || `chart-${Date.now()}`;
  
  if (exportOptions.type === 'png') {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.png`;
        link.click();
        URL.revokeObjectURL(url);
      }
    }, 'image/png', exportOptions.quality || 0.9);
  } else if (exportOptions.type === 'svg') {
    // SVG export would require a different implementation
    console.log('SVG export requires SVG rendering library');
  } else if (exportOptions.type === 'pdf') {
    // PDF export would require a PDF library
    console.log('PDF export requires PDF generation library');
  }
}

/**
 * Generate all plots for a performance report
 */
export function generateAllPlots(
  report: PerformanceReport,
  config: Partial<PlotConfig> = {}
): {
    parameterSweeps: ChartData[];
    timeSeries: ReturnType<typeof generateTimeSeriesPlots>;
    radarChart: ChartData;
    comparisonBar: ChartData;
    economicImpact: ChartData;
    environmentalImpact: ChartData;
    improvementChart: ChartData;
  } {
  const finalConfig = { ...DEFAULT_PLOT_CONFIG, ...config };

  return {
    parameterSweeps: generateParameterSweepPlots(report.plots.parameterSweep, finalConfig),
    timeSeries: generateTimeSeriesPlots(report.plots.timeSeries, finalConfig),
    radarChart: generateRadarChartData(report.plots.radarChart, finalConfig),
    comparisonBar: generateComparisonBarChart(report, finalConfig),
    economicImpact: generateEconomicImpactChart(report, finalConfig),
    environmentalImpact: generateEnvironmentalImpactChart(report, finalConfig),
    improvementChart: generateImprovementChart(report, finalConfig),
  };
}

/**
 * Plot data validation and utilities
 */

export function validatePlotData(chartData: ChartData): boolean {
  if (!chartData.labels || !chartData.datasets) {
    return false;
  }

  const labelCount = chartData.labels.length;
  return chartData.datasets.every(dataset => 
    dataset.data && 
    dataset.data.length === labelCount &&
    dataset.data.every(value => typeof value === 'number' && !isNaN(value))
  );
}

export function getPlotStatistics(chartData: ChartData): {
  min: number;
  max: number;
  mean: number;
  stdDev: number;
}[] {
  return chartData.datasets.map(dataset => {
    const data = dataset.data.filter(v => typeof v === 'number' && !isNaN(v));
    if (data.length === 0) {
      return { min: 0, max: 0, mean: 0, stdDev: 0 };
    }

    const min = Math.min(...data);
    const max = Math.max(...data);
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length;
    const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;
    const stdDev = Math.sqrt(variance);

    return { min, max, mean, stdDev };
  });
}

/**
 * Color scheme utilities
 */

export const COLOR_SCHEMES = {
  default: {
    baseline: '#3b82f6',
    optimized: '#10b981',
    improvement: '#f59e0b',
    grid: '#e5e7eb',
    text: '#374151',
  },
  dark: {
    baseline: '#60a5fa',
    optimized: '#34d399',
    improvement: '#fbbf24',
    grid: '#374151',
    text: '#f3f4f6',
  },
  colorblind: {
    baseline: '#1f77b4',
    optimized: '#ff7f0e',
    improvement: '#2ca02c',
    grid: '#d3d3d3',
    text: '#333333',
  },
  highContrast: {
    baseline: '#0000ff',
    optimized: '#00ff00',
    improvement: '#ff0000',
    grid: '#808080',
    text: '#000000',
  },
};

export function getColorScheme(scheme: keyof typeof COLOR_SCHEMES = 'default'): PlotConfig['colors'] {
  return COLOR_SCHEMES[scheme];
}
