/**
 * Enhanced Results Exporter
 * 
 * Provides comprehensive export functionality for simulation results with runtime tracking
 * and multiple export formats (JSON, CSV, Excel, HTML, DOCX)
 */

import { SimulationResults, PlantParameters } from '@/lib/simulation/types';
import { simulationManager } from '@/lib/simulation/centralizedSimulationManager';
import { 
  exportAsJSON, 
  exportAsCSV, 
  exportAsExcel, 
  exportAsHTML, 
  exportAsPDF 
} from './resultsExporter';

export interface EnhancedExportOptions {
  format: 'json' | 'csv' | 'excel' | 'html' | 'pdf' | 'docx';
  includeMetadata: boolean;
  includeParameters: boolean;
  includeRuntime: boolean;
  includeTimestamps: boolean;
  precision: number;
  numberFormat: 'US' | 'EU' | 'scientific';
}

export interface EnhancedExportData {
  timestamp: number;
  results: SimulationResults;
  parameters: PlantParameters;
  runtime: {
    plantRuntime: number;
    plantRuntimeFormatted: string;
    currentSessionRuntime: number;
    generation: number;
    isPlantRunning: boolean;
  };
  metadata: {
    exportTimestamp: number;
    simulationTimestamp: number;
    plantState: 'running' | 'stopped' | 'paused' | 'fault';
    exportOptions: EnhancedExportOptions;
  };
}

/**
 * Enhanced export function with runtime tracking and multiple formats
 */
export function exportEnhancedResults(options: EnhancedExportOptions): void {
  const state = simulationManager.getState();
  
  if (!state.results) {
    throw new Error('No simulation results available for export');
  }

  const exportData: EnhancedExportData = {
    timestamp: Date.now(),
    results: state.results,
    parameters: state.parameters,
    runtime: {
      plantRuntime: state.totalRuntime,
      plantRuntimeFormatted: state.plantRuntime,
      currentSessionRuntime: state.currentSessionRuntime,
      generation: state.generation,
      isPlantRunning: state.isPlantRunning,
    },
    metadata: {
      exportTimestamp: Date.now(),
      simulationTimestamp: state.timestamp,
      plantState: getPlantState(state),
      exportOptions: options,
    },
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `simulation-results-${timestamp}`;

  switch (options.format) {
    case 'json':
      exportEnhancedAsJSON(exportData, filename);
      break;
    case 'csv':
      exportEnhancedAsCSV(exportData, filename);
      break;
    case 'excel':
      exportEnhancedAsExcel(exportData, filename);
      break;
    case 'html':
      exportEnhancedAsHTML(exportData, filename);
      break;
    case 'pdf':
      exportEnhancedAsPDF(exportData, filename);
      break;
    case 'docx':
      exportEnhancedAsDOCX(exportData, filename);
      break;
    default:
      throw new Error(`Unsupported export format: ${options.format}`);
  }
}

/**
 * Export as JSON with enhanced runtime information
 */
function exportEnhancedAsJSON(data: EnhancedExportData, filename: string): void {
  const jsonContent = {
    metadata: {
      exportTimestamp: data.metadata.exportTimestamp,
      simulationTimestamp: data.metadata.simulationTimestamp,
      plantState: data.metadata.plantState,
      exportOptions: data.metadata.exportOptions,
    },
    runtime: data.runtime,
    parameters: data.parameters,
    results: data.results,
    summary: generateResultsSummary(data.results, data.runtime),
  };

  const jsonString = JSON.stringify(jsonContent, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  downloadFile(blob, `${filename}.json`);
}

/**
 * Export as CSV with runtime information
 */
function exportEnhancedAsCSV(data: EnhancedExportData, filename: string): void {
  const csvSections: string[] = [];
  
  // Metadata Section
  csvSections.push('SIMULATION METADATA');
  csvSections.push('Property,Value,Unit');
  csvSections.push(`Export Timestamp,${new Date(data.metadata.exportTimestamp).toLocaleString()},-`);
  csvSections.push(`Simulation Timestamp,${new Date(data.metadata.simulationTimestamp).toLocaleString()},-`);
  csvSections.push(`Plant State,${data.metadata.plantState},-`);
  csvSections.push(`Generation,${data.runtime.generation},-`);
  csvSections.push(`Plant Runtime,${data.runtime.plantRuntimeFormatted},-`);
  csvSections.push(`Session Runtime,${data.runtime.currentSessionRuntime}s,-`);
  csvSections.push('');

  // Performance Metrics
  csvSections.push('PERFORMANCE METRICS');
  csvSections.push('Metric,Value,Unit');
  csvSections.push(`Efficiency,${data.results.efficiency.toFixed(2)},%`);
  csvSections.push(`Heat Rate,${data.results.heatRate.toFixed(0)},BTU/kWh`);
  csvSections.push(`Power Output,${data.results.powerOutput.toFixed(1)},kW`);
  csvSections.push(`Fuel Consumption,${data.results.fuelConsumption.toFixed(3)},kg/s`);
  csvSections.push(`Specific Fuel Consumption,${data.results.specificFuelConsumption.toFixed(4)},kg/kWh`);
  csvSections.push('');

  // Temperature Data
  csvSections.push('TEMPERATURES');
  csvSections.push('Component,Temperature,Unit');
  csvSections.push(`Boiler,${data.results.temperatures.boiler.toFixed(1)},°C`);
  csvSections.push(`Steam,${data.results.temperatures.steam.toFixed(1)},°C`);
  csvSections.push(`Condenser,${data.results.temperatures.condenser.toFixed(1)},°C`);
  csvSections.push(`Cooling Water,${data.results.temperatures.coolingWater.toFixed(1)},°C`);
  csvSections.push(`Exhaust Gas,${data.results.temperatures.exhaustGas.toFixed(1)},°C`);
  csvSections.push('');

  // Pressure Data
  csvSections.push('PRESSURES');
  csvSections.push('Component,Pressure,Unit');
  csvSections.push(`Boiler,${data.results.pressures.boiler.toFixed(1)},bar`);
  csvSections.push(`Steam,${data.results.pressures.steam.toFixed(1)},bar`);
  csvSections.push(`Turbine Exit,${data.results.pressures.turbineExit.toFixed(3)},bar`);
  csvSections.push(`Condenser Vacuum,${data.results.pressures.condenserVacuum.toFixed(3)},bar`);
  csvSections.push('');

  // Parameters
  if (data.metadata.exportOptions.includeParameters) {
    csvSections.push('PLANT PARAMETERS');
    csvSections.push('Parameter,Value,Unit');
    Object.entries(data.parameters).forEach(([key, value]) => {
      const unit = getParameterUnit(key as keyof PlantParameters);
      csvSections.push(`${key},${value},${unit}`);
    });
    csvSections.push('');
  }

  const csvString = csvSections.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv' });
  downloadFile(blob, `${filename}.csv`);
}

/**
 * Export as Excel with runtime information
 */
function exportEnhancedAsExcel(data: EnhancedExportData, filename: string): void {
  // For now, use CSV format (in production, would use xlsx library)
  exportEnhancedAsCSV(data, filename);
}

/**
 * Export as HTML with runtime information
 */
function exportEnhancedAsHTML(data: EnhancedExportData, filename: string): void {
  const htmlContent = generateEnhancedHTMLReport(data);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  downloadFile(blob, `${filename}.html`);
}

/**
 * Export as PDF with runtime information
 */
function exportEnhancedAsPDF(data: EnhancedExportData, filename: string): void {
  // For now, use HTML format (in production, would use PDF library)
  exportEnhancedAsHTML(data, filename);
}

/**
 * Export as DOCX with runtime information
 */
function exportEnhancedAsDOCX(data: EnhancedExportData, filename: string): void {
  // This would integrate with the existing reportGenerator
  // For now, create a simple text-based report
  const reportContent = generateTextReport(data);
  const blob = new Blob([reportContent], { type: 'text/plain' });
  downloadFile(blob, `${filename}.txt`);
}

/**
 * Generate enhanced HTML report with runtime information
 */
function generateEnhancedHTMLReport(data: EnhancedExportData): string {
  const { results, runtime, metadata } = data;
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Simulation Results Report</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f5f5f5;
            color: #333;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background-color: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 3px solid #2E75B6;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #1B3A5C;
            margin: 0;
            font-size: 2.5em;
        }
        .runtime-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .runtime-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
        }
        .runtime-card h3 {
            margin: 0 0 10px 0;
            font-size: 1.1em;
        }
        .runtime-card .value {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .runtime-card .unit {
            font-size: 0.9em;
            opacity: 0.9;
        }
        .section {
            margin-bottom: 40px;
        }
        .section h2 {
            color: #1B3A5C;
            border-bottom: 2px solid #2E75B6;
            padding-bottom: 10px;
        }
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .metric-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #2E75B6;
        }
        .metric-card h3 {
            margin: 0 0 10px 0;
            color: #1B3A5C;
        }
        .metric-card .value {
            font-size: 1.8em;
            font-weight: bold;
            color: #2E75B6;
        }
        .metric-card .unit {
            color: #666;
            margin-left: 5px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        th {
            background-color: #f8f9fa;
            font-weight: 600;
            color: #1B3A5C;
        }
        .status-${metadata.plantState} {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.9em;
            font-weight: 600;
            text-transform: uppercase;
        }
        .status-running { background: #d4edda; color: #155724; }
        .status-stopped { background: #f8d7da; color: #721c24; }
        .status-paused { background: #fff3cd; color: #856404; }
        .status-fault { background: #f8d7da; color: #721c24; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Simulation Results Report</h1>
            <p>Generated on ${new Date(metadata.exportTimestamp).toLocaleString()}</p>
            <p>Plant State: <span class="status-${metadata.plantState}">${metadata.plantState}</span></p>
        </div>

        <div class="section">
            <h2>Runtime Information</h2>
            <div class="runtime-grid">
                <div class="runtime-card">
                    <h3>Plant Runtime</h3>
                    <div class="value">${runtime.plantRuntimeFormatted}</div>
                    <div class="unit">total runtime</div>
                </div>
                <div class="runtime-card">
                    <h3>Session Runtime</h3>
                    <div class="value">${runtime.currentSessionRuntime}s</div>
                    <div class="unit">current session</div>
                </div>
                <div class="runtime-card">
                    <h3>Generation</h3>
                    <div class="value">${runtime.generation}</div>
                    <div class="unit">simulation cycles</div>
                </div>
                <div class="runtime-card">
                    <h3>Plant Status</h3>
                    <div class="value">${runtime.isPlantRunning ? 'Running' : 'Stopped'}</div>
                    <div class="unit">current state</div>
                </div>
            </div>
        </div>

        <div class="section">
            <h2>Performance Metrics</h2>
            <div class="metrics-grid">
                <div class="metric-card">
                    <h3>Efficiency</h3>
                    <div class="value">${results.efficiency.toFixed(2)}<span class="unit">%</span></div>
                </div>
                <div class="metric-card">
                    <h3>Power Output</h3>
                    <div class="value">${results.powerOutput.toFixed(1)}<span class="unit">kW</span></div>
                </div>
                <div class="metric-card">
                    <h3>Heat Rate</h3>
                    <div class="value">${results.heatRate.toFixed(0)}<span class="unit">BTU/kWh</span></div>
                </div>
                <div class="metric-card">
                    <h3>Fuel Consumption</h3>
                    <div class="value">${results.fuelConsumption.toFixed(3)}<span class="unit">kg/s</span></div>
                </div>
            </div>
        </div>

        <div class="section">
            <h2>Temperature Data</h2>
            <table>
                <thead>
                    <tr>
                        <th>Component</th>
                        <th>Temperature</th>
                        <th>Unit</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Boiler</td><td>${results.temperatures.boiler.toFixed(1)}</td><td>°C</td></tr>
                    <tr><td>Steam</td><td>${results.temperatures.steam.toFixed(1)}</td><td>°C</td></tr>
                    <tr><td>Condenser</td><td>${results.temperatures.condenser.toFixed(1)}</td><td>°C</td></tr>
                    <tr><td>Cooling Water</td><td>${results.temperatures.coolingWater.toFixed(1)}</td><td>°C</td></tr>
                    <tr><td>Exhaust Gas</td><td>${results.temperatures.exhaustGas.toFixed(1)}</td><td>°C</td></tr>
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2>Pressure Data</h2>
            <table>
                <thead>
                    <tr>
                        <th>Component</th>
                        <th>Pressure</th>
                        <th>Unit</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Boiler</td><td>${results.pressures.boiler.toFixed(1)}</td><td>bar</td></tr>
                    <tr><td>Steam</td><td>${results.pressures.steam.toFixed(1)}</td><td>bar</td></tr>
                    <tr><td>Turbine Exit</td><td>${results.pressures.turbineExit.toFixed(3)}</td><td>bar</td></tr>
                    <tr><td>Condenser Vacuum</td><td>${results.pressures.condenserVacuum.toFixed(3)}</td><td>bar</td></tr>
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2>Export Metadata</h2>
            <table>
                <thead>
                    <tr>
                        <th>Property</th>
                        <th>Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Export Timestamp</td><td>${new Date(metadata.exportTimestamp).toLocaleString()}</td></tr>
                    <tr><td>Simulation Timestamp</td><td>${new Date(metadata.simulationTimestamp).toLocaleString()}</td></tr>
                    <tr><td>Plant State</td><td>${metadata.plantState}</td></tr>
                    <tr><td>Generation</td><td>${runtime.generation}</td></tr>
                    <tr><td>Export Format</td><td>${metadata.exportOptions.format}</td></tr>
                </tbody>
            </table>
        </div>
    </div>
</body>
</html>`;
}

/**
 * Generate text-based report for DOCX export
 */
function generateTextReport(data: EnhancedExportData): string {
  const { results, runtime, metadata } = data;
  
  return `
SIMULATION RESULTS REPORT
==========================

Export Information:
------------------
Generated: ${new Date(metadata.exportTimestamp).toLocaleString()}
Plant State: ${metadata.plantState}
Generation: ${runtime.generation}

Runtime Information:
-------------------
Plant Runtime: ${runtime.plantRuntimeFormatted}
Session Runtime: ${runtime.currentSessionRuntime}s
Status: ${runtime.isPlantRunning ? 'Running' : 'Stopped'}

Performance Metrics:
--------------------
Efficiency: ${results.efficiency.toFixed(2)}%
Power Output: ${results.powerOutput.toFixed(1)} kW
Heat Rate: ${results.heatRate.toFixed(0)} BTU/kWh
Fuel Consumption: ${results.fuelConsumption.toFixed(3)} kg/s
Specific Fuel Consumption: ${results.specificFuelConsumption.toFixed(4)} kg/kWh

Temperature Data:
----------------
Boiler: ${results.temperatures.boiler.toFixed(1)}°C
Steam: ${results.temperatures.steam.toFixed(1)}°C
Condenser: ${results.temperatures.condenser.toFixed(1)}°C
Cooling Water: ${results.temperatures.coolingWater.toFixed(1)}°C
Exhaust Gas: ${results.temperatures.exhaustGas.toFixed(1)}°C

Pressure Data:
--------------
Boiler: ${results.pressures.boiler.toFixed(1)} bar
Steam: ${results.pressures.steam.toFixed(1)} bar
Turbine Exit: ${results.pressures.turbineExit.toFixed(3)} bar
Condenser Vacuum: ${results.pressures.condenserVacuum.toFixed(3)} bar

Environmental Impact:
--------------------
CO2 Emissions: ${results.environmental.co2Emissions.toFixed(2)} kg/h
NOx Emissions: ${results.environmental.noxEmissions.toFixed(3)} kg/h
SO2 Emissions: ${results.environmental.soxEmissions.toFixed(3)} kg/h
Particulate Matter: ${results.environmental.particulateMatter.toFixed(3)} kg/h
Carbon Intensity: ${results.environmental.carbonIntensity.toFixed(2)} kg CO2/MWh

Economic Analysis:
------------------
Fuel Cost: $${results.economics.fuelCost.toFixed(2)}/hour
Operating Cost: $${results.economics.operatingCost.toFixed(2)}/hour
Maintenance Cost: $${results.economics.maintenanceCost.toFixed(2)}/hour
Revenue: $${results.economics.revenue.toFixed(2)}/hour
Profit: $${results.economics.profit.toFixed(2)}/hour
Levelized Cost of Electricity: $${results.economics.levelizedCostOfElectricity.toFixed(2)}/MWh

Operational Status:
------------------
Plant Mode: ${results.operationalStatus.plantMode}
Availability: ${results.operationalStatus.availability.toFixed(1)}%
Reliability: ${results.operationalStatus.reliability.toFixed(1)}%
Hours Since Last Maintenance: ${results.operationalStatus.maintenance.hoursSinceLastMaintenance}
Predicted Maintenance Hours: ${results.operationalStatus.maintenance.predictedMaintenanceHours}

Grid Integration:
----------------
Frequency: ${results.gridIntegration.frequency.toFixed(2)} Hz
Voltage: ${results.gridIntegration.voltage.toFixed(2)} kV
Power Factor: ${results.gridIntegration.powerFactor.toFixed(3)}
Grid Stability Margin: ${results.gridIntegration.gridStabilityMargin.toFixed(1)}%
Response Time: ${results.gridIntegration.responseTime.toFixed(2)} seconds
Ramp Rate: ${results.gridIntegration.rampRate.toFixed(1)} MW/minute

Report generated by Digital Twin Power Plant Simulation System
`;
}

/**
 * Generate results summary
 */
function generateResultsSummary(results: SimulationResults, runtime: any): any {
  return {
    performance: {
      efficiency: results.efficiency,
      powerOutput: results.powerOutput,
      heatRate: results.heatRate,
    },
    runtime: {
      total: runtime.plantRuntimeFormatted,
      session: runtime.currentSessionRuntime,
      generation: runtime.generation,
    },
    environmental: {
      co2Emissions: results.environmental.co2Emissions,
      carbonIntensity: results.environmental.carbonIntensity,
    },
    economic: {
      profit: results.economics.profit,
      revenue: results.economics.revenue,
      operatingCost: results.economics.operatingCost,
    },
  };
}

/**
 * Get plant state string
 */
function getPlantState(state: any): 'running' | 'stopped' | 'paused' | 'fault' {
  if (!state.isPlantRunning) return 'stopped';
  if (state.isPaused) return 'paused';
  if (state.results?.operationalStatus?.plantMode === 'fault') return 'fault';
  return 'running';
}

/**
 * Get parameter unit
 */
function getParameterUnit(param: keyof PlantParameters): string {
  const units: Record<keyof PlantParameters, string> = {
    fuelFlowRate: 'kg/s',
    excessAirFactor: '—',
    feedwaterFlow: 'kg/s',
    steamPressure: 'bar',
    steamTemperature: '°C',
    turbineSpeed: '%',
    pumpSpeed: '%',
    suctionHeadM: 'm',
    mainSteamValveOpening: '%',
    bypassValveOpening: '%',
    coolingWaterFlow: 'kg/s',
    coolingWaterTemp: '°C',
    isPlantRunning: '—',
  };
  return units[param] || '—';
}

/**
 * Download file helper
 */
function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Default export options
 */
export const defaultEnhancedExportOptions: EnhancedExportOptions = {
  format: 'html',
  includeMetadata: true,
  includeParameters: true,
  includeRuntime: true,
  includeTimestamps: true,
  precision: 2,
  numberFormat: 'US',
};
