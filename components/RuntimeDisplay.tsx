'use client';

/**
 * Runtime Display Component
 * 
 * Shows real-time plant runtime with formatted display
 * Can be used across different components for consistency
 */

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Activity, Clock } from 'lucide-react';
import { useCentralizedSimulation } from '@/lib/simulation/centralizedSimulationManager';

interface RuntimeDisplayProps {
  className?: string;
  showIcon?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function RuntimeDisplay({ className, showIcon = true, size = 'medium' }: RuntimeDisplayProps) {
  const simulation = useCentralizedSimulation();
  
  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return 'text-xs';
      case 'large':
        return 'text-lg';
      default:
        return 'text-sm';
    }
  };
  
  const getIconSize = () => {
    switch (size) {
      case 'small':
        return 'h-3 w-3';
      case 'large':
        return 'h-6 w-6';
      default:
        return 'h-4 w-4';
    }
  };

  if (!simulation.isPlantRunning) {
    return (
      <div className={`flex items-center space-x-2 text-muted-foreground ${getSizeClasses()} ${className}`}>
        {showIcon && <Clock className={getIconSize()} />}
        <span>Plant Offline</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 ${getSizeClasses()} ${className}`}>
      {showIcon && (
        <div className="relative">
          <Activity className={`${getIconSize()} text-green-500 animate-pulse`} />
        </div>
      )}
      <span className="font-medium text-green-600">{simulation.plantRuntime}</span>
    </div>
  );
}

/**
 * Runtime Card Component
 * 
 * A more detailed runtime display with additional context
 */
export function RuntimeCard({ className }: { className?: string }) {
  const simulation = useCentralizedSimulation();
  
  return (
    <Card className={`${className}`}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Activity className={`h-5 w-5 ${
                simulation.isPlantRunning ? 'text-green-500 animate-pulse' : 'text-gray-400'
              }`} />
            </div>
            <div>
              <div className="font-medium">Plant Runtime</div>
              <div className={`text-sm ${
                simulation.isPlantRunning ? 'text-green-600' : 'text-muted-foreground'
              }`}>
                {simulation.isPlantRunning ? simulation.plantRuntime : 'Plant Offline'}
              </div>
            </div>
          </div>
          
          {simulation.isPlantRunning && (
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Session Time</div>
              <div className="text-sm font-medium">
                {simulation.currentSessionRuntime}s
              </div>
            </div>
          )}
        </div>
        
        {simulation.isPlantRunning && (
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-muted-foreground">Generation:</span>
                <span className="ml-2 font-medium">{simulation.generation}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Status:</span>
                <span className="ml-2 font-medium text-green-600">Running</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Compact Runtime Display
 * 
 * Minimal runtime display for tight spaces
 */
export function CompactRuntime({ className }: { className?: string }) {
  const simulation = useCentralizedSimulation();
  
  return (
    <div className={`flex items-center space-x-1 text-xs ${className}`}>
      <Activity className={`h-3 w-3 ${
        simulation.isPlantRunning ? 'text-green-500' : 'text-gray-400'
      }`} />
      <span className={simulation.isPlantRunning ? 'text-green-600' : 'text-muted-foreground'}>
        {simulation.isPlantRunning ? simulation.plantRuntime : 'Offline'}
      </span>
    </div>
  );
}
