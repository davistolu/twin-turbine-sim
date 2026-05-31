/**
 * Test file for the export system
 * This can be used to verify the export functionality works correctly
 */

import { SimulationExporter } from './simulationExport';
import { PlantParameters, SimulationResults } from '../types';

// Create test data
const testParameters: PlantParameters = {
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

const testResults: SimulationResults = {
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
    optimalOperatingPoint: testParameters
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

/**
 * Test function to verify export functionality
 */
export async function testExportSystem() {
  console.log('🧪 Testing Simulation Export System...');
  
  try {
    const exporter = new SimulationExporter();
    
    // Test basic export
    console.log('📤 Testing basic JSON export...');
    const basicResult = await exporter.exportSimulation(
      { baseline: testResults, baselineParams: testParameters },
      {
        formats: ['json'],
        filenamePrefix: 'test_basic',
        includePlots: false
      }
    );
    
    console.log('Basic export result:', basicResult);
    
    // Test multi-format export
    console.log('📤 Testing multi-format export...');
    const multiResult = await exporter.exportSimulation(
      { 
        baseline: testResults, 
        optimized: { ...testResults, efficiency: 37.8, heatRate: 9200 },
        baselineParams: testParameters,
        optimizedParams: { ...testParameters, excessAirFactor: 1.08 }
      },
      {
        formats: ['json', 'csv', 'excel'],
        filenamePrefix: 'test_comparison',
        includePlots: true,
        includeValidation: true
      }
    );
    
    console.log('Multi-format export result:', multiResult);
    
    // Test error handling
    console.log('🧪 Testing error handling...');
    const errorResult = await exporter.exportSimulation(
      { baseline: null as any },
      {
        formats: ['json'],
        filenamePrefix: 'test_error'
      }
    );
    
    console.log('Error handling result:', errorResult);
    
    console.log('✅ Export system test completed!');
    console.log('Check your downloads folder for exported files.');
    
    return {
      basicExport: basicResult.success,
      multiFormatExport: multiResult.success,
      errorHandling: !errorResult.success,
      totalFilesCreated: basicResult.exportedFiles.length + multiResult.exportedFiles.length
    };
    
  } catch (error) {
    console.error('❌ Export system test failed:', error);
    return {
      basicExport: false,
      multiFormatExport: false,
      errorHandling: false,
      totalFilesCreated: 0,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Quick test function for development
 */
export function quickTest() {
  console.log('🚀 Running quick export test...');
  testExportSystem().then(result => {
    console.log('Test results:', result);
    if (result.basicExport && result.multiFormatExport && result.errorHandling) {
      console.log('🎉 All tests passed!');
    } else {
      console.log('⚠️ Some tests failed:', result);
    }
  });
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  (window as any).testExportSystem = testExportSystem;
  (window as any).quickTest = quickTest;
  console.log('🧪 Export test functions available in window:');
  console.log('- testExportSystem()');
  console.log('- quickTest()');
}
