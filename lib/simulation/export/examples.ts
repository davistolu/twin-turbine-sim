/**
 * Simulation Export Examples
 * 
 * This file contains practical examples of how to use the simulation export system
 * in various scenarios and integration patterns.
 */

import { 
  SimulationExporter, 
  ExportOptions, 
  quickExport, 
  exportOptimization 
} from './simulationExport';
import { 
  PlantParameters, 
  SimulationResults, 
  SimulationHistoryPoint 
} from '../types';

// ---------------------------------------------------------------------------
// EXAMPLE 1: Basic Usage Examples
// ---------------------------------------------------------------------------

/**
 * Example 1.1: Simple baseline export
 */
export async function example1_BasicBaselineExport() {
  console.log('=== Example 1.1: Basic Baseline Export ===');
  
  // Simulate having baseline results
  const baselineResults: SimulationResults = {
    efficiency: 35.2,
    heatRate: 9675,
    powerOutput: 1250,
    fuelConsumption: 0.45,
    specificFuelConsumption: 0.36,
    temperatures: {
      boiler: 540,
      steam: 480,
      condenser: 45,
      coolingWater: 25,
      exhaustGas: 180
    },
    pressures: {
      boiler: 150,
      steam: 145,
      turbineExit: 0.1,
      condenserVacuum: 0.05
    },
    losses: {
      boilerLoss: 15,
      turbineExhaustLoss: 8,
      pipelineLoss: 2,
      condenser: 3,
      total: 28
    },
    componentStates: {
      boiler: { temperature: 540, pressure: 150, massFlow: 2.5, power: 1200, efficiency: 85 },
      turbine: { temperature: 480, pressure: 145, massFlow: 2.5, power: 1250, efficiency: 88 },
      pump: { temperature: 45, pressure: 150, massFlow: 2.5, power: 15, efficiency: 75 },
      condenser: { temperature: 45, pressure: 0.05, massFlow: 2.5, efficiency: 95 }
    },
    environmental: {
      co2Emissions: 1250,
      noxEmissions: 2.5,
      soxEmissions: 1.2,
      particulateMatter: 0.8,
      carbonIntensity: 0.95
    },
    economics: {
      fuelCost: 450,
      operatingCost: 520,
      maintenanceCost: 25,
      revenue: 1250,
      profit: 730,
      levelizedCostOfElectricity: 45
    },
    operationalStatus: {
      plantMode: 'steady-state',
      availability: 98.5,
      reliability: 99.2,
      maintenance: {
        hoursSinceLastMaintenance: 720,
        predictedMaintenanceHours: 2160,
        componentHealthRatings: {
          boiler: 92,
          turbine: 95,
          pump: 88,
          condenser: 94
        }
      }
    },
    gridIntegration: {
      frequency: 60.0,
      voltage: 13.8,
      powerFactor: 0.95,
      gridStabilityMargin: 15,
      responseTime: 5,
      rampRate: 50
    },
    thermodynamics: {
      steamQuality: 99.5,
      enthalpy: { inlet: 3400, outlet: 2200 },
      entropy: { inlet: 6.8, outlet: 7.2 },
      massBalance: {
        waterInput: 2.5,
        steamOutput: 2.48,
        condensateReturn: 2.45,
        makeupWater: 0.05
      }
    },
    safety: {
      pressureReliefValveStatus: 'normal',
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
      nextHourEfficiency: 35.1,
      nextHourPowerOutput: 1245,
      recommendedActions: ['Monitor boiler efficiency', 'Check cooling water temperature'],
      failureProbability: {
        boiler: 0.02,
        turbine: 0.01,
        pump: 0.03
      },
      optimalOperatingPoint: {} as PlantParameters
    },
    historical: {
      baselineEfficiency: 34.8,
      bestEfficiencyThisMonth: 35.5,
      averageEfficiency: 35.0,
      performanceTrend: 'improving',
      totalOperatingHours: 8760,
      totalEnergyProduced: 10950
    },
    timestamp: Date.now(),
    plantRuntime: 3600,
    plantRuntimeFormatted: '1h 0m 0s'
  };

  // Create exporter instance
  const exporter = new SimulationExporter();

  // Export with basic options
  const result = await exporter.exportSimulation(
    { baseline: baselineResults },
    {
      formats: ['json', 'csv'],
      filenamePrefix: 'example_baseline',
      includePlots: false
    }
  );

  console.log('Export result:', result);
  return result;
}

/**
 * Example 1.2: Quick export convenience function
 */
export async function example1_QuickExport() {
  console.log('=== Example 1.2: Quick Export ===');
  
  // Using the convenience function
  const result = await quickExport(
    {} as SimulationResults, // Would be actual simulation results
    {} as PlantParameters,    // Would be actual plant parameters
    {
      formats: ['excel'],
      filenamePrefix: 'quick_export_example'
    }
  );

  console.log('Quick export result:', result);
  return result;
}

// ---------------------------------------------------------------------------
// EXAMPLE 2: Optimization Export Examples
// ---------------------------------------------------------------------------

/**
 * Example 2.1: Complete optimization export
 */
export async function example2_OptimizationExport() {
  console.log('=== Example 2.1: Optimization Export ===');
  
  // Simulate baseline and optimized results
  const baselineParams: PlantParameters = {
    fuelFlowRate: 50,
    excessAirFactor: 1.15,
    feedwaterFlow: 100,
    steamPressure: 150,
    steamTemperature: 450,
    turbineSpeed: 80,
    pumpSpeed: 75,
    mainSteamValveOpening: 90,
    bypassValveOpening: 10,
    coolingWaterFlow: 200,
    coolingWaterTemp: 25
  };

  const optimizedParams: PlantParameters = {
    fuelFlowRate: 52,
    excessAirFactor: 1.08,
    feedwaterFlow: 105,
    steamPressure: 155,
    steamTemperature: 465,
    turbineSpeed: 85,
    pumpSpeed: 78,
    mainSteamValveOpening: 95,
    bypassValveOpening: 5,
    coolingWaterFlow: 220,
    coolingWaterTemp: 23
  };

  const baselineResults: SimulationResults = {
    efficiency: 35.2,
    heatRate: 9675,
    powerOutput: 1250,
    fuelConsumption: 0.45,
    specificFuelConsumption: 0.36,
    temperatures: { boiler: 540, steam: 480, condenser: 45, coolingWater: 25, exhaustGas: 180 },
    pressures: { boiler: 150, steam: 145, turbineExit: 0.1, condenserVacuum: 0.05 },
    losses: { boilerLoss: 15, turbineExhaustLoss: 8, pipelineLoss: 2, condenser: 3, total: 28 },
    componentStates: {
      boiler: { temperature: 540, pressure: 150, massFlow: 2.5, power: 1200, efficiency: 85 },
      turbine: { temperature: 480, pressure: 145, massFlow: 2.5, power: 1250, efficiency: 88 },
      pump: { temperature: 45, pressure: 150, massFlow: 2.5, power: 15, efficiency: 75 },
      condenser: { temperature: 45, pressure: 0.05, massFlow: 2.5, efficiency: 95 }
    },
    environmental: { co2Emissions: 1250, noxEmissions: 2.5, soxEmissions: 1.2, particulateMatter: 0.8, carbonIntensity: 0.95 },
    economics: { fuelCost: 450, operatingCost: 520, maintenanceCost: 25, revenue: 1250, profit: 730, levelizedCostOfElectricity: 45 },
    operationalStatus: {
      plantMode: 'steady-state' as const,
      availability: 98.5,
      reliability: 99.2,
      maintenance: { hoursSinceLastMaintenance: 720, predictedMaintenanceHours: 2160, componentHealthRatings: { boiler: 92, turbine: 95, pump: 88, condenser: 94 } }
    },
    gridIntegration: { frequency: 60.0, voltage: 13.8, powerFactor: 0.95, gridStabilityMargin: 15, responseTime: 5, rampRate: 50 },
    thermodynamics: {
      steamQuality: 99.5,
      enthalpy: { inlet: 3400, outlet: 2200 },
      entropy: { inlet: 6.8, outlet: 7.2 },
      massBalance: { waterInput: 2.5, steamOutput: 2.48, condensateReturn: 2.45, makeupWater: 0.05 }
    },
    safety: { pressureReliefValveStatus: 'normal' as const, temperatureExcursions: 0, pressureExcursions: 0, emergencyShutdowns: 0, complianceStatus: { emissions: true, safety: true, efficiency: true } },
    predictions: {
      nextHourEfficiency: 35.1,
      nextHourPowerOutput: 1245,
      recommendedActions: ['Monitor boiler efficiency'],
      failureProbability: { boiler: 0.02, turbine: 0.01, pump: 0.03 },
      optimalOperatingPoint: {} as PlantParameters
    },
    historical: { baselineEfficiency: 34.8, bestEfficiencyThisMonth: 35.5, averageEfficiency: 35.0, performanceTrend: 'improving' as const, totalOperatingHours: 8760, totalEnergyProduced: 10950 },
    timestamp: Date.now(),
    plantRuntime: 3600,
    plantRuntimeFormatted: '1h 0m 0s'
  };

  const optimizedResults: SimulationResults = {
    ...baselineResults,
    efficiency: 37.8,  // Improved efficiency
    heatRate: 9025,     // Reduced heat rate
    powerOutput: 1350,  // Increased power
    fuelConsumption: 0.48,
    specificFuelConsumption: 0.355,
    economics: { fuelCost: 480, operatingCost: 550, maintenanceCost: 25, revenue: 1350, profit: 800, levelizedCostOfElectricity: 42 }
  };

  // Create sample history
  const history: SimulationHistoryPoint[] = Array.from({ length: 100 }, (_, i) => ({
    timestamp: i * 60, // 1-minute intervals
    efficiency: 35.2 + (i * 0.02), // Gradual improvement
    heatRate: 9675 - (i * 6),
    powerOutput: 1250 + (i * 1),
    fuelConsumption: 0.45 + (i * 0.0003)
  }));

  // Export optimization results
  const result = await exportOptimization(
    baselineResults,
    optimizedResults,
    baselineParams,
    optimizedParams,
    {
      formats: ['json', 'excel', 'pdf', 'mat'],
      includePlots: true,
      includeValidation: true,
      filenamePrefix: 'genetic_algorithm_optimization',
      version: '2.1.0'
    }
  );

  console.log('Optimization export result:', result);
  return result;
}

// ---------------------------------------------------------------------------
// EXAMPLE 3: Advanced Usage Examples
// ---------------------------------------------------------------------------

/**
 * Example 3.1: Custom export with error handling
 */
export async function example3_CustomExportWithErrorHandling() {
  console.log('=== Example 3.1: Custom Export with Error Handling ===');
  
  const exporter = new SimulationExporter();
  
  const customOptions: ExportOptions = {
    formats: ['excel', 'json', 'csv'],
    outputDirectory: './custom_exports',
    filenamePrefix: 'advanced_analysis',
    includePlots: true,
    includeRawData: true,
    includeValidation: true,
    overwrite: true,
    version: '3.0.0'
  };

  try {
    const result = await exporter.exportSimulation(
      {
        baseline: {} as SimulationResults,
        optimized: {} as SimulationResults,
        history: [] as SimulationHistoryPoint[]
      },
      customOptions
    );

    if (result.success) {
      console.log(`✅ Export successful! Created ${result.exportedFiles.length} files:`);
      result.exportedFiles.forEach((file, index) => {
        console.log(`   ${index + 1}. ${file}`);
      });

      // Analyze exported files by type
      const fileTypes = {
        excel: result.exportedFiles.filter(f => f.endsWith('.xlsx')).length,
        json: result.exportedFiles.filter(f => f.endsWith('.json')).length,
        csv: result.exportedFiles.filter(f => f.endsWith('.csv')).length
      };

      console.log('📊 File breakdown:', fileTypes);
      
    } else {
      console.log('⚠️ Export completed with errors:');
      result.errors?.forEach(error => {
        console.log(`   ❌ ${error}`);
      });
    }
  } catch (error) {
    console.error('💥 Export failed completely:', error);
    
    // Provide user-friendly error message
    if (error instanceof Error) {
      if (error.message.includes('Missing metadata')) {
        console.log('💡 Suggestion: Ensure all required simulation data is present before exporting');
      } else if (error.message.includes('File system')) {
        console.log('💡 Suggestion: Check file permissions and available disk space');
      }
    }
  }
}

/**
 * Example 3.2: Batch export for multiple scenarios
 */
export async function example3_BatchExportScenarios() {
  console.log('=== Example 3.2: Batch Export Multiple Scenarios ===');
  
  const scenarios = [
    { name: 'normal_operation', params: {} as PlantParameters },
    { name: 'high_load', params: {} as PlantParameters },
    { name: 'low_efficiency', params: {} as PlantParameters },
    { name: 'fault_condition', params: {} as PlantParameters }
  ];

  const exporter = new SimulationExporter();
  const batchResults: Array<{ scenario: string; result: any }> = [];

  for (const scenario of scenarios) {
    console.log(`📤 Exporting scenario: ${scenario.name}`);
    
    try {
      // Simulate running each scenario and getting results
      const scenarioResults = {} as SimulationResults; // Would be actual simulation results
      
      const result = await exporter.exportSimulation(
        { baseline: scenarioResults },
        {
          formats: ['json', 'csv'],
          filenamePrefix: `scenario_${scenario.name}`,
          includePlots: false
        }
      );

      batchResults.push({ scenario: scenario.name, result });
      
      if (result.success) {
        console.log(`   ✅ ${scenario.name}: ${result.exportedFiles.length} files created`);
      } else {
        console.log(`   ⚠️ ${scenario.name}: Export failed`);
      }
      
    } catch (error) {
      console.error(`   💥 ${scenario.name}: ${error}`);
      batchResults.push({ scenario: scenario.name, result: { success: false, error } });
    }
  }

  // Summary
  const successful = batchResults.filter(r => r.result.success).length;
  const failed = batchResults.length - successful;
  
  console.log(`\n📊 Batch Export Summary:`);
  console.log(`   ✅ Successful: ${successful}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   📁 Total files created: ${batchResults.reduce((sum, r) => sum + (r.result.exportedFiles?.length || 0), 0)}`);

  return batchResults;
}

/**
 * Example 3.3: Export with custom metadata
 */
export async function example3_CustomMetadataExport() {
  console.log('=== Example 3.3: Export with Custom Metadata ===');
  
  const exporter = new SimulationExporter();
  
  // This would typically be done by extending the exporter class
  // For this example, we'll use the standard exporter with custom options
  
  const result = await exporter.exportSimulation(
    { baseline: {} as SimulationResults },
    {
      formats: ['json'],
      filenamePrefix: 'custom_metadata_example',
      version: '1.5.2'
    }
  );

  console.log('Custom metadata export result:', result);
  return result;
}

// ---------------------------------------------------------------------------
// EXAMPLE 4: Integration Examples
// ---------------------------------------------------------------------------

/**
 * Example 4.1: React component integration
 */
export function example4_ReactComponentIntegration() {
  console.log('=== Example 4.1: React Component Integration ===');
  
  // This is a template for React component integration
  const reactComponentCode = `
import React, { useState } from 'react';
import { SimulationExporter } from '@/lib/simulation/export/simulationExport';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface SimulationExportProps {
  baselineResults?: SimulationResults;
  optimizedResults?: SimulationResults;
  onExportComplete?: (files: string[]) => void;
}

export function SimulationExportComponent({ 
  baselineResults, 
  optimizedResults, 
  onExportComplete 
}: SimulationExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');

  const handleExport = async (formats: string[]) => {
    setIsExporting(true);
    setExportProgress(0);
    setExportStatus('Initializing export...');

    try {
      const exporter = new SimulationExporter();
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setExportProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await exporter.exportSimulation(
        {
          baseline: baselineResults,
          optimized: optimizedResults
        },
        {
          formats: formats as any,
          includePlots: true,
          filenamePrefix: \`simulation_\${new Date().toISOString().split('T')[0]}\`
        }
      );

      clearInterval(progressInterval);
      setExportProgress(100);

      if (result.success) {
        setExportStatus(\`Export completed! \${result.exportedFiles.length} files created.\`);
        onExportComplete?.(result.exportedFiles);
      } else {
        setExportStatus(\`Export failed: \${result.errors?.join(', ')}\`);
      }
    } catch (error) {
      setExportStatus(\`Export error: \${error}\`);
    } finally {
      setIsExporting(false);
      setTimeout(() => {
        setExportProgress(0);
        setExportStatus('');
      }, 3000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button 
          onClick={() => handleExport(['json'])}
          disabled={isExporting || (!baselineResults && !optimizedResults)}
        >
          Export JSON
        </Button>
        <Button 
          onClick={() => handleExport(['excel'])}
          disabled={isExporting || (!baselineResults && !optimizedResults)}
        >
          Export Excel
        </Button>
        <Button 
          onClick={() => handleExport(['json', 'excel', 'pdf'])}
          disabled={isExporting || (!baselineResults && !optimizedResults)}
        >
          Export All
        </Button>
      </div>
      
      {isExporting && (
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">{exportStatus}</div>
          <Progress value={exportProgress} className="w-full" />
        </div>
      )}
      
      {exportStatus && !isExporting && (
        <div className={exportStatus.includes('failed') ? 'text-destructive' : 'text-green-600'}>
          {exportStatus}
        </div>
      )}
    </div>
  );
}
  `;

  console.log('React component integration template:');
  console.log(reactComponentCode);
  
  return reactComponentCode;
}

/**
 * Example 4.2: Node.js backend integration
 */
export function example4_NodeJSIntegration() {
  console.log('=== Example 4.2: Node.js Backend Integration ===');
  
  const nodejsCode = `
const express = require('express');
const { SimulationExporter } = require('./lib/simulation/export/simulationExport');

const app = express();
app.use(express.json());

// Export endpoint
app.post('/api/export/simulation', async (req, res) => {
  try {
    const { 
      baselineResults, 
      optimizedResults, 
      exportOptions = {} 
    } = req.body;

    const exporter = new SimulationExporter();
    
    const result = await exporter.exportSimulation(
      {
        baseline: baselineResults,
        optimized: optimizedResults
      },
      {
        formats: ['json', 'excel'],
        outputDirectory: './exports',
        ...exportOptions
      }
    );

    if (result.success) {
      res.json({
        success: true,
        files: result.exportedFiles,
        message: 'Export completed successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        errors: result.errors,
        message: 'Export failed'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Internal server error'
    });
  }
});

// Batch export endpoint
app.post('/api/export/batch', async (req, res) => {
  try {
    const { simulations } = req.body; // Array of simulation data
    const exporter = new SimulationExporter();
    const results = [];

    for (const sim of simulations) {
      const result = await exporter.exportSimulation(
        sim.data,
        sim.options
      );
      results.push({
        id: sim.id,
        result
      });
    }

    res.json({
      success: true,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(\`Export server running on port \${PORT}\`);
});
  `;

  console.log('Node.js backend integration template:');
  console.log(nodejsCode);
  
  return nodejsCode;
}

// ---------------------------------------------------------------------------
// EXAMPLE 5: Testing and Validation Examples
// ---------------------------------------------------------------------------

/**
 * Example 5.1: Unit test examples
 */
export function example5_UnitTestExamples() {
  console.log('=== Example 5.1: Unit Test Examples ===');
  
  const testCode = `
import { SimulationExporter } from '../lib/simulation/export/simulationExport';
import { SimulationResults } from '../lib/simulation/types';

describe('SimulationExporter', () => {
  let exporter: SimulationExporter;
  let mockResults: SimulationResults;

  beforeEach(() => {
    exporter = new SimulationExporter();
    mockResults = {
      efficiency: 35.0,
      heatRate: 9700,
      powerOutput: 1200,
      fuelConsumption: 0.44,
      specificFuelConsumption: 0.367,
      // ... other required fields
    } as SimulationResults;
  });

  describe('Basic Export Functionality', () => {
    test('should export baseline results to JSON', async () => {
      const result = await exporter.exportSimulation(
        { baseline: mockResults },
        { formats: ['json'] }
      );

      expect(result.success).toBe(true);
      expect(result.exportedFiles).toHaveLength(1);
      expect(result.exportedFiles[0]).toMatch(/\\.json$/);
    });

    test('should export to multiple formats', async () => {
      const result = await exporter.exportSimulation(
        { baseline: mockResults },
        { formats: ['json', 'csv', 'excel'] }
      );

      expect(result.success).toBe(true);
      expect(result.exportedFiles.length).toBeGreaterThan(1);
    });

    test('should handle missing data gracefully', async () => {
      const result = await exporter.exportSimulation(
        {},
        { formats: ['json'] }
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  describe('Data Validation', () => {
    test('should validate required fields', async () => {
      const invalidResults = { ...mockResults, efficiency: NaN };
      
      const result = await exporter.exportSimulation(
        { baseline: invalidResults },
        { formats: ['json'] }
      );

      // Should either fail or handle gracefully
      expect(result).toBeDefined();
    });

    test('should preserve data integrity', async () => {
      const result = await exporter.exportSimulation(
        { baseline: mockResults },
        { formats: ['json'] }
      );

      if (result.success) {
        // In a real test, you would read the file and verify content
        expect(result.exportedFiles).toHaveLength(1);
      }
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid format gracefully', async () => {
      const result = await exporter.exportSimulation(
        { baseline: mockResults },
        { formats: ['invalid_format' as any] }
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    test('should provide meaningful error messages', async () => {
      const result = await exporter.exportSimulation(
        { baseline: mockResults },
        { formats: ['json'] }
      );

      if (!result.success && result.errors) {
        result.errors.forEach(error => {
          expect(typeof error).toBe('string');
          expect(error.length).toBeGreaterThan(0);
        });
      }
    });
  });
});
  `;

  console.log('Unit test examples:');
  console.log(testCode);
  
  return testCode;
}

/**
 * Example 5.2: Performance testing
 */
export async function example5_PerformanceTesting() {
  console.log('=== Example 5.2: Performance Testing ===');
  
  const exporter = new SimulationExporter();
  
  // Generate large dataset for performance testing
  const generateLargeDataset = () => {
    const history: SimulationHistoryPoint[] = [];
    for (let i = 0; i < 10000; i++) {
      history.push({
        timestamp: i,
        efficiency: 35 + Math.sin(i * 0.01) * 2,
        heatRate: 9700 + Math.cos(i * 0.01) * 100,
        powerOutput: 1200 + Math.sin(i * 0.005) * 50,
        fuelConsumption: 0.44 + Math.cos(i * 0.008) * 0.02
      });
    }
    return history;
  };

  const largeHistory = generateLargeDataset();
  
  // Test export performance
  const startTime = performance.now();
  
  const result = await exporter.exportSimulation(
    { 
      baseline: {} as SimulationResults,
      history: largeHistory 
    },
    {
      formats: ['csv'],
      filenamePrefix: 'performance_test'
    }
  );
  
  const endTime = performance.now();
  const duration = endTime - startTime;
  
  console.log(`📊 Performance Test Results:`);
  console.log(`   Data points: ${largeHistory.length}`);
  console.log(`   Export duration: ${duration.toFixed(2)}ms`);
  console.log(`   Points per second: ${(largeHistory.length / (duration / 1000)).toFixed(0)}`);
  console.log(`   Export success: ${result.success}`);
  
  return {
    dataPoints: largeHistory.length,
    duration,
    pointsPerSecond: largeHistory.length / (duration / 1000),
    success: result.success
  };
}

// ---------------------------------------------------------------------------
// UTILITY FUNCTIONS FOR EXAMPLES
// ---------------------------------------------------------------------------

/**
 * Run all examples
 */
export async function runAllExamples() {
  console.log('🚀 Running all simulation export examples...\n');
  
  try {
    await example1_BasicBaselineExport();
    console.log('\n');
    
    await example1_QuickExport();
    console.log('\n');
    
    await example2_OptimizationExport();
    console.log('\n');
    
    await example3_CustomExportWithErrorHandling();
    console.log('\n');
    
    await example3_BatchExportScenarios();
    console.log('\n');
    
    example4_ReactComponentIntegration();
    console.log('\n');
    
    example4_NodeJSIntegration();
    console.log('\n');
    
    example5_UnitTestExamples();
    console.log('\n');
    
    const perfResults = await example5_PerformanceTesting();
    console.log('\n');
    
    console.log('✅ All examples completed successfully!');
    return perfResults;
    
  } catch (error) {
    console.error('💥 Error running examples:', error);
    throw error;
  }
}

/**
 * Example usage in documentation
 */
export const documentationExamples = {
  quickStart: `
import { quickExport } from '@/lib/simulation/export/simulationExport';

// Quick export with default settings
const result = await quickExport(simulationResults, plantParameters);
console.log('Files created:', result.exportedFiles);
  `,
  
  optimizationExport: `
import { exportOptimization } from '@/lib/simulation/export/simulationExport';

// Export optimization results
const result = await exportOptimization(
  baselineResults,
  optimizedResults,
  baselineParams,
  optimizedParams,
  { formats: ['excel', 'pdf'] }
);
  `,
  
  customExport: `
import { SimulationExporter } from '@/lib/simulation/export/simulationExport';

const exporter = new SimulationExporter();
const result = await exporter.exportSimulation(
  { baseline, optimized, history },
  {
    formats: ['json', 'csv', 'excel'],
    includePlots: true,
    filenamePrefix: 'my_simulation'
  }
);
  `
};

export default {
  runAllExamples,
  documentationExamples
};
