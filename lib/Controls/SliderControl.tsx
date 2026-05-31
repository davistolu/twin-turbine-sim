'use client';

/**
 * Reusable slider control component
 * Used throughout the control panel for parameter adjustment
 */

import React, { useCallback, useMemo } from 'react';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PARAMETER_LIMITS } from '@/lib/constants';
import { PlantParameters } from '@/lib/simulation/types';

export interface SliderControlProps {
  label: string;
  paramName: keyof PlantParameters;
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  decimals?: number;
  showValue?: boolean;
}

/**
 * Slider with integrated numeric input
 */
export function SliderControl({
  label,
  paramName,
  value,
  onChange,
  unit = '',
  decimals = 0,
  showValue = true,
}: SliderControlProps) {
  const limits = (PARAMETER_LIMITS as any)[paramName];

  if (!limits) {
    console.warn(`No limits defined for parameter: ${String(paramName)}`);
    return null;
  }

  const { min, max, step } = limits;

  const handleSliderChange = useCallback(
    (values: number[]) => {
      onChange(values[0]);
    },
    [onChange]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const numValue = parseFloat(e.target.value) || 0;
      const clamped = Math.max(min, Math.min(max, numValue));
      onChange(clamped);
    },
    [onChange, min, max]
  );

  const displayValue = useMemo(() => {
    return value.toFixed(decimals);
  }, [value, decimals]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium text-foreground">{label}</Label>
        {showValue && (
          <span className="text-xs text-muted-foreground">
            {displayValue}
            {unit && ` ${unit}`}
          </span>
        )}
      </div>

      <Slider
        value={[value]}
        onValueChange={handleSliderChange}
        min={min}
        max={max}
        step={step}
        className="w-full"
      />

      {showValue && (
        <Input
          type="number"
          value={displayValue}
          onChange={handleInputChange}
          min={min}
          max={max}
          step={step}
          className="h-8 text-xs"
        />
      )}
    </div>
  );
}

/**
 * Compact slider without numeric input
 */
export function CompactSlider({
  label,
  paramName,
  value,
  onChange,
  unit = '',
}: Omit<SliderControlProps, 'showValue' | 'decimals'>) {
  const limits = (PARAMETER_LIMITS as any)[paramName];

  if (!limits) return null;

  const { min, max, step } = limits;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-primary font-semibold">
          {value.toFixed(0)}
          {unit && ` ${unit}`}
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        min={min}
        max={max}
        step={step}
        className="w-full"
      />
    </div>
  );
}
