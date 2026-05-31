'use client';

/**
 * Real-time Data Visualization Component
 * Displays live plant data with charts, trends, and alerts
 * Integrates with the monitoring system for real-time updates
 */

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Zap,
  Thermometer,
  Gauge,
  Wind,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Target
} from 'lucide-react';
import { globalMonitor } from '@/lib/simulation/realTimeMonitor';
import { SimulationResults } from '@/lib/simulation/types';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';

interface RealTimeVisualizationProps {
  className?: string;
}

interface ChartData {
  timestamp: string;
  efficiency: number;
  heatRate: number;
  powerOutput: number;
  fuelConsumption: number;
  co2Emissions: number;
}

interface AlertData {
  id: string;
  type: 'warning' | 'critical' | 'info';
  message: string;
  component: string;
  timestamp: number;
}

export function RealTimeVisualization({ className }: RealTimeVisualizationProps) {
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [currentData, setCurrentData] = useState<SimulationResults | null>(null);
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const simulation = useCentralizedSimulation();

  // Initialize monitoring
  useEffect(() => {
    const unsubscribe = globalMonitor.subscribe((data) => {
      const timestamp = new Date(data.timestamp).toLocaleTimeString();
      
      // Update chart data
      setChartData(prev => {
        const newData: ChartData = {
          timestamp,
          efficiency: data.results.efficiency,
          heatRate: data.results.heatRate,
          powerOutput: data.results.powerOutput / 1000, // Convert to MW
          fuelConsumption: data.results.fuelConsumption,
          co2Emissions: data.results.environmental.co2Emissions,
        };
        
        const updated = [...prev, newData].slice(-50); // Keep last 50 data points
        return updated;
      });
      
      // Update current data
      setCurrentData(data.results);
      
      // Update alerts
      setAlerts(prev => {
        const newAlerts = data.alerts.map(alert => ({
          id: alert.id,
          type: alert.type as AlertData['type'],
          message: alert.message,
          component: alert.component,
          timestamp: alert.timestamp,
        }));
        
        return [...newAlerts, ...prev].slice(0, 20); // Keep last 20 alerts
      });
    });

    return unsubscribe;
  }, []);

  // Auto-connect/disconnect monitoring
  useEffect(() => {
    const timer = setTimeout(() => {
      if (simulation.isPlantRunning && !isConnected) {
        globalMonitor.startMonitoring(simulation.parameters);
        setIsConnected(true);
      } else if (!simulation.isPlantRunning && isConnected) {
        globalMonitor.stopMonitoring();
        setIsConnected(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isConnected, simulation.isPlantRunning, simulation.parameters]);

  // Colors for charts
  const colors = {
    efficiency: '#22c55e',
    heatRate: '#ef4444',
    powerOutput: '#3b82f6',
    fuelConsumption: '#f59e0b',
    co2Emissions: '#8b5cf6',
    success: '#22c55e',
    warning: '#f59e0b',
    critical: '#ef4444',
    info: '#3b82f6',
  };

  // Get status indicator
  const getStatusIndicator = (value: number, target: number, inverse: boolean = false) => {
    const ratio = inverse ? target / value : value / target;
    if (ratio >= 1.1) return { color: colors.success, icon: CheckCircle, status: 'Excellent' };
    if (ratio >= 1.0) return { color: colors.success, icon: CheckCircle, status: 'Good' };
    if (ratio >= 0.9) return { color: colors.warning, icon: AlertCircle, status: 'Fair' };
    return { color: colors.critical, icon: AlertTriangle, status: 'Poor' };
  };

  if (!simulation.isPlantRunning) {
    return (
      <div className={`space-y-4 ${className}`}>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground flex items-center justify-center gap-2">
              <Activity className="w-5 h-5" />
              Plant is offline - Start the plant to begin real-time monitoring
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentData) {
    return (
      <div className={`space-y-4 ${className}`}>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground flex items-center justify-center gap-2">
              <Activity className="w-5 h-5 animate-pulse" />
              Initializing monitoring system...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const efficiencyStatus = getStatusIndicator(currentData.efficiency, 40);
  const heatRateStatus = getStatusIndicator(currentData.heatRate, 8000, true);
  const powerStatus = getStatusIndicator(currentData.powerOutput, 400000);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Connection Status */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
              <span className="text-sm font-medium">
                {isConnected ? 'Connected to Digital Twin' : 'Disconnected'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              Last updated: {new Date().toLocaleTimeString()}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Efficiency */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                <span className="text-sm font-medium">Efficiency</span>
              </div>
              <efficiencyStatus.icon className="w-4 h-4" style={{ color: efficiencyStatus.color }} />
            </div>
            <div className="text-2xl font-bold mb-2">{currentData.efficiency.toFixed(1)}%</div>
            <Progress value={currentData.efficiency} className="w-full" />
            <div className="text-xs text-muted-foreground mt-1">{efficiencyStatus.status}</div>
          </CardContent>
        </Card>

        {/* Heat Rate */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-5 h-5 text-red-500" />
                <span className="text-sm font-medium">Heat Rate</span>
              </div>
              <heatRateStatus.icon className="w-4 h-4" style={{ color: heatRateStatus.color }} />
            </div>
            <div className="text-2xl font-bold mb-2">{currentData.heatRate.toFixed(0)}</div>
            <Progress value={Math.max(0, 100 - (currentData.heatRate - 7000) / 20)} className="w-full" />
            <div className="text-xs text-muted-foreground mt-1">{heatRateStatus.status} BTU/kWh</div>
          </CardContent>
        </Card>

        {/* Power Output */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-500" />
                <span className="text-sm font-medium">Power Output</span>
              </div>
              <powerStatus.icon className="w-4 h-4" style={{ color: powerStatus.color }} />
            </div>
            <div className="text-2xl font-bold mb-2">{(currentData.powerOutput / 1000).toFixed(1)} MW</div>
            <Progress value={(currentData.powerOutput / 500000) * 100} className="w-full" />
            <div className="text-xs text-muted-foreground mt-1">{powerStatus.status}</div>
          </CardContent>
        </Card>

        {/* Environmental */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Wind className="w-5 h-5 text-purple-500" />
                <span className="text-sm font-medium">CO2 Emissions</span>
              </div>
              <AlertCircle className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold mb-2">{currentData.environmental.co2Emissions.toFixed(0)} kg/h</div>
            <Progress value={Math.max(0, 100 - (currentData.environmental.co2Emissions - 300) / 10)} className="w-full" />
            <div className="text-xs text-muted-foreground mt-1">Intensity: {(currentData.environmental.co2Emissions / currentData.powerOutput * 1000).toFixed(1)} kg/MWh</div>
          </CardContent>
        </Card>
      </div>

      {/* Component Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Component Health</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'Boiler', health: currentData.componentStates.boiler.efficiency || 0, temp: currentData.temperatures.boiler },
              { name: 'Turbine', health: currentData.componentStates.turbine.efficiency || 0, temp: currentData.temperatures.condenser },
              { name: 'Pump', health: currentData.componentStates.pump.efficiency || 0, temp: 25 },
              { name: 'Condenser', health: 80, temp: currentData.temperatures.condenser },
            ].map((component) => (
              <div key={component.name} className="p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{component.name}</span>
                  <div className={`w-2 h-2 rounded-full ${
                    component.health > 80 ? 'bg-green-500' : 
                    component.health > 60 ? 'bg-yellow-500' : 'bg-red-500'
                  }`} />
                </div>
                <div className="text-lg font-bold">{component.health.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">Temp: {component.temp.toFixed(0)}°C</div>
                <Progress value={component.health} className="w-full mt-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Alerts Panel */}
      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Recent Alerts ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${
                    alert.type === 'critical' ? 'bg-red-50 border-red-200' :
                    alert.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                    'bg-blue-50 border-blue-200'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full mt-1 ${
                    alert.type === 'critical' ? 'bg-red-500' :
                    alert.type === 'warning' ? 'bg-yellow-500' :
                    'bg-blue-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{alert.component}</span>
                      <Badge variant={alert.type === 'critical' ? 'destructive' : 'secondary'}>
                        {alert.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{alert.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(alert.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Energy Balance */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Energy Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Heat Input:</span>
                <span className="font-medium">{(currentData.fuelConsumption * 43000 / 1000).toFixed(0)} MW</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Gross Power:</span>
                <span className="font-medium">{(currentData.powerOutput / 1000 * 1.05).toFixed(1)} MW</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Net Power:</span>
                <span className="font-medium">{(currentData.powerOutput / 1000).toFixed(1)} MW</span>
              </div>
              <div className="flex justify-between text-sm font-medium pt-2 border-t">
                <span>Overall Efficiency:</span>
                <span className="text-green-600">{currentData.efficiency.toFixed(1)}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Losses Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Energy Losses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Boiler:</span>
                <span className="font-medium">{currentData.losses.boilerLoss.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Turbine:</span>
                <span className="font-medium">{currentData.losses.turbineExhaustLoss.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Condenser:</span>
                <span className="font-medium">{currentData.losses.condenser.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between text-sm font-medium pt-2 border-t">
                <span>Total Losses:</span>
                <span className="text-red-600">{currentData.losses.total.toFixed(1)}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operational Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Operational Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Availability:</span>
                <span className="font-medium">{currentData.operationalStatus.availability.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Reliability:</span>
                <span className="font-medium">{currentData.operationalStatus.reliability.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Mode:</span>
                <Badge variant="outline">{currentData.operationalStatus.plantMode}</Badge>
              </div>
              <div className="flex justify-between text-sm font-medium pt-2 border-t">
                <span>Health Score:</span>
                <span className="text-green-600">Good</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
