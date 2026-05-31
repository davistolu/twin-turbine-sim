'use client';

/**
 * Predictive Analytics Panel
 * Displays forecasts, recommendations, and optimal operating points
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  TrendingUp, 
  Lightbulb, 
  Target, 
  AlertTriangle,
  Activity
} from 'lucide-react';

export function PredictivePanel() {
  const results = useSimulationResults();
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        nextHourEfficiency: 0,
        nextHourPowerOutput: 0,
        recommendedActions: [],
        failureProbability: {
          boiler: 0,
          turbine: 0,
          pump: 0,
        },
        optimalOperatingPoint: null,
      };
    }

    return {
      nextHourEfficiency: results.predictions.nextHourEfficiency,
      nextHourPowerOutput: results.predictions.nextHourPowerOutput,
      recommendedActions: results.predictions.recommendedActions,
      failureProbability: results.predictions.failureProbability,
      optimalOperatingPoint: results.predictions.optimalOperatingPoint,
    };
  }, [results]);

  const getEfficiencyTrend = (current: number, predicted: number) => {
    const change = predicted - current;
    if (Math.abs(change) < 0.5) return { status: 'Stable', color: 'bg-gray-500', icon: Activity };
    if (change > 0) return { status: 'Improving', color: 'bg-green-500', icon: TrendingUp };
    return { status: 'Declining', color: 'bg-red-500', icon: AlertTriangle };
  };

  const getPowerTrend = (current: number, predicted: number) => {
    const change = ((predicted - current) / current) * 100;
    if (Math.abs(change) < 2) return { status: 'Stable', color: 'bg-gray-500' };
    if (change > 0) return { status: 'Increasing', color: 'bg-green-500' };
    return { status: 'Decreasing', color: 'bg-red-500' };
  };

  const currentEfficiency = results?.efficiency || 0;
  const currentPower = results?.powerOutput || 0;
  const efficiencyTrend = getEfficiencyTrend(currentEfficiency, metrics.nextHourEfficiency);
  const powerTrend = getPowerTrend(currentPower, metrics.nextHourPowerOutput);
  const EfficiencyIcon = efficiencyTrend.icon;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5 text-purple-500" />
        <h3 className="text-lg font-semibold">Predictive Analytics</h3>
      </div>

      {/* Next Hour Forecast */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Next Hour Forecast
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-2xl font-bold">
                {isClient ? metrics.nextHourEfficiency.toFixed(1) : '0.0'}%
              </div>
              <div className="text-sm text-muted-foreground">Efficiency</div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge className={`${efficiencyTrend.color} text-white`}>
                {efficiencyTrend.status}
              </Badge>
              <EfficiencyIcon className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <div>
              <div className="text-2xl font-bold">
                {isClient ? metrics.nextHourPowerOutput.toFixed(1) : '0.0'} MW
              </div>
              <div className="text-sm text-muted-foreground">Power Output</div>
            </div>
            <Badge className={`${powerTrend.color} text-white`}>
              {powerTrend.status}
            </Badge>
          </div>

          {/* Current vs Predicted Comparison */}
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Current vs Predicted</div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Efficiency</span>
                <span>{currentEfficiency.toFixed(1)}% {'->'} {metrics.nextHourEfficiency.toFixed(1)}%</span>
              </div>
              <Progress value={metrics.nextHourEfficiency} className="h-1" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Power</span>
                <span>{(currentPower / 1000).toFixed(1)} {'->'} {metrics.nextHourPowerOutput.toFixed(1)} MW</span>
              </div>
              <Progress value={(metrics.nextHourPowerOutput / 1000) * 10} className="h-1" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Intelligent Recommendations */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {metrics.recommendedActions.length > 0 ? (
              metrics.recommendedActions.map((action, index) => (
                <div 
                  key={index} 
                  className="text-sm text-muted-foreground bg-blue-500/10 p-3 rounded border-l-4 border-blue-500"
                >
                  {action}
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground bg-green-500/10 p-3 rounded">
                Operating parameters are optimal - no recommendations needed
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Optimal Operating Point */}
      {metrics.optimalOperatingPoint && (
        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Target className="h-4 w-4" />
              Optimal Operating Point
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Fuel Flow</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.fuelFlowRate.toFixed(1)} kg/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Excess Air Factor</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.excessAirFactor.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Steam Pressure</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.steamPressure.toFixed(0)} bar</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Steam Temp</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.steamTemperature.toFixed(0)}°C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Turbine Speed</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.turbineSpeed.toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pump Speed</span>
                <span className="font-semibold">{metrics.optimalOperatingPoint.pumpSpeed.toFixed(0)}%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Risk Assessment */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-muted-foreground mb-2">Component Failure Risk</div>
          {Object.entries(metrics.failureProbability).map(([component, probability]) => (
            <div key={component} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground capitalize">{component}</span>
                <span className="font-semibold">{(probability * 100).toFixed(1)}%</span>
              </div>
              <Progress 
                value={probability * 100} 
                className={`h-2 ${
                  probability < 0.05 ? 'bg-green-500' : 
                  probability < 0.1 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
              />
            </div>
          ))}
          
          {/* Overall Risk Level */}
          <div className="pt-2 border-t border-border/30">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Overall Risk Level</span>
              <Badge className={
                Object.values(metrics.failureProbability).every(p => p < 0.05) ? 'bg-green-500' :
                Object.values(metrics.failureProbability).every(p => p < 0.1) ? 'bg-yellow-500' : 'bg-red-500'
              }>
                {
                  Object.values(metrics.failureProbability).every(p => p < 0.05) ? 'Low' :
                  Object.values(metrics.failureProbability).every(p => p < 0.1) ? 'Medium' : 'High'
                }
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
