'use client';

/**
 * Hook for managing and formatting chart data
 * Handles history, comparison data, and sensitivity analysis
 */

import { useMemo } from 'react';
import { usePlantStore } from '@/lib/store/plantStore';
import { SimulationHistoryPoint } from '@/lib/simulation/types';
import { sweepParameter } from '@/lib/simulation/simulationEngine';
import { PlantParameters } from '@/lib/simulation/types';

export interface ChartPoint {
  timestamp: number;
  efficiency: number;
  heatRate: number;
  powerOutput: number;
  fuelConsumption: number;
}

export interface ComparisonData {
  parameter: string;
  baseline: number;
  current: number;
  improvement: number;
  percentChange: number;
}

export interface SensitivityData {
  paramName: string;
  data: Array<{
    value: number;
    efficiency: number;
    powerOutput: number;
  }>;
}

/**
 * Hook to get formatted chart data from history
 */
export function useHistoryChartData() {
  const history = usePlantStore((state) => state.simulationHistory);

  return useMemo(() => {
    return history.map((point, idx) => ({
      index: idx,
      timestamp: new Date(point.timestamp).toLocaleTimeString(),
      efficiency: parseFloat(point.efficiency.toFixed(2)),
      heatRate: parseFloat(point.heatRate.toFixed(0)),
      powerOutput: parseFloat(point.powerOutput.toFixed(0)),
      fuelConsumption: parseFloat(point.fuelConsumption.toFixed(2)),
    }));
  }, [history]);
}

/**
 * Hook for comparison chart (baseline vs current)
 */
export function useComparisonChartData(): ComparisonData[] {
  const results = usePlantStore((state) => state.simulationResults);
  const baselineResults = usePlantStore((state) => state.baselineResults);

  return useMemo(() => {
    if (!results || !baselineResults) return [];

    return [
      {
        parameter: 'Efficiency',
        baseline: baselineResults.efficiency,
        current: results.efficiency,
        improvement: results.efficiency - baselineResults.efficiency,
        percentChange:
          ((results.efficiency - baselineResults.efficiency) / baselineResults.efficiency) * 100,
      },
      {
        parameter: 'Heat Rate',
        baseline: baselineResults.heatRate,
        current: results.heatRate,
        improvement: baselineResults.heatRate - results.heatRate, // Inverse: lower is better
        percentChange:
          ((baselineResults.heatRate - results.heatRate) / baselineResults.heatRate) * 100,
      },
      {
        parameter: 'Power Output',
        baseline: baselineResults.powerOutput,
        current: results.powerOutput,
        improvement: results.powerOutput - baselineResults.powerOutput,
        percentChange:
          ((results.powerOutput - baselineResults.powerOutput) / baselineResults.powerOutput) * 100,
      },
      {
        parameter: 'Fuel Consumption',
        baseline: baselineResults.fuelConsumption,
        current: results.fuelConsumption,
        improvement: baselineResults.fuelConsumption - results.fuelConsumption,
        percentChange:
          ((baselineResults.fuelConsumption - results.fuelConsumption) /
            baselineResults.fuelConsumption) *
          100,
      },
    ];
  }, [results, baselineResults]);
}

/**
 * Hook to analyze parameter sensitivity
 * (This is computationally intensive - should be debounced in actual usage)
 */
export function useSensitivityAnalysis(
  targetParameter: keyof PlantParameters,
  baseParams?: PlantParameters
) {
  const parameters = usePlantStore((state) => state.parameters);
  const paramsToUse = baseParams || parameters;

  return useMemo(() => {
    // Only run on specific parameters to avoid overhead
    const sensitivitiveParams: (keyof PlantParameters)[] = [
      'fuelFlowRate',
      'excessAirFactor',
      'steamPressure',
      'steamTemperature',
    ];

    if (!sensitivitiveParams.includes(targetParameter)) {
      return [];
    }

    // Get the limits for this parameter
    const { PARAMETER_LIMITS } = require('@/lib/constants');
    const limits = PARAMETER_LIMITS[targetParameter];
    if (!limits) return [];

    // Run sweep
    const sweepResults = sweepParameter(paramsToUse, targetParameter, limits.min, limits.max, 8);

    return [
      {
        paramName: String(targetParameter),
        data: sweepResults.map((item) => ({
          value: parseFloat(item.value.toFixed(2)),
          efficiency: parseFloat(item.result.efficiency.toFixed(2)),
          powerOutput: parseFloat(item.result.powerOutput.toFixed(0)),
        })),
      },
    ];
  }, [targetParameter, paramsToUse]);
}

/**
 * Hook to get efficiency trend
 */
export function useEfficiencyTrend() {
  const history = usePlantStore((state) => state.simulationHistory);

  return useMemo(() => {
    if (history.length < 2) return { current: 0, previous: 0, trend: 0 };

    const current = history[history.length - 1]?.efficiency || 0;
    const previous = history[history.length - 2]?.efficiency || current;
    const trend = current - previous;

    return {
      current,
      previous,
      trend,
      isImproving: trend > 0.1,
      isDegrading: trend < -0.1,
    };
  }, [history]);
}

/**
 * Hook to get heat rate trend
 */
export function useHeatRateTrend() {
  const history = usePlantStore((state) => state.simulationHistory);

  return useMemo(() => {
    if (history.length < 2) return { current: 0, previous: 0, trend: 0 };

    const current = history[history.length - 1]?.heatRate || 0;
    const previous = history[history.length - 2]?.heatRate || current;
    const trend = previous - current; // Positive = improvement (lower is better)

    return {
      current,
      previous,
      trend,
      isImproving: trend > 50,
      isDegrading: trend < -50,
    };
  }, [history]);
}

/**
 * Hook to export history as CSV
 */
export function useExportHistory() {
  const history = usePlantStore((state) => state.simulationHistory);

  const exportCSV = () => {
    if (history.length === 0) {
      alert('No history to export');
      return;
    }

    const headers = ['Timestamp', 'Efficiency (%)', 'Heat Rate (BTU/kWh)', 'Power Output (kW)', 'Fuel Consumption (kg/s)'];
    const rows = history.map((point) => [
      new Date(point.timestamp).toISOString(),
      point.efficiency.toFixed(2),
      point.heatRate.toFixed(0),
      point.powerOutput.toFixed(0),
      point.fuelConsumption.toFixed(2),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plant-history-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return { exportCSV, historyLength: history.length };
}
