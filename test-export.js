// Quick test to verify export system works
// Run this in the browser console after starting the dev server

async function testExport() {
  console.log('🧪 Testing comprehensive export system...');
  
  try {
    // Import the export classes
    const { SimulationExporter } = await import('./lib/simulation/export/simulationExport.js');
    
    // Create test data (similar to what your simulation produces)
    const testData = {
      baseline: {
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
          optimalOperatingPoint: {}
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
      },
      baselineParams: {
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
      },
      history: [
        { timestamp: 0, efficiency: 35.2, heatRate: 9675, powerOutput: 1250, fuelConsumption: 0.45 },
        { timestamp: 100, efficiency: 35.1, heatRate: 9680, powerOutput: 1248, fuelConsumption: 0.451 },
        { timestamp: 200, efficiency: 35.3, heatRate: 9670, powerOutput: 1252, fuelConsumption: 0.449 }
      ]
    };
    
    // Create exporter and test
    const exporter = new SimulationExporter();
    
    console.log('📤 Testing JSON export...');
    const jsonResult = await exporter.exportSimulation(testData, {
      formats: ['json'],
      filenamePrefix: 'test_comprehensive'
    });
    
    console.log('✅ JSON export result:', jsonResult);
    
    console.log('📤 Testing Excel export...');
    const excelResult = await exporter.exportSimulation(testData, {
      formats: ['excel'],
      filenamePrefix: 'test_comprehensive'
    });
    
    console.log('✅ Excel export result:', excelResult);
    
    console.log('📤 Testing CSV export...');
    const csvResult = await exporter.exportSimulation(testData, {
      formats: ['csv'],
      filenamePrefix: 'test_comprehensive'
    });
    
    console.log('✅ CSV export result:', csvResult);
    
    console.log('🎉 All exports completed successfully!');
    console.log('Check your Downloads folder for the exported files.');
    
    return {
      json: jsonResult.success,
      excel: excelResult.success,
      csv: csvResult.success,
      totalFiles: jsonResult.exportedFiles.length + excelResult.exportedFiles.length + csvResult.exportedFiles.length
    };
    
  } catch (error) {
    console.error('❌ Export test failed:', error);
    return { success: false, error: error.message };
  }
}

// Make it available globally
window.testExport = testExport;

console.log('🧪 Export test ready! Run window.testExport() to test the export system.');
