# Simulation Export System

A comprehensive export system for the turbine digital twin simulation that provides clean, reproducible, and human-readable exports of all simulation data.

## Features

- **Multiple Export Formats**: JSON, CSV, Excel (.xlsx), MATLAB (.mat/.m), PDF, PNG, SVG
- **Complete Data Coverage**: Metadata, configuration, raw signals, performance metrics, validation
- **Baseline vs Optimized Comparison**: Automatic comparison calculations and improvement metrics
- **Automated Plot Export**: Generate and export simulation plots in multiple formats
- **Validation & Error Handling**: Robust data validation and graceful error handling
- **Extensible Design**: Easy to add new formats and metrics

## Quick Start

### Basic Export

```typescript
import { SimulationExporter } from '@/lib/simulation/export/simulationExport';

const exporter = new SimulationExporter();

// Export baseline results
const result = await exporter.exportSimulation(
  { baseline: simulationResults },
  {
    formats: ['json', 'csv', 'excel'],
    filenamePrefix: 'baseline_run'
  }
);

console.log('Exported files:', result.exportedFiles);
```

### Optimization Comparison Export

```typescript
import { exportOptimization } from '@/lib/simulation/export/simulationExport';

// Export optimization results with comparison
const result = await exportOptimization(
  baselineResults,
  optimizedResults,
  baselineParameters,
  optimizedParameters,
  {
    formats: ['json', 'excel', 'pdf'],
    includePlots: true,
    filenamePrefix: 'optimization_comparison'
  }
);
```

### Quick Export (Convenience Function)

```typescript
import { quickExport } from '@/lib/simulation/export/simulationExport';

// Simple export with default settings
const result = await quickExport(simulationResults, {
  formats: ['json', 'csv']
});
```

## Export Data Structure

### Metadata
- Project identification (name, version, author)
- Timing information (export timestamp, simulation duration)
- Solver configuration (type, step size, mode)
- Scenario information (name, test case ID, operating mode)

### Model Configuration
- Plant model parameters
- Control strategy and optimization algorithm
- Constraints and parameter bounds
- Boundary conditions, load conditions, setpoints
- Assumed constants and their descriptions

### Raw Time-Series Data
For each signal:
- Signal name and description
- Values array with units
- Source block/subsystem information
- Sample rate information

Available signals include:
- Time vector
- Baseline/Optimized efficiency, power output, heat rate, fuel consumption
- Temperature profiles (boiler, steam, condenser, exhaust)
- Pressure profiles (steam, turbine exit, condenser vacuum)
- Component states (boiler, turbine, pump, condenser)

### Performance Metrics
- Efficiency metrics (average, peak, minimum)
- Heat rate metrics (current, min, max)
- Power and fuel metrics
- Dynamic response characteristics
- Economic metrics (cost, revenue, profit)

### Comparison Metrics
When both baseline and optimized results are provided:
- Baseline vs optimized values
- Absolute and percentage differences
- Improvement classification (positive/negative/neutral)

### Validation Data
- Theoretical vs simulated values
- Error calculations
- Sensitivity analysis results
- Model accuracy metrics
- Validation pass/fail status

## Export Formats

### JSON
Complete structured data with all metadata and nested objects. Ideal for:
- Machine-readable storage
- API integration
- Data processing pipelines

### CSV
Tabular format with separate files for:
- Metadata
- Raw signals (time-series data)
- Performance metrics
- Comparison results

Ideal for:
- Excel analysis
- Statistical software
- Quick data inspection

### Excel (.xlsx)
Multi-sheet workbook with organized data:
- Metadata sheet
- Configuration sheet
- Raw Signals sheet
- Baseline Results sheet
- Optimized Results sheet
- Comparison sheet
- Validation sheet
- Summary sheet

Ideal for:
- Management reports
- Stakeholder presentations
- Detailed analysis

### MATLAB (.m)
MATLAB script that loads all data into workspace variables. Includes:
- Data loading commands
- Plot generation code
- Comparison visualization

Ideal for:
- MATLAB/Simulink integration
- Engineering analysis
- Academic research

### PDF
Text-based summary report with:
- Executive summary
- Key results and metrics
- Comparison tables
- Notes and warnings

Ideal for:
- Documentation
- Regulatory compliance
- Archive purposes

### PNG/SVG
Plot exports in raster (PNG) or vector (SVG) format. Includes:
- Time response plots
- Comparison charts
- Performance trend plots

Ideal for:
- Presentations
- Reports
- Web display

## Configuration Options

```typescript
interface ExportOptions {
  formats: ('csv' | 'excel' | 'json' | 'mat' | 'pdf' | 'png' | 'svg')[];
  outputDirectory?: string;        // Default: './simulation_exports'
  filenamePrefix?: string;         // Default: 'simulation_export'
  includePlots?: boolean;          // Default: true
  includeRawData?: boolean;        // Default: true
  includeValidation?: boolean;    // Default: true
  overwrite?: boolean;             // Default: false
  version?: string;                // Default: '1.0.0'
}
```

## Usage Examples

### Example 1: Basic Baseline Export

```typescript
import { SimulationExporter } from '@/lib/simulation/export/simulationExport';

// After running a baseline simulation
const exporter = new SimulationExporter();

const result = await exporter.exportSimulation(
  { 
    baseline: simulationResults,
    baselineParams: currentParameters,
    history: simulationHistory 
  },
  {
    formats: ['json', 'csv'],
    filenamePrefix: 'baseline_steady_state',
    includePlots: false
  }
);

if (result.success) {
  console.log('Export completed successfully');
  console.log('Files created:', result.exportedFiles);
} else {
  console.error('Export failed:', result.errors);
}
```

### Example 2: Complete Optimization Export

```typescript
import { exportOptimization } from '@/lib/simulation/export/simulationExport';

// After running optimization
const result = await exportOptimization(
  baselineResults,
  optimizedResults,
  baselineParameters,
  optimizedParameters,
  {
    formats: ['json', 'excel', 'pdf', 'mat'],
    includePlots: true,
    includeValidation: true,
    filenamePrefix: 'genetic_algorithm_optimization',
    version: '2.1.0'
  }
);

// Handle results
if (result.success) {
  // Files are automatically downloaded to user's device
  result.exportedFiles.forEach(file => {
    console.log(`Created: ${file}`);
  });
}
```

### Example 3: Custom Export with Error Handling

```typescript
import { SimulationExporter, ExportOptions } from '@/lib/simulation/export/simulationExport';

const exporter = new SimulationExporter();

const options: ExportOptions = {
  formats: ['excel', 'json'],
  outputDirectory: './exports',
  filenamePrefix: 'custom_analysis',
  includePlots: true,
  includeRawData: true,
  includeValidation: false,  // Skip validation for faster export
  overwrite: true,
  version: '1.2.3'
};

try {
  const result = await exporter.exportSimulation(
    {
      baseline: baselineResults,
      optimized: optimizedResults,
      history: fullHistory,
      optimizationResult: optimizationData
    },
    options
  );

  if (result.success) {
    console.log(`Successfully exported ${result.exportedFiles.length} files`);
    
    // Log specific file types
    const excelFiles = result.exportedFiles.filter(f => f.endsWith('.xlsx'));
    const jsonFiles = result.exportedFiles.filter(f => f.endsWith('.json'));
    
    console.log(`Excel files: ${excelFiles.join(', ')}`);
    console.log(`JSON files: ${jsonFiles.join(', ')}`);
  } else {
    console.error('Export completed with errors:');
    result.errors?.forEach(error => console.error(`- ${error}`));
  }
} catch (error) {
  console.error('Export failed completely:', error);
}
```

### Example 4: Integration with React Component

```typescript
import React, { useState } from 'react';
import { SimulationExporter } from '@/lib/simulation/export/simulationExport';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ExportButtonProps {
  baselineResults?: SimulationResults;
  optimizedResults?: SimulationResults;
  baselineParams?: PlantParameters;
  optimizedParams?: PlantParameters;
  history?: SimulationHistoryPoint[];
}

export function ExportButton({ 
  baselineResults, 
  optimizedResults, 
  baselineParams, 
  optimizedParams, 
  history 
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<string>('excel');
  const [exportStatus, setExportStatus] = useState<string>('');

  const handleExport = async () => {
    setIsExporting(true);
    setExportStatus('Starting export...');

    try {
      const exporter = new SimulationExporter();
      
      const result = await exporter.exportSimulation(
        {
          baseline: baselineResults,
          optimized: optimizedResults,
          baselineParams,
          optimizedParams,
          history
        },
        {
          formats: [selectedFormat as any],
          includePlots: true,
          filenamePrefix: `simulation_${new Date().toISOString().split('T')[0]}`
        }
      );

      if (result.success) {
        setExportStatus(`Export completed! Files: ${result.exportedFiles.join(', ')}`);
      } else {
        setExportStatus(`Export failed: ${result.errors?.join(', ')}`);
      }
    } catch (error) {
      setExportStatus(`Export error: ${error}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Select value={selectedFormat} onValueChange={setSelectedFormat}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="json">JSON</SelectItem>
            <SelectItem value="csv">CSV</SelectItem>
            <SelectItem value="excel">Excel</SelectItem>
            <SelectItem value="mat">MATLAB</SelectItem>
            <SelectItem value="pdf">PDF</SelectItem>
          </SelectContent>
        </Select>
        
        <Button 
          onClick={handleExport} 
          disabled={isExporting || (!baselineResults && !optimizedResults)}
        >
          {isExporting ? 'Exporting...' : 'Export Results'}
        </Button>
      </div>
      
      {exportStatus && (
        <div className="text-sm text-muted-foreground">
          {exportStatus}
        </div>
      )}
    </div>
  );
}
```

## File Naming Convention

Exported files follow this naming pattern:
```
{prefix}_{timestamp}.{extension}
```

Examples:
- `simulation_export_2024-01-15T14-30-25-123Z.json`
- `baseline_run_2024-01-15T14-30-25-123Z.xlsx`
- `optimization_comparison_2024-01-15T14-30-25-123Z.csv`

## Error Handling

The export system includes comprehensive error handling:

### Validation Errors
- Missing required data fields
- Invalid data types
- Inconsistent data lengths

### Export Errors
- File system permissions
- Insufficient disk space
- Network issues (for cloud storage)

### Graceful Degradation
- Partial exports when some formats fail
- Warning messages for non-critical issues
- Detailed error reporting for debugging

## Performance Considerations

- **Large Datasets**: For time-series data with >10,000 points, consider using CSV or MATLAB format
- **Memory Usage**: JSON format stores everything in memory; use streaming for very large exports
- **Browser Limitations**: File size limits apply to browser-based downloads
- **Async Operations**: All export operations are asynchronous and non-blocking

## Extension Points

### Adding New Formats

```typescript
private async exportToCustomFormat(data: ExportData, prefix: string, timestamp: string): Promise<string[]> {
  // Implement custom format logic
  const filename = `${prefix}_${timestamp}.custom`;
  // ... format-specific implementation
  return [filename];
}
```

### Custom Metrics

```typescript
private calculateCustomMetrics(results: SimulationResults): CustomMetrics {
  return {
    // Custom metric calculations
  };
}
```

### Custom Validation

```typescript
private performCustomValidation(data: ExportData): ValidationResult {
  // Custom validation logic
  return {
    isValid: true,
    issues: []
  };
}
```

## Dependencies

- `file-saver`: For client-side file downloads
- `xlsx`: For Excel file generation
- Browser APIs: Blob, URL.createObjectURL for file handling

## Troubleshooting

### Common Issues

1. **Export fails with "Missing metadata" error**
   - Ensure all required fields are present in simulation results
   - Check that SimulationResults interface is properly implemented

2. **Excel file doesn't open**
   - Verify XLSX library is properly installed
   - Check for special characters in data that might corrupt the file

3. **Large exports timeout**
   - Consider reducing data size or using streaming
   - Increase timeout settings if applicable

4. **MATLAB script has syntax errors**
   - Check for special characters in signal names
   - Verify data types are compatible with MATLAB

### Debug Mode

Enable debug logging by setting:
```typescript
const exporter = new SimulationExporter();
exporter.setDebugMode(true);  // If implemented
```

## Best Practices

1. **Use descriptive filenames** that include scenario and date
2. **Include version information** for reproducibility
3. **Validate data before export** to catch issues early
4. **Use appropriate formats** for the intended audience
5. **Document custom metrics** for future reference
6. **Test exports regularly** to ensure compatibility
7. **Handle errors gracefully** in user interfaces
8. **Consider file size** when choosing export formats

## Support

For issues, questions, or contributions:
1. Check this documentation first
2. Review the source code comments
3. Create an issue in the project repository
4. Provide example data that reproduces the issue
