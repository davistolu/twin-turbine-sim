'use client';

/**
 * Parameter group - organizes related controls together
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SliderControl } from './SliderControl';
import { PlantParameters } from '@/lib/simulation/types';

export interface Parameter {
  name: keyof PlantParameters;
  label: string;
  unit?: string;
  decimals?: number;
}

export interface ParameterGroupProps {
  title: string;
  description?: string;
  parameters: Parameter[];
  values: PlantParameters;
  onParameterChange: (key: keyof PlantParameters, value: number) => void;
  icon?: React.ReactNode;
}

/**
 * Grouped parameter controls
 */
export function ParameterGroup({
  title,
  description,
  parameters,
  values,
  onParameterChange,
  icon,
}: ParameterGroupProps) {
  return (
    <Card className="border-border/50 bg-card/40 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          {icon && <div className="text-primary">{icon}</div>}
          <div>
            <CardTitle className="text-sm">{title}</CardTitle>
            {description && (
              <CardDescription className="text-xs">{description}</CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {parameters.map((param) => (
          <SliderControl
            key={param.name}
            label={param.label}
            paramName={param.name}
            value={values[param.name] as number ?? 0}
            onChange={(value) => onParameterChange(param.name, value)}
            unit={param.unit}
            decimals={param.decimals}
            showValue={true}
          />
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * Compact version for space-constrained layouts
 */
export function CompactParameterGroup({
  title,
  parameters,
  values,
  onParameterChange,
}: Omit<ParameterGroupProps, 'description' | 'icon'>) {
  return (
    <div className="space-y-3 rounded-lg border border-border/30 bg-card/20 p-3">
      <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">{title}</h3>
      <div className="space-y-2">
        {parameters.map((param) => (
          <div key={param.name} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{param.label}</span>
              <span className="text-primary font-semibold">
                {(values[param.name] as number)?.toFixed(param.decimals || 0) ?? (values[param.name] ? '1' : '0')}
                {param.unit && ` ${param.unit}`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
