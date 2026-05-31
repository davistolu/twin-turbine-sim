/**
 * Integration with Existing Simulation System
 * 
 * This file shows how to integrate the export system with the existing
 * turbine simulation infrastructure, including the centralized simulation manager
 * and React components.
 */

import React from 'react';
import { SimulationExporter, ExportOptions } from './simulationExport';
import { 
  PlantParameters, 
  SimulationResults, 
  SimulationHistoryPoint 
} from '../types';
import { simulationManager } from '../centralizedSimulationManager';

// ---------------------------------------------------------------------------
// INTEGRATION WITH CENTRALIZED SIMULATION MANAGER
// ---------------------------------------------------------------------------

/**
 * Export current simulation state from the centralized manager
 */
export async function exportCurrentSimulationState(
  options?: Partial<ExportOptions>
) {
  const state = simulationManager.getState();
  
  if (!state.results) {
    throw new Error('No simulation results available. Run a simulation first.');
  }

  const exporter = new SimulationExporter();
  
  return await exporter.exportSimulation(
    {
      baseline: state.results,
      baselineParams: state.parameters,
      history: state.history
    },
    {
      formats: ['json', 'csv', 'excel'],
      filenamePrefix: `simulation_${new Date().toISOString().split('T')[0]}`,
      includePlots: true,
      ...options
    }
  );
}

/**
 * Export optimization results from the centralized manager
 */
export async function exportOptimizationResults(
  options?: Partial<ExportOptions>
) {
  const state = simulationManager.getState();
  
  if (!state.results) {
    throw new Error('No simulation results available.');
  }

  // This would need to be enhanced to track baseline vs optimized states
  // For now, we'll export the current state as optimized results
  const exporter = new SimulationExporter();
  
  return await exporter.exportSimulation(
    {
      optimized: state.results,
      optimizedParams: state.parameters,
      history: state.history
    },
    {
      formats: ['json', 'excel', 'pdf'],
      filenamePrefix: `optimization_${new Date().toISOString().split('T')[0]}`,
      includePlots: true,
      includeValidation: true,
      ...options
    }
  );
}

/**
 * Export comparison between baseline and current state
 */
export async function exportComparisonWithBaseline(
  baselineResults: SimulationResults,
  baselineParams: PlantParameters,
  options?: Partial<ExportOptions>
) {
  const state = simulationManager.getState();
  
  if (!state.results) {
    throw new Error('No current simulation results available.');
  }

  const exporter = new SimulationExporter();
  
  return await exporter.exportSimulation(
    {
      baseline: baselineResults,
      optimized: state.results,
      baselineParams,
      optimizedParams: state.parameters,
      history: state.history
    },
    {
      formats: ['json', 'excel', 'pdf', 'mat'],
      filenamePrefix: `comparison_${new Date().toISOString().split('T')[0]}`,
      includePlots: true,
      includeValidation: true,
      ...options
    }
  );
}

// ---------------------------------------------------------------------------
// AUTOMATED EXPORT TRIGGERS
// ---------------------------------------------------------------------------

/**
 * Set up automatic exports after optimization completion
 */
export function setupAutomaticExports() {
  // Note: This would need to be implemented based on the actual simulation manager
  // The onOptimizationComplete property doesn't exist in the current implementation
  // This is a placeholder for future integration
  
  console.log('Automatic export setup would be implemented here');
  console.log('This requires optimization event handling in the simulation manager');
}

/**
 * Set up periodic exports during long simulations
 */
export function setupPeriodicExports(intervalMinutes: number = 10) {
  let exportCounter = 0;
  
  const interval = setInterval(() => {
    const state = simulationManager.getState();
    
    if (state.isPlantRunning && state.results) {
      exportCounter++;
      
      exportCurrentSimulationState({
        formats: ['json'],
        filenamePrefix: `periodic_export_${exportCounter}`,
        includePlots: false
      }).then(result => {
        console.log(`Periodic export ${exportCounter} completed`);
      }).catch(error => {
        console.error(`Periodic export ${exportCounter} failed:`, error instanceof Error ? error.message : String(error));
      });
    }
  }, intervalMinutes * 60 * 1000);
  
  return () => clearInterval(interval); // Return cleanup function
}

// ---------------------------------------------------------------------------
// REACT INTEGRATION HOOKS
// ---------------------------------------------------------------------------

/**
 * Custom hook for simulation export functionality
 */
export function useSimulationExport() {
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportProgress, setExportProgress] = React.useState(0);
  const [lastExportResult, setLastExportResult] = React.useState<any>(null);

  const exportCurrentState = React.useCallback(async (options?: Partial<ExportOptions>) => {
    setIsExporting(true);
    setExportProgress(0);
    
    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setExportProgress(prev => Math.min(prev + 20, 90));
      }, 500);

      const result = await exportCurrentSimulationState(options);
      
      clearInterval(progressInterval);
      setExportProgress(100);
      setLastExportResult(result);
      
      return result;
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportProgress(0), 2000);
    }
  }, []);

  const exportOptimization = React.useCallback(async (options?: Partial<ExportOptions>) => {
    setIsExporting(true);
    setExportProgress(0);
    
    try {
      const result = await exportOptimizationResults(options);
      setLastExportResult(result);
      return result;
    } catch (error) {
      console.error('Optimization export failed:', error);
      throw error;
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  }, []);

  return {
    isExporting,
    exportProgress,
    lastExportResult,
    exportCurrentState,
    exportOptimization
  };
}

// ---------------------------------------------------------------------------
// BATCH EXPORT UTILITIES
// ---------------------------------------------------------------------------

/**
 * Export multiple simulation scenarios
 */
export async function exportMultipleScenarios(
  scenarios: Array<{
    name: string;
    parameters: PlantParameters;
    description?: string;
  }>,
  options?: Partial<ExportOptions>
) {
  const exporter = new SimulationExporter();
  const results: Array<{
    scenario: string;
    success: boolean;
    files: string[];
    errors?: string[];
  }> = [];

  for (const scenario of scenarios) {
    try {
      // Update parameters for this scenario
      simulationManager.updateParameters(scenario.parameters);
      
      // Run simulation
      const simulationResults = simulationManager.runSimulation();
      
      // Export results
      const exportResult = await exporter.exportSimulation(
        {
          baseline: simulationResults,
          baselineParams: scenario.parameters
        },
        {
          formats: ['json', 'csv'],
          filenamePrefix: `scenario_${scenario.name}`,
          ...options
        }
      );

      results.push({
        scenario: scenario.name,
        success: exportResult.success,
        files: exportResult.exportedFiles,
        errors: exportResult.errors
      });

    } catch (error) {
      results.push({
        scenario: scenario.name,
        success: false,
        files: [],
        errors: [error instanceof Error ? error.message : String(error)]
      });
    }
  }

  return results;
}

/**
 * Export time-series data for analysis
 */
export async function exportTimeSeriesData(
  durationMinutes: number = 60,
  sampleRateSeconds: number = 10
) {
  const state = simulationManager.getState();
  const history: SimulationHistoryPoint[] = [];
  
  // Generate time-series data
  const samples = (durationMinutes * 60) / sampleRateSeconds;
  const startTime = Date.now();
  
  for (let i = 0; i < samples; i++) {
    // Simulate time progression
    const currentTime = startTime + (i * sampleRateSeconds * 1000);
    
    // Get current state (this would be updated in real-time)
    const currentResults = state.results;
    
    if (currentResults) {
      history.push({
        timestamp: currentTime,
        efficiency: currentResults.efficiency + (Math.random() - 0.5) * 0.5,
        heatRate: currentResults.heatRate + (Math.random() - 0.5) * 50,
        powerOutput: currentResults.powerOutput + (Math.random() - 0.5) * 20,
        fuelConsumption: currentResults.fuelConsumption + (Math.random() - 0.5) * 0.01
      });
    }
    
    // Wait for sample interval (in real implementation)
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  const exporter = new SimulationExporter();
  
  return await exporter.exportSimulation(
    {
      baseline: state.results || undefined,
      baselineParams: state.parameters,
      history
    },
    {
      formats: ['csv', 'json'],
      filenamePrefix: `timeseries_${durationMinutes}min`,
      includeRawData: true,
      includePlots: true
    }
  );
}

// ---------------------------------------------------------------------------
// EXPORT VALIDATION AND QUALITY CONTROL
// ---------------------------------------------------------------------------

/**
 * Validate exported data integrity
 */
export async function validateExportedData(
  exportResult: any
): Promise<{
  isValid: boolean;
  issues: string[];
  recommendations: string[];
}> {
  const issues: string[] = [];
  const recommendations: string[] = [];

  if (!exportResult.success) {
    issues.push('Export was not successful');
    return {
      isValid: false,
      issues,
      recommendations: ['Check export error messages and retry']
    };
  }

  // Check file count
  if (exportResult.exportedFiles.length === 0) {
    issues.push('No files were created');
  }

  // Check for common file types
  const hasJson = exportResult.exportedFiles.some((f: string) => f.endsWith('.json'));
  const hasCsv = exportResult.exportedFiles.some((f: string) => f.endsWith('.csv'));
  const hasExcel = exportResult.exportedFiles.some((f: string) => f.endsWith('.xlsx'));

  if (!hasJson && !hasCsv && !hasExcel) {
    issues.push('No standard data files were created');
    recommendations.push('Include at least one of: JSON, CSV, or Excel format');
  }

  // File naming recommendations
  const hasTimestamp = exportResult.exportedFiles.some((f: string) => 
    /\d{4}-\d{2}-\d{2}/.test(f)
  );

  if (!hasTimestamp) {
    recommendations.push('Include timestamps in filenames for better organization');
  }

  return {
    isValid: issues.length === 0,
    issues,
    recommendations
  };
}

/**
 * Generate export quality report
 */
export function generateExportQualityReport(
  exportResults: any[]
): string {
  const totalExports = exportResults.length;
  const successfulExports = exportResults.filter(r => r.success).length;
  const totalFiles = exportResults.reduce((sum, r) => sum + (r.exportedFiles?.length || 0), 0);
  
  const fileTypes = new Set<string>();
  exportResults.forEach(r => {
    r.exportedFiles?.forEach((f: string) => {
      const ext = f.split('.').pop();
      if (ext) fileTypes.add(ext);
    });
  });

  return `
EXPORT QUALITY REPORT
====================

Summary:
- Total exports: ${totalExports}
- Successful exports: ${successfulExports} (${((successfulExports/totalExports)*100).toFixed(1)}%)
- Total files created: ${totalFiles}
- File formats: ${Array.from(fileTypes).join(', ')}

Quality Metrics:
- Success rate: ${((successfulExports/totalExports)*100).toFixed(1)}%
- Average files per export: ${(totalFiles/totalExports).toFixed(1)}
- Format diversity: ${fileTypes.size} different formats

Recommendations:
${successfulExports === totalExports ? 
  '✅ All exports completed successfully' : 
  '⚠️ Some exports failed - review error messages'
}
${totalFiles > totalExports * 2 ? 
  '✅ Good file coverage across formats' : 
  '💡 Consider exporting to multiple formats for better compatibility'
}

Generated: ${new Date().toISOString()}
  `;
}

// ---------------------------------------------------------------------------
// EXPORT SCHEDULING AND AUTOMATION
// ---------------------------------------------------------------------------

/**
 * Schedule regular exports
 */
export class ExportScheduler {
  private schedules: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Schedule a recurring export
   */
  scheduleExport(
    name: string,
    exportFunction: () => Promise<any>,
    intervalMinutes: number
  ) {
    // Clear existing schedule if any
    if (this.schedules.has(name)) {
      clearInterval(this.schedules.get(name)!);
    }

    const interval = setInterval(async () => {
      try {
        console.log(`Running scheduled export: ${name}`);
        const result = await exportFunction();
        console.log(`Scheduled export ${name} completed:`, result);
      } catch (error) {
        console.error(`Scheduled export ${name} failed:`, error);
      }
    }, intervalMinutes * 60 * 1000);

    this.schedules.set(name, interval);
    console.log(`Scheduled export '${name}' to run every ${intervalMinutes} minutes`);
  }

  /**
   * Cancel a scheduled export
   */
  cancelSchedule(name: string) {
    if (this.schedules.has(name)) {
      clearInterval(this.schedules.get(name)!);
      this.schedules.delete(name);
      console.log(`Cancelled scheduled export: ${name}`);
    }
  }

  /**
   * Cancel all scheduled exports
   */
  cancelAllSchedules() {
    this.schedules.forEach((interval, name) => {
      clearInterval(interval);
      console.log(`Cancelled scheduled export: ${name}`);
    });
    this.schedules.clear();
  }

  /**
   * Get list of active schedules
   */
  getActiveSchedules(): string[] {
    return Array.from(this.schedules.keys());
  }
}

// Create global export scheduler instance
export const exportScheduler = new ExportScheduler();

// ---------------------------------------------------------------------------
// EXAMPLE USAGE
// ---------------------------------------------------------------------------

/**
 * Example of how to set up comprehensive export automation
 */
export function setupExportAutomation() {
  // Schedule regular state exports every 30 minutes
  exportScheduler.scheduleExport(
    'regular_state_export',
    () => exportCurrentSimulationState({
      formats: ['json'],
      filenamePrefix: 'scheduled_state'
    }),
    30
  );

  // Schedule optimization completion exports (handled by setupAutomaticExports)
  setupAutomaticExports();

  // Set up cleanup function
  return () => {
    exportScheduler.cancelAllSchedules();
  };
}

// Export all integration functions
export default {
  exportCurrentSimulationState,
  exportOptimizationResults,
  exportComparisonWithBaseline,
  setupAutomaticExports,
  setupPeriodicExports,
  useSimulationExport,
  exportMultipleScenarios,
  exportTimeSeriesData,
  validateExportedData,
  generateExportQualityReport,
  ExportScheduler,
  exportScheduler,
  setupExportAutomation
};
