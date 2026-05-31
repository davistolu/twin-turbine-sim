'use client';

/**
 * Right metrics panel - KPI cards and gauges
 */

import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { usePlantStore } from '@/lib/store/plantStore';
import { useSimulationResults } from '@/hooks/useSimulation';
import { SimulationResults } from '@/lib/simulation/types';

interface MetricCardProps {
  title: string;
  value: number;
  unit: string;
  description?: string;
  color?: 'cyan' | 'green' | 'gold' | 'red' | 'purple';
  isGood?: boolean;
  target?: number;
}

function MetricCard({
  title,
  value,
  unit,
  description,
  color = 'cyan',
  isGood,
  target,
}: MetricCardProps) {
  const colorClasses = {
    cyan: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5',
    green: 'text-green-400 border-green-400/30 bg-green-400/5',
    gold: 'text-amber-400 border-amber-400/30 bg-amber-400/5',
    red: 'text-red-400 border-red-400/30 bg-red-400/5',
    purple: 'text-purple-400 border-purple-400/30 bg-purple-400/5',
  };

  const variance = target ? ((value - target) / target) * 100 : null;
  const isAboveTarget = variance && variance > 5;
  const isBelowTarget = variance && variance < -5;

  return (
    <Card className={`border ${colorClasses[color]} bg-card/30 backdrop-blur-sm`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className={`text-2xl font-bold ${colorClasses[color].split(' ')[0]}`}>
          {value.toFixed(value < 100 ? 1 : 0)}
          <span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span>
        </div>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {variance !== null && (
          <div className={`text-xs font-semibold ${isBelowTarget ? 'text-green-400' : isAboveTarget ? 'text-red-400' : 'text-muted-foreground'}`}>
            {variance > 0 ? '+' : ''}{variance.toFixed(1)}% {isBelowTarget ? 'Better' : isAboveTarget ? 'Worse' : ''}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MetricsPanel() {
  const [isClient, setIsClient] = useState(false);
  const results = useSimulationResults();
  const baselineResults = usePlantStore((state) => state.baselineResults);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const metrics = useMemo(() => {
    if (!results) {
      return {
        efficiency: 0,
        heatRate: 0,
        powerOutput: 0,
        fuelConsumption: 0,
        specificFuelConsumption: 0,
        boilerTemp: 0,
        steamPressure: 0,
        turbineExhaust: 0,
        exhaustGasTemp: 0,
        losses: 0,
      };
    }

    return {
      efficiency: results.efficiency,
      heatRate: results.heatRate,
      powerOutput: results.powerOutput,
      fuelConsumption: results.fuelConsumption,
      specificFuelConsumption: results.specificFuelConsumption,
      boilerTemp: results.temperatures.boiler,
      steamPressure: results.pressures.steam,
      turbineExhaust: results.temperatures.condenser,
      exhaustGasTemp: results.temperatures.exhaustGas,
      losses: results.losses.total,
    };
  }, [results]);

  const efficiencyStatus = useMemo(() => {
    if (metrics.efficiency < 30) return 'Poor';
    if (metrics.efficiency < 35) return 'Fair';
    if (metrics.efficiency < 38) return 'Good';
    return 'Excellent';
  }, [metrics.efficiency]);

  const heatRateStatus = useMemo(() => {
    if (metrics.heatRate > 11000) return 'Poor';
    if (metrics.heatRate > 9500) return 'Fair';
    if (metrics.heatRate > 8500) return 'Good';
    return 'Excellent';
  }, [metrics.heatRate]);

  return (
    <div className="h-screen flex flex-col gap-4 p-4 bg-background border-l border-border/50 overflow-y-auto max-w-sm">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-foreground">Performance Metrics</h2>
        <p className="text-xs text-muted-foreground">Real-time KPIs</p>
      </div>

      {/* Main Metrics */}
      <div className="space-y-3">
        <MetricCard
          title="Thermal Efficiency"
          value={metrics.efficiency}
          unit="%"
          description={efficiencyStatus}
          color="cyan"
          target={baselineResults?.efficiency}
          isGood={metrics.efficiency > 38}
        />

        <MetricCard
          title="Heat Rate"
          value={metrics.heatRate}
          unit="BTU/kWh"
          description={heatRateStatus}
          color={metrics.heatRate > 10000 ? 'red' : 'gold'}
          target={baselineResults?.heatRate}
        />

        <MetricCard
          title="Power Output"
          value={metrics.powerOutput}
          unit="kW"
          description="Net electrical"
          color="green"
          target={baselineResults?.powerOutput}
        />

        <MetricCard
          title="Fuel Consumption"
          value={metrics.fuelConsumption}
          unit="kg/s"
          description="Input fuel"
          color="gold"
          target={baselineResults?.fuelConsumption}
        />
      </div>

      {/* System State */}
      <Card className="border-border/50 bg-card/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            System State
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Boiler Temp</span>
            <span className="text-cyan-400 font-semibold">{metrics.boilerTemp.toFixed(0)}°C</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Steam Pressure</span>
            <span className="text-cyan-400 font-semibold">{metrics.steamPressure.toFixed(0)} bar</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Turbine Exhaust</span>
            <span className="text-cyan-400 font-semibold">{metrics.turbineExhaust.toFixed(0)}°C</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Exhaust Gas</span>
            <span className="text-orange-400 font-semibold">{metrics.exhaustGasTemp.toFixed(0)}°C</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Spec. Fuel Cons.</span>
            <span className="text-purple-400 font-semibold">{metrics.specificFuelConsumption.toFixed(3)} kg/kWh</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-border/30">
            <span className="text-muted-foreground">Total Losses</span>
            <span className="text-amber-400 font-semibold">{isClient ? metrics.losses.toFixed(1) : '0.0'}%</span>
          </div>
        </CardContent>
      </Card>

      {/* Comparison with Baseline */}
      {baselineResults && (
        <Card className="border-border/50 bg-card/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              vs Baseline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Efficiency Δ</span>
              <span className={metrics.efficiency > baselineResults.efficiency ? 'text-green-400' : 'text-red-400'}>
                {(metrics.efficiency - baselineResults.efficiency).toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Heat Rate Δ</span>
              <span className={metrics.heatRate < baselineResults.heatRate ? 'text-green-400' : 'text-red-400'}>
                {(baselineResults.heatRate - metrics.heatRate).toFixed(0)} BTU/kWh
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Power Output Δ</span>
              <span className={metrics.powerOutput > baselineResults.powerOutput ? 'text-green-400' : 'text-red-400'}>
                {(metrics.powerOutput - baselineResults.powerOutput).toFixed(0)} kW
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card className="border-border/50 bg-card/40 mt-auto">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs text-muted-foreground">Tips</CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-1">
          <p>• Lower heat rate = better efficiency</p>
          <p>• Optimal AFR ≈ 1.2</p>
          <p>• Turbine best at 85-95% speed</p>
        </CardContent>
      </Card>
    </div>
  );
}
