'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  AlertTriangle,
  Zap,
  Thermometer,
  Gauge,
  Wind,
  Settings,
  Activity,
  Target,
  BarChart3,
  Brain,
  CheckCircle,
  PowerOff,
  Download,
} from 'lucide-react';
import { usePSOOptimization, useOptimizationResults } from '@/hooks/usePSOOptimization';
import { usePlantStore } from '@/lib/store/plantStore';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';
import { defaultOptimizer } from '@/lib/simulation/controlParameterOptimizer';
import { defaultEvaluator } from '@/lib/simulation/performanceEvaluation';
import { PerformanceIndicators } from '@/lib/simulation/performanceEvaluation';
import { SliderControl } from '@/lib/Controls/SliderControl';
import { ExportPanel } from './ExportPanel';
import { ComprehensiveExportPanel } from './ComprehensiveExportPanel';
import { PerformanceDashboard } from './PerformanceDashboard';

interface DigitalTwinPanelProps {
  className?: string;
}

type ObjectiveKey =
  | 'maximizeEfficiency'
  | 'minimizeHeatRate'
  | 'minimizeFuelConsumption'
  | 'maximizePowerOutput'
  | 'minimizeCO2Emissions'
  | 'maximizeProfit'
  | 'efficiencyEmissionsBalance'
  | 'profitEnvironmentalBalance'
  | 'advanced';

const OPTIMIZATION_OBJECTIVES: {
  key: ObjectiveKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  swarmSize: number;
  maxIterations: number;
}[] = [
  { key: 'maximizeEfficiency',         label: 'Maximize Efficiency',            icon: TrendingUp, swarmSize: 30, maxIterations: 100 },
  { key: 'minimizeHeatRate',           label: 'Minimize Heat Rate',             icon: Gauge,      swarmSize: 30, maxIterations: 100 },
  { key: 'minimizeFuelConsumption',    label: 'Minimize Fuel Consumption',      icon: Wind,       swarmSize: 30, maxIterations: 100 },
  { key: 'maximizePowerOutput',        label: 'Maximize Power Output',          icon: Zap,        swarmSize: 30, maxIterations: 100 },
  { key: 'minimizeCO2Emissions',       label: 'Minimize CO2 Emissions',         icon: Target,     swarmSize: 30, maxIterations: 100 },
  { key: 'maximizeProfit',             label: 'Maximize Profit',                icon: BarChart3,  swarmSize: 30, maxIterations: 100 },
  { key: 'efficiencyEmissionsBalance', label: 'Balance Efficiency & Emissions', icon: Activity,   swarmSize: 30, maxIterations: 100 },
  { key: 'profitEnvironmentalBalance', label: 'Balance Profit & Environment',   icon: Settings,   swarmSize: 30, maxIterations: 100 },
  { key: 'advanced',                   label: 'Advanced Optimization',          icon: Brain,      swarmSize: 50, maxIterations: 150 },
];

export function DigitalTwinPanel({ className }: DigitalTwinPanelProps) {
  const [activeTab, setActiveTab] = useState('monitoring');
  const [performanceData, setPerformanceData] = useState<PerformanceIndicators | null>(null);
  const [selectedObjective, setSelectedObjective] = useState<ObjectiveKey | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  const simulation = useCentralizedSimulation();
  const { baselineResults, optimizationState, captureBaseline, runSimulation } = usePlantStore();
  const {
    isOptimizing,
    startOptimization,
    progress,
    metrics,
    objectiveFunctions,
  } = usePSOOptimization();
  const { improvement } = useOptimizationResults();

  const isRunning = Boolean(simulation.isPlantRunning);
  const hasResults = Boolean(simulation.results);

  // Reset selected objective when optimization finishes
  useEffect(() => {
    if (!isOptimizing) setSelectedObjective(null);
  }, [isOptimizing]);

  // Recompute performance whenever results change (no baseline required)
  useEffect(() => {
    if (simulation.results) {
      // Use baseline if available, otherwise use default values for comparison
      const baselineForComparison = baselineResults || {
        // Performance metrics
        efficiency: 38.5, // Default baseline efficiency
        heatRate: 9200,  // Default baseline heat rate
        powerOutput: 1350, // Default baseline power
        fuelConsumption: 0.42, // Default baseline fuel consumption
        specificFuelConsumption: 0.31,
        
        // System state
        temperatures: {
          boiler: 550,
          steam: 490,
          condenser: 40,
          coolingWater: 20,
          exhaustGas: 170
        },
        pressures: {
          boiler: 100,
          steam: 100,
          turbineExit: 0.1,
          condenserVacuum: 0.05
        },
        
        // Losses & details
        losses: {
          boilerLoss: 8,
          turbineExhaustLoss: 4,
          pipelineLoss: 2,
          condenser: 1,
          total: 15
        },
        
        // Component details
        componentStates: {
          boiler: { temperature: 540, pressure: 100, massFlow: 220, power: 300000, efficiency: 85 },
          turbine: { temperature: 540, pressure: 100, massFlow: 220, power: 300000, efficiency: 85 },
          pump: { temperature: 25, pressure: 100, massFlow: 220, power: 1000, efficiency: 85 },
          condenser: { temperature: 40, pressure: 0.05, massFlow: 220, efficiency: 85 }
        },

        // NEW: Comprehensive digital twin features
        environmental: {
          co2Emissions: 0,
          noxEmissions: 0,
          soxEmissions: 0,
          particulateMatter: 0,
          carbonIntensity: 0
        },
        economics: {
          fuelCost: 1000,
          operatingCost: 1200,
          maintenanceCost: 200,
          revenue: 15000,
          profit: 13000,
          levelizedCostOfElectricity: 50
        },
        operationalStatus: {
          plantMode: 'steady-state' as const,
          availability: 95,
          reliability: 98,
          maintenance: {
            hoursSinceLastMaintenance: 100,
            predictedMaintenanceHours: 2000,
            componentHealthRatings: {
              boiler: 85,
              turbine: 85,
              pump: 85,
              condenser: 85
            }
          }
        },
        gridIntegration: {
          frequency: 50,
          voltage: 230,
          powerFactor: 0.95,
          gridStabilityMargin: 10,
          responseTime: 5,
          rampRate: 10
        },
        thermodynamics: {
          steamQuality: 99,
          enthalpy: {
            inlet: 3500,
            outlet: 2200
          },
          entropy: {
            inlet: 7.2,
            outlet: 7.2
          },
          massBalance: {
            waterInput: 220,
            steamOutput: 220,
            condensateReturn: 200,
            makeupWater: 20
          }
        },
        safety: {
          pressureReliefValveStatus: 'normal' as const,
          temperatureExcursions: 0,
          pressureExcursions: 0,
          emergencyShutdowns: 0,
          complianceStatus: {
            emissions: true,
            safety: true,
            efficiency: true
          }
        },
        predictions: {
          nextHourEfficiency: 35,
          nextHourPowerOutput: 300,
          recommendedActions: [],
          failureProbability: {
            boiler: 0.01,
            turbine: 0.01,
            pump: 0.01
          },
          optimalOperatingPoint: simulation.parameters
        },
        historical: {
          baselineEfficiency: 35,
          bestEfficiencyThisMonth: 36,
          averageEfficiency: 34.5,
          performanceTrend: 'stable' as const,
          totalOperatingHours: 10000,
          totalEnergyProduced: 3000000
        },
        
        // Timing
        timestamp: Date.now(),
        
        // Runtime information
        plantRuntime: 3600, // 1 hour in seconds (default baseline)
        plantRuntimeFormatted: '1h 0m 0s'
      };
      
      setPerformanceData(
        defaultEvaluator.evaluatePerformance(
          simulation.results,
          baselineForComparison,
          simulation.parameters
        )
      );
    }
  }, [simulation.results, baselineResults, simulation.parameters]);

  
  const handleObjectiveClick = (obj: (typeof OPTIMIZATION_OBJECTIVES)[number]) => {
    // If this exact objective is already running, do nothing
    if (selectedObjective === obj.key && isOptimizing) return;

    setSelectedObjective(obj.key);

    // Call the matching objective function if it exists (advanced has none)
    if (obj.key !== 'advanced') {
      objectiveFunctions[obj.key]?.();
    }

    startOptimization({ swarmSize: obj.swarmSize, maxIterations: obj.maxIterations });
  };

  // Smart optimization based on performance weaknesses
  const handleSmartOptimization = () => {
    if (!performanceData || isOptimizing) return;

    // Analyze performance weaknesses to determine best optimization objective
    const weaknesses = performanceData.overallScore.keyWeaknesses || [];
    const strengths = performanceData.overallScore.keyStrengths || [];
    
    let selectedObjective: ObjectiveKey = 'maximizeEfficiency'; // default
    
    // Priority-based objective selection based on weaknesses
    if (weaknesses.some(w => w.toLowerCase().includes('heat rate') || w.toLowerCase().includes('efficiency'))) {
      selectedObjective = 'maximizeEfficiency';
    } else if (weaknesses.some(w => w.toLowerCase().includes('fuel') || w.toLowerCase().includes('consumption'))) {
      selectedObjective = 'minimizeFuelConsumption';
    } else if (weaknesses.some(w => w.toLowerCase().includes('power') || w.toLowerCase().includes('output'))) {
      selectedObjective = 'maximizePowerOutput';
    } else if (weaknesses.some(w => w.toLowerCase().includes('emission') || w.toLowerCase().includes('co2'))) {
      selectedObjective = 'minimizeCO2Emissions';
    } else if (weaknesses.some(w => w.toLowerCase().includes('cost') || w.toLowerCase().includes('profit'))) {
      selectedObjective = 'maximizeProfit';
    } else if (weaknesses.length > 2) {
      // If multiple weaknesses, use balance approach
      selectedObjective = 'efficiencyEmissionsBalance';
    }

    // Find the objective configuration
    const objectiveConfig = OPTIMIZATION_OBJECTIVES.find(obj => obj.key === selectedObjective);
    if (objectiveConfig) {
      setSelectedObjective(selectedObjective);
      
      // Call the matching objective function if it exists
      objectiveFunctions[selectedObjective]?.();

      startOptimization({ 
        swarmSize: objectiveConfig.swarmSize, 
        maxIterations: objectiveConfig.maxIterations 
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'bg-green-500';
      case 'good':      return 'bg-blue-500';
      case 'fair':      return 'bg-yellow-500';
      case 'poor':      return 'bg-red-500';
      default:          return 'bg-gray-500';
    }
  };

  const optimizationStatusLabel = isOptimizing
    ? 'Optimizing...'
    : optimizationState.bestParameters
    ? 'Optimized'
    : 'Ready';

  const optimizationStatusColor = isOptimizing
    ? 'text-yellow-500'
    : optimizationState.bestParameters
    ? 'text-green-500'
    : 'text-gray-500';

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Digital Twin Control Center
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isRunning ? 'default' : 'secondary'} className="flex items-center gap-1 text-xs">
                <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                {isRunning ? 'ONLINE' : 'OFFLINE'}
              </Badge>
              <Badge variant="outline" className={`flex items-center gap-1 text-xs ${optimizationStatusColor}`}>
                <Brain className="w-3 h-3" />
                {optimizationStatusLabel}
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 mb-6">
            <Button
              onClick={handleSmartOptimization}
              variant="outline"
              className="flex items-center justify-center gap-2 h-auto py-3 px-4 text-sm sm:text-base"
              disabled={Boolean(isOptimizing) || !hasResults}
            >
              <Brain className="w-4 h-4" />
              <span className="text-center">
                {isOptimizing ? 'Optimizing...' : 'Optimize Based on Performance'}
              </span>
            </Button>

                      </div>

          {/* Optimization Progress */}
          {isOptimizing && progress && (
            <div className="space-y-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Optimization Progress</span>
                <span className="text-sm text-muted-foreground">Generation {progress.iteration}</span>
              </div>
              <Progress value={(progress.iteration / 100) * 100} className="w-full" />
              <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <span className="text-muted-foreground block">Best Fitness:</span>
                  <div className="font-medium text-xs sm:text-sm">{progress.bestFitness.toFixed(4)}</div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Efficiency:</span>
                  <div className="font-medium text-xs sm:text-sm">{progress.currentEfficiency.toFixed(1)}%</div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Heat Rate:</span>
                  <div className="font-medium text-xs sm:text-sm">{progress.currentHeatRate.toFixed(0)}</div>
                </div>
                <div>
                  <span className="text-muted-foreground block">Power:</span>
                  <div className="font-medium text-xs sm:text-sm">{(progress.currentPowerOutput / 1000).toFixed(1)} MW</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 h-auto bg-muted/40 p-1 rounded-xl">
            
            <TabsTrigger
              value="monitoring"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Monitoring</span>
            </TabsTrigger>

            <TabsTrigger
              value="performance"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Performance</span>
            </TabsTrigger>

            <TabsTrigger
              value="optimization"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <Brain className="w-4 h-4 shrink-0" />
              <span>Optimization</span>
            </TabsTrigger>

            <TabsTrigger
              value="parameters"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Parameters</span>
            </TabsTrigger>

            <TabsTrigger
              value="export"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Export</span>
            </TabsTrigger>

            <TabsTrigger
              value="analysis"
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm rounded-lg transition-all"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Performance Analysis</span>
            </TabsTrigger>

          </TabsList>

        {/* Monitoring Tab */}
        <TabsContent value="monitoring" className="space-y-4">
          {!isRunning ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground flex items-center justify-center gap-2">
                  <PowerOff className="w-5 h-5" />
                  Plant is offline — start the plant to view real-time metrics
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Real-time Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { icon: Zap,          color: 'text-yellow-500', value: ((simulation.results?.powerOutput || 0) / 1000).toFixed(1), label: 'MW' },
                    { icon: TrendingUp,   color: 'text-green-500',  value: simulation.results?.efficiency.toFixed(1) || '0',           label: '% Efficiency' },
                    { icon: Gauge,        color: 'text-blue-500',   value: simulation.results?.heatRate.toFixed(0) || '0',             label: 'BTU/kWh' },
                    { icon: Thermometer,  color: 'text-red-500',    value: simulation.results?.temperatures.boiler.toFixed(0) || '0',  label: '°C Boiler' },
                    { icon: Wind,         color: 'text-orange-500', value: simulation.results?.fuelConsumption.toFixed(1) || '0',      label: 'kg/s Fuel' },
                    { icon: AlertTriangle,color: 'text-purple-500', value: simulation.results?.environmental.co2Emissions.toFixed(0) || '0', label: 'kg/h CO2' },
                  ].map(({ icon: Icon, color, value, label }) => (
                    <div key={label} className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                      <Icon className={`w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-1 sm:mb-2 ${color}`} />
                      <div className="text-lg sm:text-2xl font-bold">{value}</div>
                      <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

                  </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-4">
          {performanceData ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Overall Performance Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full ${getStatusColor(
                        performanceData.overallScore.current >= 90 ? 'excellent'
                        : performanceData.overallScore.current >= 80 ? 'good'
                        : performanceData.overallScore.current >= 70 ? 'fair' : 'poor'
                      )} bg-opacity-20 flex items-center justify-center`}>
                        <span className="text-lg sm:text-2xl font-bold">{performanceData.overallScore.current}</span>
                      </div>
                      <div>
                        <div className="text-base sm:text-lg font-bold">Grade: {performanceData.overallScore.grade}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">Trend: {performanceData.overallScore.trend}</div>
                      </div>
                    </div>
                    <Progress value={performanceData.overallScore.current} className="w-full sm:w-32" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-green-600 mb-2">Strengths</h4>
                      <ul className="text-sm space-y-1">
                        {performanceData.overallScore.keyStrengths.map((s, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full" />{s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium text-red-600 mb-2">Areas for Improvement</h4>
                      <ul className="text-sm space-y-1">
                        {performanceData.overallScore.keyWeaknesses.map((w, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-red-500 rounded-full" />{w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { title: 'Heat Rate', icon: Gauge, data: performanceData.heatRate, unit: 'BTU/kWh', improvementUnit: '%' },
                  { title: 'Thermal Efficiency', icon: TrendingUp, data: performanceData.thermalEfficiency, unit: '%', improvementUnit: ' pp' },
                ].map(({ title, icon: Icon, data, unit, improvementUnit }) => (
                  <Card key={title}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Icon className="w-4 h-4" />{title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Current:</span>
                          <span className="font-medium">{data.current.toFixed(1)} {unit}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Improvement:</span>
                          <span className={`font-medium ${data.improvement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {data.improvement > 0 ? '+' : ''}{data.improvement.toFixed(1)}{improvementUnit}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Status:</span>
                          <Badge className={getStatusColor(data.status)}>{data.status}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  {isRunning ? 'Calculating performance metrics...' : 'Start the plant to view performance data'}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Optimization Tab */}
        <TabsContent value="optimization" className="space-y-4">
          {metrics && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Optimization Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { value: `+${metrics.efficiencyImprovement.toFixed(1)}%`, label: 'Efficiency',  color: 'text-green-600' },
                    { value: `-${metrics.heatRateReduction.toFixed(1)}%`,     label: 'Heat Rate',   color: 'text-blue-600' },
                    { value: String(metrics.totalIterations),                  label: 'Iterations',  color: 'text-purple-600' },
                    { value: `${(metrics.optimizationTime / 1000).toFixed(1)}s`, label: 'Time',     color: 'text-orange-600' },
                  ].map(({ value, label, color }) => (
                    <div key={label} className="text-center p-2 sm:p-3 bg-muted rounded-lg">
                      <div className={`text-lg sm:text-2xl font-bold ${color}`}>{value}</div>
                      <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Optimization Objectives
                {selectedObjective && isOptimizing && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    Running: {OPTIMIZATION_OBJECTIVES.find((o) => o.key === selectedObjective)?.label}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OPTIMIZATION_OBJECTIVES.map((obj) => {
                  const isSelected = selectedObjective === obj.key;
                  const Icon = obj.icon;
                  return (
                    <Button
                      key={obj.key}
                      onClick={() => handleObjectiveClick(obj)}
                      // Only disable the button that is actively running
                      disabled={isSelected}
                      variant={isSelected ? 'default' : 'outline'}
                      className="flex items-center gap-2 h-auto py-3 px-3 text-sm"
                    >
                      <Icon className="w-4 h-4" />
                      {obj.label}
                      {isSelected && (
                        isOptimizing ? (
                          <Activity className="w-4 h-4 ml-auto animate-pulse" />
                        ) : (
                          <CheckCircle className="w-4 h-4 ml-auto text-green-400" />
                        )
                      )}
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Parameters Tab */}
        <TabsContent value="parameters" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Plant Parameters</CardTitle>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => simulation.resetParameters()}
                    disabled={isRunning}
                  >
                    Reset to Defaults
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Fuel System */}
                <div className="space-y-4">
                  <h4 className="text-xs sm:text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Zap className="w-3 h-3 sm:w-4 sm:h-4" />
                    Fuel System
                  </h4>
                  <SliderControl
                    label="Fuel Flow Rate"
                    paramName="fuelFlowRate"
                    value={simulation.parameters.fuelFlowRate}
                    onChange={(value) => simulation.updateParameter('fuelFlowRate', value)}
                    unit="kg/s"
                    decimals={1}
                  />
                  <SliderControl
                    label="Excess Air Factor"
                    paramName="excessAirFactor"
                    value={simulation.parameters.excessAirFactor}
                    onChange={(value) => simulation.updateParameter('excessAirFactor', value)}
                    unit="λ"
                    decimals={2}
                  />
                </div>

                {/* Steam System */}
                <div className="space-y-4">
                  <h4 className="text-xs sm:text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Thermometer className="w-3 h-3 sm:w-4 sm:h-4" />
                    Steam System
                  </h4>
                  <SliderControl
                    label="Feedwater Flow"
                    paramName="feedwaterFlow"
                    value={simulation.parameters.feedwaterFlow}
                    onChange={(value) => simulation.updateParameter('feedwaterFlow', value)}
                    unit="kg/s"
                    decimals={0}
                  />
                  <SliderControl
                    label="Steam Pressure"
                    paramName="steamPressure"
                    value={simulation.parameters.steamPressure}
                    onChange={(value) => simulation.updateParameter('steamPressure', value)}
                    unit="bar"
                    decimals={0}
                  />
                  <SliderControl
                    label="Steam Temperature"
                    paramName="steamTemperature"
                    value={simulation.parameters.steamTemperature}
                    onChange={(value) => simulation.updateParameter('steamTemperature', value)}
                    unit="°C"
                    decimals={0}
                  />
                </div>

                {/* Turbine & Pump */}
                <div className="space-y-4">
                  <h4 className="text-xs sm:text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
                    Turbine & Pump
                  </h4>
                  <SliderControl
                    label="Turbine Speed"
                    paramName="turbineSpeed"
                    value={simulation.parameters.turbineSpeed}
                    onChange={(value) => simulation.updateParameter('turbineSpeed', value)}
                    unit="%"
                    decimals={0}
                  />
                  <SliderControl
                    label="Pump Speed"
                    paramName="pumpSpeed"
                    value={simulation.parameters.pumpSpeed}
                    onChange={(value) => simulation.updateParameter('pumpSpeed', value)}
                    unit="%"
                    decimals={0}
                  />
                </div>

                {/* Control Valves */}
                <div className="space-y-4">
                  <h4 className="text-xs sm:text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Target className="w-3 h-3 sm:w-4 sm:h-4" />
                    Control Valves
                  </h4>
                  <SliderControl
                    label="Main Steam Valve"
                    paramName="mainSteamValveOpening"
                    value={simulation.parameters.mainSteamValveOpening}
                    onChange={(value) => simulation.updateParameter('mainSteamValveOpening', value)}
                    unit="%"
                    decimals={0}
                  />
                  <SliderControl
                    label="Bypass Valve"
                    paramName="bypassValveOpening"
                    value={simulation.parameters.bypassValveOpening}
                    onChange={(value) => simulation.updateParameter('bypassValveOpening', value)}
                    unit="%"
                    decimals={0}
                  />
                </div>

                {/* Cooling System */}
                <div className="space-y-4">
                  <h4 className="text-xs sm:text-sm font-semibold text-muted-foreground flex items-center gap-2">
                    <Wind className="w-3 h-3 sm:w-4 sm:h-4" />
                    Cooling System
                  </h4>
                  <SliderControl
                    label="Cooling Water Flow"
                    paramName="coolingWaterFlow"
                    value={simulation.parameters.coolingWaterFlow}
                    onChange={(value) => simulation.updateParameter('coolingWaterFlow', value)}
                    unit="kg/s"
                    decimals={0}
                  />
                  <SliderControl
                    label="Cooling Water Temp"
                    paramName="coolingWaterTemp"
                    value={simulation.parameters.coolingWaterTemp}
                    onChange={(value) => simulation.updateParameter('coolingWaterTemp', value)}
                    unit="°C"
                    decimals={0}
                  />
                </div>
              </div>
              
              {/* Parameter Update Status */}
              {isRunning && (
                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-blue-800 dark:text-blue-200">
                    <Activity className="w-4 h-4" />
                    <span>Parameters are actively updating the simulation in real-time</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Critical Parameters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {defaultOptimizer
                  .getOptimizationSummary(simulation.parameters)
                  .criticalParameters.map((param, index) => (
                    <div key={param.name} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium">{param.description}</div>
                          <div className="text-sm text-muted-foreground">{param.category}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{param.current.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">
                          Impact: {Math.abs(param.sensitivity).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-4">
          <ExportPanel />
          <ComprehensiveExportPanel />
        </TabsContent>

        {/* Performance Analysis Tab */}
        <TabsContent value="analysis" className="space-y-4">
          <PerformanceDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
}