/**
 * Real-time Plant Monitoring System
 * Implements continuous tracking, anomaly detection, and predictive analytics
 * Based on digital twin research methodology for real-time behavior mirroring
 */

import { SimulationResults, PlantParameters, OperationalStatus, PredictiveAnalytics } from './types';
import { simulatePlant } from './simulationEngine';

export interface MonitoringConfig {
  updateInterval: number; // ms
  historySize: number;
  anomalyThreshold: number; // standard deviations
  predictionHorizon: number; // minutes
  alertThresholds: {
    efficiencyMin: number;
    heatRateMax: number;
    temperatureMax: number;
    pressureMax: number;
    vibrationMax: number;
  };
}

export interface MonitoringData {
  timestamp: number;
  results: SimulationResults;
  parameters: PlantParameters;
  anomalies: AnomalyDetection[];
  alerts: Alert[];
  trends: TrendAnalysis;
}

export interface AnomalyDetection {
  type: 'efficiency' | 'temperature' | 'pressure' | 'vibration' | 'flow';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  value: number;
  expectedValue: number;
  deviation: number;
  timestamp: number;
}

export interface Alert {
  id: string;
  type: 'warning' | 'critical' | 'info';
  message: string;
  component: string;
  timestamp: number;
  acknowledged: boolean;
}

export interface TrendAnalysis {
  efficiency: Trend;
  heatRate: Trend;
  powerOutput: Trend;
  fuelConsumption: Trend;
  temperatures: {
    boiler: Trend;
    turbine: Trend;
    condenser: Trend;
  };
}

export interface Trend {
  direction: 'increasing' | 'decreasing' | 'stable';
  rate: number; // units per hour
  confidence: number; // 0-1
  prediction: number; // predicted value in 1 hour
}

export interface PerformanceMetrics {
  current: SimulationResults;
  baseline: SimulationResults;
  improvement: {
    efficiency: number; // percentage points
    heatRate: number; // percentage reduction
    powerOutput: number; // percentage increase
    fuelEfficiency: number; // percentage improvement
  };
  kpis: {
    thermalEfficiency: number;
    specificFuelConsumption: number;
    availability: number;
    reliability: number;
    capacityFactor: number;
  };
}

export class RealTimeMonitor {
  private config: MonitoringConfig;
  private history: MonitoringData[] = [];
  private baseline: SimulationResults | null = null;
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private callbacks: ((data: MonitoringData) => void)[] = [];

  constructor(config: Partial<MonitoringConfig> = {}) {
    this.config = {
      updateInterval: 1000, // 1 second
      historySize: 1000,
      anomalyThreshold: 2.0, // 2 standard deviations
      predictionHorizon: 60, // 1 hour
      alertThresholds: {
        efficiencyMin: 35,
        heatRateMax: 12000,
        temperatureMax: 600,
        pressureMax: 300,
        vibrationMax: 10,
      },
      ...config,
    };
  }

  /**
   * Start real-time monitoring
   */
  startMonitoring(initialParameters: PlantParameters): void {
    if (this.isRunning) return;

    this.isRunning = true;
    
    // Establish baseline
    this.baseline = simulatePlant(initialParameters);
    
    // Start monitoring loop
    this.intervalId = setInterval(() => {
      this.performMonitoringCycle();
    }, this.config.updateInterval);
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Subscribe to monitoring updates
   */
  subscribe(callback: (data: MonitoringData) => void): () => void {
    this.callbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.callbacks.indexOf(callback);
      if (index > -1) {
        this.callbacks.splice(index, 1);
      }
    };
  }

  /**
   * Main monitoring cycle
   */
  private async performMonitoringCycle(): Promise<void> {
    try {
      // Get current parameters (would come from plant sensors)
      const currentParameters = this.getCurrentParameters();
      
      // Run simulation
      const currentResults = simulatePlant(currentParameters);
      
      // Detect anomalies
      const anomalies = this.detectAnomalies(currentResults);
      
      // Generate alerts
      const alerts = this.generateAlerts(currentResults, anomalies);
      
      // Analyze trends
      const trends = this.analyzeTrends();
      
      // Create monitoring data
      const monitoringData: MonitoringData = {
        timestamp: Date.now(),
        results: currentResults,
        parameters: currentParameters,
        anomalies,
        alerts,
        trends,
      };
      
      // Update history
      this.history.push(monitoringData);
      if (this.history.length > this.config.historySize) {
        this.history.shift();
      }
      
      // Notify subscribers
      this.callbacks.forEach(callback => callback(monitoringData));
      
    } catch (error) {
      console.error('Monitoring cycle error:', error);
    }
  }

  /**
   * Get current plant parameters (simulated sensor data)
   */
  private getCurrentParameters(): PlantParameters {
    // In real implementation, this would read from actual plant sensors
    // For simulation, we add realistic variations to baseline parameters
    
    if (!this.baseline) {
      throw new Error('Baseline not established');
    }
    
    const time = Date.now() / 1000;
    const noise = () => (Math.random() - 0.5) * 0.02; // ±1% noise
    const drift = () => Math.sin(time * 0.001) * 0.01; // Slow drift
    
    return {
      fuelFlowRate: this.baseline.fuelConsumption * (1 + noise() + drift()),
      excessAirFactor: 1.15 * (1 + noise()),
      feedwaterFlow: 100 * (1 + noise()),
      steamPressure: 100 * (1 + noise()),
      steamTemperature: 540 * (1 + noise()),
      turbineSpeed: 90 * (1 + noise()),
      pumpSpeed: 80 * (1 + noise()),
      mainSteamValveOpening: 85 * (1 + noise()),
      bypassValveOpening: 5 * (1 + noise()),
      coolingWaterFlow: 200 * (1 + noise()),
      coolingWaterTemp: 25 + Math.sin(time * 0.0001) * 2, // Daily temperature variation
    };
  }

  /**
   * Detect anomalies in current results
   */
  private detectAnomalies(results: SimulationResults): AnomalyDetection[] {
    const anomalies: AnomalyDetection[] = [];
    
    if (!this.baseline) return anomalies;
    
    // Efficiency anomaly
    const efficiencyDeviation = this.calculateDeviation(
      results.efficiency, 
      this.baseline.efficiency
    );
    if (Math.abs(efficiencyDeviation) > this.config.anomalyThreshold) {
      anomalies.push({
        type: 'efficiency',
        severity: this.getSeverity(Math.abs(efficiencyDeviation)),
        description: `Efficiency deviation: ${efficiencyDeviation.toFixed(2)}%`,
        value: results.efficiency,
        expectedValue: this.baseline.efficiency,
        deviation: efficiencyDeviation,
        timestamp: Date.now(),
      });
    }
    
    // Temperature anomalies
    const boilerTempDeviation = this.calculateDeviation(
      results.temperatures.boiler,
      this.baseline.temperatures.boiler
    );
    if (Math.abs(boilerTempDeviation) > this.config.anomalyThreshold) {
      anomalies.push({
        type: 'temperature',
        severity: this.getSeverity(Math.abs(boilerTempDeviation)),
        description: `Boiler temperature deviation: ${boilerTempDeviation.toFixed(1)}°C`,
        value: results.temperatures.boiler,
        expectedValue: this.baseline.temperatures.boiler,
        deviation: boilerTempDeviation,
        timestamp: Date.now(),
      });
    }
    
    // Pressure anomalies
    const pressureDeviation = this.calculateDeviation(
      results.pressures.boiler,
      this.baseline.pressures.boiler
    );
    if (Math.abs(pressureDeviation) > this.config.anomalyThreshold) {
      anomalies.push({
        type: 'pressure',
        severity: this.getSeverity(Math.abs(pressureDeviation)),
        description: `Boiler pressure deviation: ${pressureDeviation.toFixed(1)} bar`,
        value: results.pressures.boiler,
        expectedValue: this.baseline.pressures.boiler,
        deviation: pressureDeviation,
        timestamp: Date.now(),
      });
    }
    
    return anomalies;
  }

  /**
   * Generate alerts based on thresholds and anomalies
   */
  private generateAlerts(results: SimulationResults, anomalies: AnomalyDetection[]): Alert[] {
    const alerts: Alert[] = [];
    
    // Threshold-based alerts
    if (results.efficiency < this.config.alertThresholds.efficiencyMin) {
      alerts.push({
        id: `efficiency-${Date.now()}`,
        type: 'warning',
        message: `Low efficiency: ${results.efficiency.toFixed(1)}%`,
        component: 'Overall Plant',
        timestamp: Date.now(),
        acknowledged: false,
      });
    }
    
    if (results.heatRate > this.config.alertThresholds.heatRateMax) {
      alerts.push({
        id: `heatrate-${Date.now()}`,
        type: 'critical',
        message: `High heat rate: ${results.heatRate.toFixed(0)} BTU/kWh`,
        component: 'Overall Plant',
        timestamp: Date.now(),
        acknowledged: false,
      });
    }
    
    if (results.temperatures.boiler > this.config.alertThresholds.temperatureMax) {
      alerts.push({
        id: `temp-boiler-${Date.now()}`,
        type: 'critical',
        message: `High boiler temperature: ${results.temperatures.boiler.toFixed(0)}°C`,
        component: 'Boiler',
        timestamp: Date.now(),
        acknowledged: false,
      });
    }
    
    // Anomaly-based alerts
    anomalies.forEach(anomaly => {
      if (anomaly.severity === 'high' || anomaly.severity === 'critical') {
        alerts.push({
          id: `anomaly-${anomaly.type}-${Date.now()}`,
          type: anomaly.severity === 'critical' ? 'critical' : 'warning',
          message: anomaly.description,
          component: anomaly.type,
          timestamp: Date.now(),
          acknowledged: false,
        });
      }
    });
    
    return alerts;
  }

  /**
   * Analyze trends from historical data
   */
  private analyzeTrends(): TrendAnalysis {
    if (this.history.length < 10) {
      // Return neutral trends if insufficient data
      return {
        efficiency: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
        heatRate: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
        powerOutput: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
        fuelConsumption: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
        temperatures: {
          boiler: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
          turbine: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
          condenser: { direction: 'stable', rate: 0, confidence: 0, prediction: 0 },
        },
      };
    }
    
    const recent = this.history.slice(-20); // Last 20 data points
    
    return {
      efficiency: this.calculateTrend(recent.map(d => d.results.efficiency)),
      heatRate: this.calculateTrend(recent.map(d => d.results.heatRate)),
      powerOutput: this.calculateTrend(recent.map(d => d.results.powerOutput)),
      fuelConsumption: this.calculateTrend(recent.map(d => d.results.fuelConsumption)),
      temperatures: {
        boiler: this.calculateTrend(recent.map(d => d.results.temperatures.boiler)),
        turbine: this.calculateTrend(recent.map(d => d.results.temperatures.condenser)),
        condenser: this.calculateTrend(recent.map(d => d.results.temperatures.condenser)),
      },
    };
  }

  /**
   * Calculate trend from data series
   */
  private calculateTrend(values: number[]): Trend {
    const n = values.length;
    if (n < 2) return { direction: 'stable', rate: 0, confidence: 0, prediction: 0 };
    
    // Linear regression
    const x = Array.from({ length: n }, (_, i) => i);
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((total, xi, i) => total + xi * values[i], 0);
    const sumXX = x.reduce((total, xi) => total + xi * xi, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calculate R-squared for confidence
    const yMean = sumY / n;
    const ssTotal = values.reduce((total, y) => total + Math.pow(y - yMean, 2), 0);
    const ssResidual = values.reduce((total, y, i) => {
      const predicted = slope * i + intercept;
      return total + Math.pow(y - predicted, 2);
    }, 0);
    const rSquared = 1 - (ssResidual / ssTotal);
    
    // Determine direction
    const direction = slope > 0.1 ? 'increasing' : slope < -0.1 ? 'decreasing' : 'stable';
    
    // Rate per hour (assuming data points are 1 second apart)
    const rate = slope * 3600;
    
    // Prediction for next hour
    const prediction = values[values.length - 1] + rate;
    
    return {
      direction,
      rate,
      confidence: Math.max(0, Math.min(1, rSquared)),
      prediction,
    };
  }

  /**
   * Calculate statistical deviation
   */
  private calculateDeviation(value: number, baseline: number): number {
    if (this.history.length < 10) return 0;
    
    const recent = this.history.slice(-50).map(d => {
      switch (typeof value) {
        case 'number': return d.results.efficiency;
        default: return 0;
      }
    });
    
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((total, val) => total + Math.pow(val - mean, 2), 0) / recent.length;
    const stdDev = Math.sqrt(variance);
    
    return stdDev > 0 ? (value - baseline) / stdDev : 0;
  }

  /**
   * Get severity level from deviation
   */
  private getSeverity(deviation: number): AnomalyDetection['severity'] {
    if (deviation < 1) return 'low';
    if (deviation < 2) return 'medium';
    if (deviation < 3) return 'high';
    return 'critical';
  }

  /**
   * Get current monitoring data
   */
  getCurrentData(): MonitoringData | null {
    return this.history.length > 0 ? this.history[this.history.length - 1] : null;
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics | null {
    const current = this.getCurrentData();
    if (!current || !this.baseline) return null;
    
    const improvement = {
      efficiency: current.results.efficiency - this.baseline.efficiency,
      heatRate: ((this.baseline.heatRate - current.results.heatRate) / this.baseline.heatRate) * 100,
      powerOutput: ((current.results.powerOutput - this.baseline.powerOutput) / this.baseline.powerOutput) * 100,
      fuelEfficiency: ((this.baseline.fuelConsumption - current.results.fuelConsumption) / this.baseline.fuelConsumption) * 100,
    };
    
    const kpis = {
      thermalEfficiency: current.results.efficiency,
      specificFuelConsumption: current.results.specificFuelConsumption,
      availability: current.results.operationalStatus.availability,
      reliability: current.results.operationalStatus.reliability,
      capacityFactor: (current.results.powerOutput / 500000) * 100, // Assuming 500 MW design capacity
    };
    
    return {
      current: current.results,
      baseline: this.baseline,
      improvement,
      kpis,
    };
  }

  /**
   * Get monitoring history
   */
  getHistory(limit?: number): MonitoringData[] {
    return limit ? this.history.slice(-limit) : [...this.history];
  }

  /**
   * Clear monitoring history
   */
  clearHistory(): void {
    this.history = [];
  }
}

/**
 * Singleton instance for global monitoring
 */
export const globalMonitor = new RealTimeMonitor();
