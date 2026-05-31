/**
 * Centralized Simulation Manager
 * 
 * SINGLE SOURCE OF TRUTH for all plant simulation data
 * All components, metrics, parameters, and visualizations MUST flow through this manager
 * 
 * Design Principles:
 * 1. One source of truth - simulation engine only
 * 2. Immutable state updates - no side effects
 * 3. Reactive data flow - changes propagate automatically
 * 4. Type safety - single source for all interfaces
 */

import { PlantParameters, SimulationResults } from './types';
import { simulatePlant } from './simulationEngine';
import { DEFAULT_PARAMETERS } from '@/lib/constants';

// ---------------------------------------------------------------------------
// CENTRAL STATE INTERFACE
// ---------------------------------------------------------------------------

export interface CentralizedSimulationState {
  // Core simulation data (single source of truth)
  parameters: PlantParameters;
  results: SimulationResults | null;
  
  // Plant control state
  isPlantRunning: boolean;
  isPaused: boolean;
  
  // Simulation metadata
  timestamp: number;
  generation: number; // Increment on each simulation run
  
  // Runtime tracking
  plantStartTime: number | null; // When plant was started
  totalRuntime: number; // Total runtime in seconds
  currentSessionRuntime: number; // Current session runtime in seconds
  
  // History for trends and analysis
  history: SimulationHistoryPoint[];
  
  // Derived computed properties (read-only)
  get isHealthy(): boolean;
  get powerOutputMW(): number;
  get efficiencyPercent(): number;
  get heatRateValue(): number;
  get isOptimizing(): boolean;
  get plantRuntime(): string; // Formatted runtime string
  get plantRuntimeSeconds(): number; // Total runtime in seconds
}

export interface SimulationHistoryPoint {
  timestamp: number;
  efficiency: number;
  heatRate: number;
  powerOutput: number;
  fuelConsumption: number;
}

// ---------------------------------------------------------------------------
// EVENT SYSTEM
// ---------------------------------------------------------------------------

export type SimulationEventType = 
  | 'parameters_changed'
  | 'simulation_completed'
  | 'plant_started'
  | 'plant_stopped'
  | 'plant_paused'
  | 'plant_resumed'
  | 'error_occurred';

export interface SimulationEvent {
  type: SimulationEventType;
  timestamp: number;
  payload: any;
  state: CentralizedSimulationState;
}

export type EventListener = (event: SimulationEvent) => void;

// ---------------------------------------------------------------------------
// CENTRALIZED MANAGER
// ---------------------------------------------------------------------------

export class CentralizedSimulationManager {
  private state: CentralizedSimulationState;
  private listeners: Map<SimulationEventType, EventListener[]> = new Map();
  private simulationInterval: NodeJS.Timeout | null = null;
  private runtimeUpdateInterval: NodeJS.Timeout | null = null;
  private generation: number = 0;

  constructor() {
    this.state = this.createInitialState();
    this.initializeEventListeners();
  }

  // ---------------------------------------------------------------------------
  // STATE ACCESSORS (READ-ONLY)
  // ---------------------------------------------------------------------------

  public getState(): CentralizedSimulationState {
    return { ...this.state };
  }

  public getParameters(): PlantParameters {
    return { ...this.state.parameters };
  }

  public getResults(): SimulationResults | null {
    return this.state.results ? { ...this.state.results } : null;
  }

  public isPlantRunning(): boolean {
    return this.state.isPlantRunning;
  }

  public isPlantPaused(): boolean {
    return this.state.isPaused;
  }

  // ---------------------------------------------------------------------------
  // STATE MUTATIONS (CONTROLLED)
  // ---------------------------------------------------------------------------

  /**
   * Update plant parameters and trigger simulation if plant is running
   * This is the ONLY way parameters should be updated
   */
  public updateParameters(newParams: Partial<PlantParameters>): void {
    const oldParams = { ...this.state.parameters };
    const newParameters = { ...this.state.parameters, ...newParams };
    
    this.state.parameters = newParameters;
    this.state.timestamp = Date.now();
    
    // Emit parameters changed event
    this.emitEvent('parameters_changed', {
      oldParams,
      newParams,
      changedKeys: Object.keys(newParams) as (keyof PlantParameters)[]
    });

    // Run simulation if plant is running and not paused
    if (this.state.isPlantRunning && !this.state.isPaused) {
      this.runSimulation();
    }
  }

  /**
   * Update a single parameter
   */
  public updateParameter(key: keyof PlantParameters, value: number): void {
    this.updateParameters({ [key]: value });
  }

  /**
   * Reset parameters to defaults
   */
  public resetParameters(): void {
    this.updateParameters(DEFAULT_PARAMETERS);
  }

  // ---------------------------------------------------------------------------
  // PLANT CONTROL
  // ---------------------------------------------------------------------------

  /**
   * Start the plant and begin continuous simulation
   */
  public startPlant(): void {
    if (this.state.isPlantRunning) return;

    this.state.isPlantRunning = true;
    this.state.isPaused = false;
    this.state.timestamp = Date.now();

    this.startRuntimeTracking();
    this.emitEvent('plant_started', {});
    this.startContinuousSimulation();
  }

  /**
   * Stop the plant and halt all simulation
   */
  public stopPlant(): void {
    if (!this.state.isPlantRunning) return;

    this.state.isPlantRunning = false;
    this.state.isPaused = false;
    this.state.timestamp = Date.now();

    this.stopRuntimeTracking();
    this.stopContinuousSimulation();
    this.emitEvent('plant_stopped', {});
  }

  /**
   * Emergency shutdown - immediate stop with parameter reset
   */
  public emergencyShutdown(): void {
    this.stopPlant();
    this.resetParameters();
    this.state.results = null;
    this.state.history = [];
    this.emitEvent('plant_stopped', { emergency: true });
  }

  /**
   * Pause simulation (keep plant running but stop updates)
   */
  public pausePlant(): void {
    if (!this.state.isPlantRunning || this.state.isPaused) return;

    this.state.isPaused = true;
    this.state.timestamp = Date.now();
    this.stopContinuousSimulation();
    this.emitEvent('plant_paused', {});
  }

  /**
   * Resume simulation
   */
  public resumePlant(): void {
    if (!this.state.isPlantRunning || !this.state.isPaused) return;

    this.state.isPaused = false;
    this.state.timestamp = Date.now();
    this.emitEvent('plant_resumed', {});
    this.startContinuousSimulation();
  }

  // ---------------------------------------------------------------------------
  // SIMULATION EXECUTION
  // ---------------------------------------------------------------------------

  /**
   * Run a single simulation cycle
   * This is the ONLY place simulatePlant should be called
   */
  public runSimulation(): SimulationResults {
    try {
      this.generation++;
      
      // Run simulation with current parameters and runtime information
      const results = simulatePlant(
        this.state.parameters, 
        this.state.totalRuntime, 
        this.state.plantRuntime
      );
      
      // Update state with new results
      this.state.results = results;
      this.state.generation = this.generation;
      this.state.timestamp = Date.now();
      
      // Add to history
      this.addToHistory(results);
      
      // Emit completion event
      this.emitEvent('simulation_completed', {
        generation: this.generation,
        results
      });
      
      return results;
    } catch (error) {
      console.error('Simulation error:', error);
      this.emitEvent('error_occurred', { error });
      throw error;
    }
  }

  /**
   * Run simulation manually (even if plant is stopped)
   */
  public runSimulationManual(): SimulationResults {
    return this.runSimulation();
  }

  // ---------------------------------------------------------------------------
  // CONTINUOUS SIMULATION
  // ---------------------------------------------------------------------------

  private startContinuousSimulation(): void {
    // Clear any existing interval
    this.stopContinuousSimulation();
    
    // Start simulation every 500ms
    this.simulationInterval = setInterval(() => {
      if (this.state.isPlantRunning && !this.state.isPaused) {
        this.runSimulation();
      }
    }, 500);
  }

  private stopContinuousSimulation(): void {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
  }

  // ---------------------------------------------------------------------------
  // HISTORY MANAGEMENT
  // ---------------------------------------------------------------------------

  private addToHistory(results: SimulationResults): void {
    const historyPoint: SimulationHistoryPoint = {
      timestamp: Date.now(),
      efficiency: results.efficiency,
      heatRate: results.heatRate,
      powerOutput: results.powerOutput,
      fuelConsumption: results.fuelConsumption
    };

    // Keep only last 1000 points
    this.state.history = [...this.state.history, historyPoint].slice(-1000);
  }

  public getHistory(): SimulationHistoryPoint[] {
    return [...this.state.history];
  }

  public clearHistory(): void {
    this.state.history = [];
  }

  // ---------------------------------------------------------------------------
  // EVENT SYSTEM
  // ---------------------------------------------------------------------------

  public addEventListener(eventType: SimulationEventType, listener: EventListener): void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType)!.push(listener);
  }

  public removeEventListener(eventType: SimulationEventType, listener: EventListener): void {
    const eventListeners = this.listeners.get(eventType);
    if (eventListeners) {
      const index = eventListeners.indexOf(listener);
      if (index > -1) {
        eventListeners.splice(index, 1);
        console.log(`Removed event listener for ${eventType}`);
      }
    }
  }

  private emitEvent(type: SimulationEventType, payload: any): void {
    const event: SimulationEvent = {
      type,
      timestamp: Date.now(),
      payload,
      state: this.getState()
    };

    const listeners = this.listeners.get(type);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(event);
        } catch (error) {
          console.error(`Error in event listener for ${type}:`, error);
        }
      });
    }
  }

  private initializeEventListeners(): void {
    // Initialize all event type arrays
    const eventTypes: SimulationEventType[] = [
      'parameters_changed',
      'simulation_completed',
      'plant_started',
      'plant_stopped',
      'plant_paused',
      'plant_resumed',
      'error_occurred'
    ];

    eventTypes.forEach(type => {
      this.listeners.set(type, []);
    });
  }

  // ---------------------------------------------------------------------------
  // UTILITY METHODS
  // ---------------------------------------------------------------------------

  private createInitialState(): CentralizedSimulationState {
    const state: CentralizedSimulationState = {
      parameters: { ...DEFAULT_PARAMETERS },
      results: null,
      isPlantRunning: false,
      isPaused: false,
      timestamp: Date.now(),
      generation: 0,
      
      // Runtime tracking
      plantStartTime: null,
      totalRuntime: 0,
      currentSessionRuntime: 0,
      
      history: [],
      
      // Computed properties
      get isHealthy() {
        return this.results !== null && 
               this.results.efficiency > 10 && 
               this.results.powerOutput > 0;
      },
      get powerOutputMW() {
        return this.results ? this.results.powerOutput / 1000 : 0;
      },
      get efficiencyPercent() {
        return this.results ? this.results.efficiency : 0;
      },
      get heatRateValue() {
        return this.results ? this.results.heatRate : 0;
      },
      get isOptimizing() {
        return false; // Will be connected to optimization manager
      },
      get plantRuntime() {
        const seconds = this.totalRuntime;
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        
        if (hours > 0) {
          return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
          return `${minutes}m ${secs}s`;
        } else {
          return `${secs}s`;
        }
      },
      get plantRuntimeSeconds() {
        return this.totalRuntime;
      }
    };

    return state;
  }

  // ---------------------------------------------------------------------------
  // RUNTIME TRACKING
  // ---------------------------------------------------------------------------

  private formatRuntime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  private startRuntimeTracking(): void {
    // Clear any existing runtime interval
    this.stopRuntimeTracking();
    
    // Start time for this session
    this.state.plantStartTime = Date.now();
    this.state.currentSessionRuntime = 0;
    
    // Update runtime every second
    this.runtimeUpdateInterval = setInterval(() => {
      if (this.state.isPlantRunning && this.state.plantStartTime) {
        const now = Date.now();
        const sessionTime = Math.floor((now - this.state.plantStartTime) / 1000);
        this.state.currentSessionRuntime = sessionTime;
        this.state.totalRuntime = sessionTime; // For now, total = current session
      }
    }, 1000);
  }

  private stopRuntimeTracking(): void {
    if (this.runtimeUpdateInterval) {
      clearInterval(this.runtimeUpdateInterval);
      this.runtimeUpdateInterval = null;
    }
    this.state.plantStartTime = null;
    this.state.currentSessionRuntime = 0;
  }

  // ---------------------------------------------------------------------------
  // CLEANUP
  // ---------------------------------------------------------------------------

  public destroy(): void {
    this.stopContinuousSimulation();
    this.stopRuntimeTracking();
    this.listeners.clear();
  }
}

// ---------------------------------------------------------------------------
// GLOBAL INSTANCE
// ---------------------------------------------------------------------------

// Single global instance for the entire application
export const simulationManager = new CentralizedSimulationManager();

// ---------------------------------------------------------------------------
// REACT HOOK INTEGRATION
// ---------------------------------------------------------------------------

import { useEffect, useState, useCallback } from 'react';

/**
 * React hook for accessing centralized simulation state
 * This is the ONLY way components should access simulation data
 */
export function useCentralizedSimulation() {
  const [state, setState] = useState<CentralizedSimulationState>(simulationManager.getState());

  // Subscribe to state changes
  useEffect(() => {
    const updateState = () => {
      const newState = simulationManager.getState();
      setState(newState);
    };
    
    // Listen to all relevant events
    const eventTypes: SimulationEventType[] = [
      'parameters_changed',
      'simulation_completed',
      'plant_started',
      'plant_stopped',
      'plant_paused',
      'plant_resumed',
      'error_occurred'
    ];

    eventTypes.forEach(type => {
      simulationManager.addEventListener(type, updateState);
    });

    return () => {
      eventTypes.forEach(type => {
        simulationManager.removeEventListener(type, updateState);
      });
    };
  }, []);

  // Action wrappers
  const updateParameters = useCallback((params: Partial<PlantParameters>) => {
    simulationManager.updateParameters(params);
  }, []);

  const updateParameter = useCallback((key: keyof PlantParameters, value: number) => {
    simulationManager.updateParameter(key, value);
  }, []);

  const resetParameters = useCallback(() => {
    simulationManager.resetParameters();
  }, []);

  const startPlant = useCallback(() => {
    simulationManager.startPlant();
  }, []);

  const stopPlant = useCallback(() => {
    simulationManager.stopPlant();
  }, []);

  const emergencyShutdown = useCallback(() => {
    simulationManager.emergencyShutdown();
  }, []);

  const pausePlant = useCallback(() => {
    simulationManager.pausePlant();
  }, []);

  const resumePlant = useCallback(() => {
    simulationManager.resumePlant();
  }, []);

  const runSimulation = useCallback(() => {
    return simulationManager.runSimulationManual();
  }, []);

  return {
    // State
    ...state,
    
    // Actions
    updateParameters,
    updateParameter,
    resetParameters,
    startPlant,
    stopPlant,
    emergencyShutdown,
    pausePlant,
    resumePlant,
    runSimulation,
    
    // Manager access (for advanced usage)
    manager: simulationManager
  };
}
