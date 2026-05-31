/**
 * Results Export System
 * 
 * Provides comprehensive export functionality for simulation results
 * including tabulated data, comparative analysis, and formatted reports
 */

import { 
  PerformanceReport, 
  ComparisonTable, 
  PerformanceMetrics 
} from '../simulation/performanceAnalysis';
import { SimulationResults, PlantParameters } from '../simulation/types';

export interface ExportOptions {
  format: 'json' | 'csv' | 'excel' | 'pdf' | 'html';
  includeCharts: boolean;
  includeMetadata: boolean;
  includeRecommendations: boolean;
  dateFormat: 'iso' | 'us' | 'eu';
  numberFormat: 'us' | 'eu';
  precision: number;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'json',
  includeCharts: true,
  includeMetadata: true,
  includeRecommendations: true,
  dateFormat: 'iso',
  numberFormat: 'us',
  precision: 2,
};

export interface ExportData {
  report: PerformanceReport;
  options: ExportOptions;
  timestamp: string;
  filename: string;
}

/**
 * Main export function that delegates to format-specific exporters
 */
export function exportResults(
  report: PerformanceReport,
  options: Partial<ExportOptions> = {}
): void {
  const exportOptions = { ...DEFAULT_EXPORT_OPTIONS, ...options };
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `plant-performance-analysis-${timestamp}`;

  const exportData: ExportData = {
    report,
    options: exportOptions,
    timestamp,
    filename,
  };

  switch (exportOptions.format) {
    case 'json':
      exportAsJSON(exportData);
      break;
    case 'csv':
      exportAsCSV(exportData);
      break;
    case 'excel':
      exportAsExcel(exportData);
      break;
    case 'html':
      exportAsHTML(exportData);
      break;
    case 'pdf':
      exportAsPDF(exportData);
      break;
    default:
      throw new Error(`Unsupported export format: ${exportOptions.format}`);
  }
}

/**
 * Export as JSON format
 */
export function exportAsJSON(data: ExportData): void {
  const jsonContent = {
    metadata: {
      exportTimestamp: data.timestamp,
      analysisTimestamp: data.report.metadata.analysisTimestamp,
      optimizationMethod: data.report.metadata.optimizationMethod,
      convergenceIterations: data.report.metadata.convergenceIterations,
      exportOptions: data.options,
      // Runtime information
      baselineRuntime: data.report.metadata.baselineResults?.plantRuntimeFormatted || 'N/A',
      optimizedRuntime: data.report.metadata.optimizedResults?.plantRuntimeFormatted || 'N/A',
      analysisDuration: data.report.metadata.optimizedResults?.plantRuntime - data.report.metadata.baselineResults?.plantRuntime || 0,
    },
    summary: data.report.summary,
    metrics: data.report.metrics,
    tables: data.report.tables,
    plots: data.options.includeCharts ? data.report.plots : undefined,
    recommendations: data.options.includeRecommendations ? data.report.recommendations : undefined,
    rawResults: data.options.includeMetadata ? {
      baseline: {
        parameters: data.report.metadata.baselineParameters,
        results: data.report.metadata.baselineResults,
      },
      optimized: {
        parameters: data.report.metadata.optimizedParameters,
        results: data.report.metadata.optimizedResults,
      },
    } : undefined,
  };

  const jsonString = JSON.stringify(jsonContent, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  downloadFile(blob, `${data.filename}.json`);
}

/**
 * Export as CSV format with multiple sheets/sections
 */
export function exportAsCSV(data: ExportData): void {
  const csvSections: string[] = [];
  
  // Executive Summary
  csvSections.push('EXECUTIVE SUMMARY');
  csvSections.push('Metric,Value,Unit');
  csvSections.push(`Overall Efficiency Improvement,${data.report.summary.overallEfficiencyImprovement.toFixed(data.options.precision)}%`);
  csvSections.push(`Total Heat Rate Reduction,${data.report.summary.totalHeatRateReduction.toFixed(data.options.precision)}%`);
  csvSections.push(`Annual Fuel Savings,${data.report.summary.annualFuelSavings.toFixed(data.options.precision)} tonnes`);
  csvSections.push(`Annual Cost Savings,$${formatNumber(data.report.summary.annualCostSavings, data.options.numberFormat)}`);
  csvSections.push(`Annual CO2 Reduction,${data.report.summary.annualCO2Reduction.toFixed(data.options.precision)} tonnes`);
  csvSections.push(`Baseline Runtime,${data.report.metadata.baselineResults?.plantRuntimeFormatted || 'N/A'},-`);
  csvSections.push(`Optimized Runtime,${data.report.metadata.optimizedResults?.plantRuntimeFormatted || 'N/A'},-`);
  csvSections.push('');

  // Performance Comparison Table
  csvSections.push('PERFORMANCE COMPARISON');
  csvSections.push('Category,Metric,Unit,Baseline,Optimized,Change,Change %,Significance');
  data.report.tables.performanceComparison.forEach(row => {
    csvSections.push(
      `${row.category},${row.metric},${row.unit},${row.baseline},${row.optimized},${row.change},${row.changePercent},${row.significance}`
    );
  });
  csvSections.push('');

  // Economic Analysis Table
  csvSections.push('ECONOMIC ANALYSIS');
  csvSections.push('Category,Metric,Unit,Baseline,Optimized,Change,Change %,Significance');
  data.report.tables.economicAnalysis.forEach(row => {
    csvSections.push(
      `${row.category},${row.metric},${row.unit},${row.baseline},${row.optimized},${row.change},${row.changePercent},${row.significance}`
    );
  });
  csvSections.push('');

  // Environmental Impact Table
  csvSections.push('ENVIRONMENTAL IMPACT');
  csvSections.push('Category,Metric,Unit,Baseline,Optimized,Change,Change %,Significance');
  data.report.tables.environmentalImpact.forEach(row => {
    csvSections.push(
      `${row.category},${row.metric},${row.unit},${row.baseline},${row.optimized},${row.change},${row.changePercent},${row.significance}`
    );
  });
  csvSections.push('');

  // Parameter Changes Table
  csvSections.push('PARAMETER CHANGES');
  csvSections.push('Category,Metric,Unit,Baseline,Optimized,Change,Change %,Significance');
  data.report.tables.parameterChanges.forEach(row => {
    csvSections.push(
      `${row.category},${row.metric},${row.unit},${row.baseline},${row.optimized},${row.change},${row.changePercent},${row.significance}`
    );
  });
  csvSections.push('');

  // Recommendations
  if (data.options.includeRecommendations && data.report.recommendations.length > 0) {
    csvSections.push('RECOMMENDATIONS');
    csvSections.push('Priority,Category,Action,Expected Benefit,Implementation Cost');
    data.report.recommendations.forEach(rec => {
      csvSections.push(
        `${rec.priority},${rec.category},"${rec.action}","${rec.expectedBenefit}",${rec.implementationCost}`
      );
    });
    csvSections.push('');
  }

  // Metadata
  if (data.options.includeMetadata) {
    csvSections.push('METADATA');
    csvSections.push('Property,Value');
    csvSections.push(`Analysis Timestamp,${new Date(data.report.metadata.analysisTimestamp).toISOString()}`);
    csvSections.push(`Optimization Method,${data.report.metadata.optimizationMethod}`);
    csvSections.push(`Convergence Iterations,${data.report.metadata.convergenceIterations}`);
    csvSections.push(`Export Timestamp,${data.timestamp}`);
  }

  const csvString = csvSections.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8' });
  downloadFile(blob, `${data.filename}.csv`);
}

/**
 * Export as Excel format (simplified version using CSV)
 */
export function exportAsExcel(data: ExportData): void {
  // For a full Excel export, you would use a library like xlsx
  // For now, we'll create a comprehensive CSV that Excel can open
  exportAsCSV(data);
}

/**
 * Export as HTML format with styling
 */
export function exportAsHTML(data: ExportData): void {
  const htmlContent = generateHTMLReport(data);
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  downloadFile(blob, `${data.filename}.html`);
}

/**
 * Export as PDF format (placeholder - would need PDF library)
 */
export function exportAsPDF(data: ExportData): void {
  // For PDF export, you would use a library like jsPDF or Puppeteer
  // For now, we'll export as HTML and suggest printing to PDF
  console.log('PDF export requires additional library. Exporting as HTML instead.');
  exportAsHTML(data);
}

/**
 * Generate comprehensive HTML report
 */
function generateHTMLReport(data: ExportData): string {
  const { report, options } = data;
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Plant Performance Analysis Report</title>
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
        .header .subtitle {
            color: #666;
            font-size: 1.2em;
            margin-top: 10px;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        .summary-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
        }
        .summary-card h3 {
            margin: 0 0 10px 0;
            font-size: 1.1em;
        }
        .summary-card .value {
            font-size: 2em;
            font-weight: bold;
            margin: 10px 0;
        }
        .summary-card .unit {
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
            margin-bottom: 20px;
        }
        .table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .table th {
            background-color: #2E75B6;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: 600;
        }
        .table td {
            padding: 10px 12px;
            border-bottom: 1px solid #ddd;
        }
        .table tr:nth-child(even) {
            background-color: #f9f9f9;
        }
        .table tr:hover {
            background-color: #f5f5f5;
        }
        .significance-high { color: #d32f2f; font-weight: bold; }
        .significance-medium { color: #f57c00; font-weight: bold; }
        .significance-low { color: #388e3c; }
        .significance-neutral { color: #666; }
        .positive { color: #388e3c; }
        .negative { color: #d32f2f; }
        .recommendations {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #2E75B6;
        }
        .recommendation {
            margin-bottom: 15px;
            padding: 15px;
            background-color: white;
            border-radius: 6px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .recommendation-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
        }
        .priority-high { background-color: #ffebee; color: #c62828; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; }
        .priority-medium { background-color: #fff3e0; color: #ef6c00; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; }
        .priority-low { background-color: #e8f5e8; color: #2e7d32; padding: 2px 8px; border-radius: 12px; font-size: 0.8em; }
        .metadata {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-top: 40px;
            border-top: 2px solid #e9ecef;
        }
        .metadata h3 {
            margin-top: 0;
            color: #495057;
        }
        .metadata-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
        }
        .metadata-item {
            padding: 10px;
            background-color: white;
            border-radius: 4px;
        }
        .metadata-label {
            font-weight: bold;
            color: #666;
            margin-bottom: 5px;
        }
        .metadata-value {
            color: #333;
        }
        @media print {
            body { background-color: white; }
            .container { box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Plant Performance Analysis Report</h1>
            <div class="subtitle">Baseline vs Optimized Performance Comparison</div>
            <div class="subtitle">Generated on ${new Date(data.timestamp).toLocaleDateString()}</div>
        </div>

        <div class="summary-grid">
            <div class="summary-card">
                <h3>Efficiency Improvement</h3>
                <div class="value">${report.summary.overallEfficiencyImprovement.toFixed(options.precision)}%</div>
                <div class="unit">percentage points</div>
            </div>
            <div class="summary-card">
                <h3>Heat Rate Reduction</h3>
                <div class="value">${report.summary.totalHeatRateReduction.toFixed(options.precision)}%</div>
                <div class="unit">reduction</div>
            </div>
            <div class="summary-card">
                <h3>Annual Fuel Savings</h3>
                <div class="value">${report.summary.annualFuelSavings.toFixed(options.precision)}</div>
                <div class="unit">tonnes/year</div>
            </div>
            <div class="summary-card">
                <h3>Annual Cost Savings</h3>
                <div class="value">$${formatNumber(report.summary.annualCostSavings, options.numberFormat)}</div>
                <div class="unit">per year</div>
            </div>
            <div class="summary-card">
                <h3>CO₂ Reduction</h3>
                <div class="value">${report.summary.annualCO2Reduction.toFixed(options.precision)}</div>
                <div class="unit">tonnes/year</div>
            </div>
            <div class="summary-card">
                <h3>Baseline Runtime</h3>
                <div class="value">${report.metadata.baselineResults?.plantRuntimeFormatted || 'N/A'}</div>
                <div class="unit">at capture</div>
            </div>
            <div class="summary-card">
                <h3>Optimized Runtime</h3>
                <div class="value">${report.metadata.optimizedResults?.plantRuntimeFormatted || 'N/A'}</div>
                <div class="unit">at capture</div>
            </div>
        </div>

        <div class="section">
            <h2>Performance Comparison</h2>
            ${generateTableHTML(report.tables.performanceComparison, 'performance')}
        </div>

        <div class="section">
            <h2>Economic Analysis</h2>
            ${generateTableHTML(report.tables.economicAnalysis, 'economic')}
        </div>

        <div class="section">
            <h2>Environmental Impact</h2>
            ${generateTableHTML(report.tables.environmentalImpact, 'environmental')}
        </div>

        <div class="section">
            <h2>Parameter Changes</h2>
            ${generateTableHTML(report.tables.parameterChanges, 'parameters')}
        </div>

        ${options.includeRecommendations && report.recommendations.length > 0 ? `
        <div class="section">
            <h2>Recommendations</h2>
            <div class="recommendations">
                ${report.recommendations.map(rec => `
                    <div class="recommendation">
                        <div class="recommendation-header">
                            <strong>${rec.action}</strong>
                            <span class="priority-${rec.priority.toLowerCase()}">${rec.priority.toUpperCase()}</span>
                        </div>
                        <div><strong>Category:</strong> ${rec.category}</div>
                        <div><strong>Expected Benefit:</strong> ${rec.expectedBenefit}</div>
                        <div><strong>Implementation Cost:</strong> ${rec.implementationCost}</div>
                    </div>
                `).join('')}
            </div>
        </div>
        ` : ''}

        ${options.includeMetadata ? `
        <div class="metadata">
            <h3>Analysis Metadata</h3>
            <div class="metadata-grid">
                <div class="metadata-item">
                    <div class="metadata-label">Analysis Timestamp</div>
                    <div class="metadata-value">${new Date(report.metadata.analysisTimestamp).toLocaleString()}</div>
                </div>
                <div class="metadata-item">
                    <div class="metadata-label">Optimization Method</div>
                    <div class="metadata-value">${report.metadata.optimizationMethod}</div>
                </div>
                <div class="metadata-item">
                    <div class="metadata-label">Convergence Iterations</div>
                    <div class="metadata-value">${report.metadata.convergenceIterations}</div>
                </div>
                <div class="metadata-item">
                    <div class="metadata-label">Export Timestamp</div>
                    <div class="metadata-value">${new Date(data.timestamp).toLocaleString()}</div>
                </div>
            </div>
        </div>
        ` : ''}
    </div>
</body>
</html>`;
}

/**
 * Generate HTML table from comparison data
 */
function generateTableHTML(table: ComparisonTable[], type: string): string {
  const tableHTML = `
    <table class="table">
        <thead>
            <tr>
                <th>Category</th>
                <th>Metric</th>
                <th>Unit</th>
                <th>Baseline</th>
                <th>Optimized</th>
                <th>Change</th>
                <th>Change %</th>
                <th>Significance</th>
            </tr>
        </thead>
        <tbody>
            ${table.map(row => `
                <tr>
                    <td>${row.category}</td>
                    <td>${row.metric}</td>
                    <td>${row.unit}</td>
                    <td>${row.baseline}</td>
                    <td>${row.optimized}</td>
                    <td class="${getChangeClass(row.change)}">${row.change}</td>
                    <td class="${getChangeClass(row.changePercent)}">${row.changePercent}</td>
                    <td class="significance-${row.significance.toLowerCase()}">${row.significance}</td>
                </tr>
            `).join('')}
        </tbody>
    </table>
  `;
  
  return tableHTML;
}

/**
 * Get CSS class for change values
 */
function getChangeClass(change: string | number): string {
  const changeStr = typeof change === 'string' ? change : change.toString();
  return changeStr.startsWith('+') || changeStr.startsWith('-') && !changeStr.startsWith('-0') 
    ? changeStr.startsWith('+') ? 'positive' : 'negative'
    : '';
}

/**
 * Format number based on locale
 */
function formatNumber(value: number, format: 'us' | 'eu'): string {
  if (format === 'us') {
    return value.toLocaleString('en-US');
  } else {
    return value.toLocaleString('de-DE');
  }
}

/**
 * Download file helper
 */
function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export utility functions for specific data types
 */

export function exportSimulationResults(
  results: SimulationResults,
  parameters: PlantParameters,
  format: 'json' | 'csv' = 'json'
): void {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `simulation-results-${timestamp}`;

  if (format === 'json') {
    const data = {
      timestamp,
      parameters,
      results,
    };
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    downloadFile(blob, `${filename}.json`);
  } else if (format === 'csv') {
    const csvRows = [
      'Simulation Results',
      'Timestamp,' + timestamp,
      '',
      'Parameters',
      'Parameter,Value,Unit',
      ...Object.entries(parameters).map(([key, value]) => 
        `${key},${value},${getParameterUnit(key as keyof PlantParameters)}`
      ),
      '',
      'Results',
      'Metric,Value,Unit',
      `Efficiency,${results.efficiency} %`,
      `Heat Rate,${results.heatRate} kJ/kWh`,
      `Power Output,${results.powerOutput} kW`,
      `Fuel Consumption,${results.fuelConsumption} kg/s`,
      '',
      'Temperatures',
      'Location,Temperature (°C)',
      `Boiler,${results.temperatures.boiler}`,
      `Steam,${results.temperatures.steam}`,
      `Condenser,${results.temperatures.condenser}`,
      `Cooling Water,${results.temperatures.coolingWater}`,
      `Exhaust Gas,${results.temperatures.exhaustGas}`,
      '',
      'Pressures',
      'Location,Pressure (bar)',
      `Boiler,${results.pressures.boiler}`,
      `Steam,${results.pressures.steam}`,
      `Turbine Exit,${results.pressures.turbineExit}`,
      `Condenser Vacuum,${results.pressures.condenserVacuum}`,
    ];

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    downloadFile(blob, `${filename}.csv`);
  }
}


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
