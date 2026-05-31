'use client';

/**
 * Left control panel - parameter adjustments
 */

import React from 'react';
import { useSimulation } from '@/hooks/useSimulation';
import { ParameterGroup, Parameter } from '@/lib/Controls/ParameterGroup';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePlantStore } from '@/lib/store/plantStore';
import { ALL_SCENARIOS, getScenarioNames } from '@/lib/simulation/scenarios';
import { OptimizationPanel } from './OptimizationPanel';

export function ControlPanel() {
  const { parameters, updateParameter, resetParameters } = useSimulation();
  const selectedScenario = usePlantStore((state) => state.selectedScenario);
  const loadScenario = usePlantStore((state) => state.loadScenario);

  // Group parameters by category
  const fuelSystemParams: Parameter[] = [
    { name: 'fuelFlowRate', label: 'Fuel Flow', unit: 'kg/s', decimals: 1 },
    { name: 'excessAirFactor', label: 'Excess Air Factor', unit: '', decimals: 2 },
  ];

  const steamSystemParams: Parameter[] = [
    { name: 'feedwaterFlow', label: 'Feedwater Flow', unit: 'kg/s', decimals: 1 },
    { name: 'steamPressure', label: 'Steam Pressure', unit: 'bar', decimals: 0 },
    { name: 'steamTemperature', label: 'Steam Temp', unit: '°C', decimals: 0 },
  ];

  const machineParams: Parameter[] = [
    { name: 'turbineSpeed', label: 'Turbine Speed', unit: '%', decimals: 0 },
    { name: 'pumpSpeed', label: 'Pump Speed', unit: '%', decimals: 0 },
  ];

  const valveParams: Parameter[] = [
    { name: 'mainSteamValveOpening', label: 'Main Valve', unit: '%', decimals: 0 },
    { name: 'bypassValveOpening', label: 'Bypass Valve', unit: '%', decimals: 0 },
  ];

  const coolingParams: Parameter[] = [
    { name: 'coolingWaterFlow', label: 'Cooling Flow', unit: 'kg/s', decimals: 0 },
    { name: 'coolingWaterTemp', label: 'Cooling Inlet', unit: '°C', decimals: 0 },
  ];

  return (
    <div className="h-screen flex flex-col gap-4 p-4 bg-background border-r border-border/50 overflow-y-auto max-w-sm">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold text-foreground">Plant Control</h2>
        <p className="text-xs text-muted-foreground">Adjust parameters in real-time</p>
      </div>

      {/* Scenario Selector */}
      <Card className="border-border/50 bg-card/40 p-3">
        <h3 className="text-xs font-semibold text-foreground mb-2 uppercase tracking-wider">
          Scenarios
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {getScenarioNames().map((name) => (
            <Button
              key={name}
              onClick={() => loadScenario(name)}
              variant={selectedScenario === name ? 'default' : 'outline'}
              size="sm"
              className="text-xs h-8"
            >
              {name.split(' ')[0]}
            </Button>
          ))}
        </div>
      </Card>

      {/* Control Groups */}
      <div className="space-y-4 flex-1">
        <ParameterGroup
          title="Fuel System"
          description="Combustion parameters"
          parameters={fuelSystemParams}
          values={parameters}
          onParameterChange={updateParameter}
        />

        <ParameterGroup
          title="Steam System"
          description="Boiler outlet conditions"
          parameters={steamSystemParams}
          values={parameters}
          onParameterChange={updateParameter}
        />

        <ParameterGroup
          title="Turbomachinery"
          description="Turbine & pump speeds"
          parameters={machineParams}
          values={parameters}
          onParameterChange={updateParameter}
        />

        <ParameterGroup
          title="Control Valves"
          description="Steam distribution"
          parameters={valveParams}
          values={parameters}
          onParameterChange={updateParameter}
        />

        <ParameterGroup
          title="Cooling System"
          description="Heat rejection"
          parameters={coolingParams}
          values={parameters}
          onParameterChange={updateParameter}
        />

        <OptimizationPanel />
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-4 border-t border-border/30">
        <Button
          onClick={resetParameters}
          variant="outline"
          size="sm"
          className="w-full text-xs"
        >
          Reset to Normal
        </Button>

        <Button
          onClick={() => usePlantStore.getState().captureBaseline()}
          variant="outline"
          size="sm"
          className="w-full text-xs"
        >
          Capture Baseline
        </Button>
      </div>
    </div>
  );
}
