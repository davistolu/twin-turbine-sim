'use client';

/**
 * Optimization control panel
 * Runs genetic algorithm to find optimal parameters
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useOptimizationFallback } from '@/hooks/useOptimization';
import { usePlantStore } from '@/lib/store/plantStore';

export function OptimizationPanel() {
  const optimization = useOptimizationFallback();
  const optimizationState = usePlantStore((state) => state.optimizationState);

  return (
    <Card className="border-border/50 bg-card/40">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Plant Optimization</CardTitle>
        <CardDescription className="text-xs">Genetic Algorithm Tuning</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">Status</span>
            <span className={optimization.isRunning ? 'text-amber-400' : 'text-green-400'}>
              {optimization.isRunning ? 'Running...' : 'Ready'}
            </span>
          </div>

          {optimization.isRunning && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="text-primary">{optimization.progress.toFixed(0)}%</span>
                </div>
                <div className="w-full bg-card rounded-full h-2 overflow-hidden border border-border/50">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-cyan-400 h-full transition-all duration-300"
                    style={{ width: `${optimization.progress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Generation</span>
                  <span className="text-primary">{optimization.currentGeneration}</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Best Fitness</span>
                  <span className="text-primary">{optimization.bestFitness.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Results */}
        {!optimization.isRunning && optimizationState.bestParameters && (
          <div className="bg-card/50 border border-green-400/30 rounded-lg p-3 space-y-2 text-xs">
            <h4 className="font-semibold text-green-400">Optimization Complete!</h4>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Best Fitness</span>
                <span className="text-green-400">{optimization.bestFitness.toFixed(2)}</span>
              </div>
              <p className="text-muted-foreground">Parameters have been loaded and simulation updated.</p>
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="space-y-2">
          <Button
            onClick={() => optimization.startOptimization('efficiency')}
            disabled={optimization.isRunning}
            className="w-full text-xs h-8"
          >
            {optimization.isRunning ? 'Optimizing...' : 'Maximize Efficiency'}
          </Button>

          <Button
            onClick={() => optimization.startOptimization('heatRate')}
            disabled={optimization.isRunning}
            variant="outline"
            className="w-full text-xs h-8"
          >
            {optimization.isRunning ? 'Optimizing...' : 'Minimize Heat Rate'}
          </Button>

          {optimization.isRunning && (
            <Button
              onClick={optimization.stopOptimization}
              variant="destructive"
              className="w-full text-xs h-8"
            >
              Stop
            </Button>
          )}

          <Button
            onClick={optimization.resetOptimization}
            variant="outline"
            className="w-full text-xs h-8"
          >
            Reset
          </Button>
        </div>

        {/* Info */}
        <div className="text-xs text-muted-foreground space-y-1 bg-card/50 p-2 rounded">
          <p className="font-semibold text-foreground">GA Parameters</p>
          <p>• Population: 40 individuals</p>
          <p>• Generations: 75</p>
          <p>• Mutation Rate: 10%</p>
          <p>• Crossover Rate: 80%</p>
        </div>
      </CardContent>
    </Card>
  );
}
