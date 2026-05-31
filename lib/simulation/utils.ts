/**
 * Utility functions for simulation
 * Unit conversions, constraints, validation
 */

import { PlantParameters } from './types';
import { PARAMETER_LIMITS } from '@/lib/constants';

/**
 * Validate and constrain parameters to acceptable ranges
 */
export function constrainParameters(params: Partial<PlantParameters>): Partial<PlantParameters> {
  const constrained: any = {};

  Object.entries(params).forEach(([key, value]) => {
    const limits = (PARAMETER_LIMITS as any)[key];
    if (limits && typeof value === 'number') {
      constrained[key] = Math.max(limits.min, Math.min(limits.max, value));
    } else {
      constrained[key] = value;
    }
  });

  return constrained;
}

/**
 * Check if parameters are valid
 */
export function areParametersValid(params: PlantParameters): boolean {
  return Object.entries(params).every(([key, value]) => {
    const limits = (PARAMETER_LIMITS as any)[key];
    if (!limits) return true;
    return value >= limits.min && value <= limits.max;
  });
}

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Normalize a value to 0-1 range
 */
export function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp((value - min) / (max - min), 0, 1);
}

/**
 * Unit conversions
 */
export const UnitConverter = {
  // Temperature
  celsiusToKelvin: (c: number) => c + 273.15,
  kelvinToCelsius: (k: number) => k - 273.15,
  celsiusToFahrenheit: (c: number) => (c * 9) / 5 + 32,
  fahrenheitToCelsius: (f: number) => ((f - 32) * 5) / 9,

  // Pressure
  barToPa: (bar: number) => bar * 1e5,
  paToBar: (pa: number) => pa / 1e5,
  barToPsi: (bar: number) => bar * 14.5038,
  psiToBar: (psi: number) => psi / 14.5038,
  barToAtm: (bar: number) => bar / 1.01325,
  atmToBar: (atm: number) => atm * 1.01325,

  // Power
  kwToMw: (kw: number) => kw / 1000,
  mwToKw: (mw: number) => mw * 1000,
  kwToBtuPerHour: (kw: number) => kw * 3412.14,
  btuPerHourToKw: (btu: number) => btu / 3412.14,

  // Energy
  kjToKwh: (kj: number) => kj / 3600,
  kwhToKj: (kwh: number) => kwh * 3600,
  kjToBtu: (kj: number) => kj * 0.947817,
  btuToKj: (btu: number) => btu / 0.947817,

  // Flow
  kgsToKgh: (kgs: number) => kgs * 3600,
  kghToKgs: (kgh: number) => kgh / 3600,
};

/**
 * Debounce function for performance
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      fn(...args);
    }, wait);
  };
}

/**
 * Format number for display
 */
export function formatNumber(
  value: number,
  decimals: number = 2,
  compact: boolean = false
): string {
  if (!isFinite(value)) return '---';

  if (compact) {
    if (Math.abs(value) >= 1e6) {
      return (value / 1e6).toFixed(1) + 'M';
    }
    if (Math.abs(value) >= 1e3) {
      return (value / 1e3).toFixed(1) + 'k';
    }
  }

  return value.toFixed(decimals);
}

/**
 * Get color from temperature for visualization
 * Maps temperature to HSL color (blue=cold, red=hot)
 */
export function getTemperatureColor(
  temp: number,
  minTemp: number = 20,
  maxTemp: number = 650
): string {
  const ratio = Math.max(0, Math.min(1, (temp - minTemp) / (maxTemp - minTemp)));

  // Hue: 240° (blue) to 0° (red)
  const hue = (1 - ratio) * 240;

  // Saturation: 100% (full color)
  const saturation = 100;

  // Lightness: 50% (mid-range)
  const lightness = 50;

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Calculate pressure color (same range as temp)
 */
export function getPressureColor(
  pressure: number,
  minPressure: number = 0,
  maxPressure: number = 300
): string {
  const ratio = Math.max(0, Math.min(1, (pressure - minPressure) / (maxPressure - minPressure)));
  const hue = (1 - ratio) * 240;
  return `hsl(${hue}, 100%, 50%)`;
}

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  avgEfficiency: number;
  avgHeatRate: number;
  avgPower: number;
  bestEfficiency: number;
  worstEfficiency: number;
}

/**
 * Calculate performance metrics from history
 */
export function calculateMetrics(
  history: Array<{ efficiency: number; heatRate: number; powerOutput: number }>
): PerformanceMetrics {
  if (history.length === 0) {
    return {
      avgEfficiency: 0,
      avgHeatRate: 0,
      avgPower: 0,
      bestEfficiency: 0,
      worstEfficiency: 0,
    };
  }

  const efficiencies = history.map((h) => h.efficiency);
  const heatRates = history.map((h) => h.heatRate);
  const powers = history.map((h) => h.powerOutput);

  return {
    avgEfficiency: efficiencies.reduce((a, b) => a + b, 0) / efficiencies.length,
    avgHeatRate: heatRates.reduce((a, b) => a + b, 0) / heatRates.length,
    avgPower: powers.reduce((a, b) => a + b, 0) / powers.length,
    bestEfficiency: Math.max(...efficiencies),
    worstEfficiency: Math.min(...efficiencies),
  };
}

/**
 * Smooth data for charts (running average)
 */
export function smoothData(data: number[], windowSize: number = 3): number[] {
  if (data.length < windowSize) return data;

  const smoothed: number[] = [];
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2));
    const end = Math.min(data.length, i + Math.ceil(windowSize / 2));
    const window = data.slice(start, end);
    const avg = window.reduce((a, b) => a + b, 0) / window.length;
    smoothed.push(avg);
  }
  return smoothed;
}
