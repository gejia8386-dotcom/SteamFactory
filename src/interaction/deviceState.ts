import type {
  DeviceChange,
  DeviceCommand,
  DeviceControlSource,
  DeviceStateSnapshot,
} from './interactionTypes';

type DeviceStateListener = (change: DeviceChange) => void;

const INITIAL_STATE: DeviceStateSnapshot = {
  boilerValveOpen: false,
  engineRunning: true,
  conveyorRunning: true,
};

/**
 * Single source of truth for logical equipment states. No Three.js or DOM
 * references live here; the factory animator and HTML panel both read this
 * state through separate adapters.
 */
export class DeviceStateStore {
  private state: DeviceStateSnapshot = INITIAL_STATE;
  private readonly listeners = new Set<DeviceStateListener>();

  get snapshot(): DeviceStateSnapshot {
    return this.state;
  }

  subscribe(listener: DeviceStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setBoilerValveOpen(
    open: boolean,
    source: DeviceControlSource = 'ui',
  ): boolean {
    if (this.state.boilerValveOpen === open) {
      return false;
    }
    this.state = { ...this.state, boilerValveOpen: open };
    this.emit({ kind: 'boiler-valve', open, source, current: this.state });
    return true;
  }

  toggleBoilerValve(source: DeviceControlSource = 'ui'): boolean {
    return this.setBoilerValveOpen(!this.state.boilerValveOpen, source);
  }

  setEngineRunning(
    running: boolean,
    source: DeviceControlSource = 'ui',
  ): boolean {
    if (this.state.engineRunning === running) {
      return false;
    }
    this.state = { ...this.state, engineRunning: running };
    this.emit({ kind: 'engine', running, source, current: this.state });
    return true;
  }

  toggleEngineRunning(source: DeviceControlSource = 'ui'): boolean {
    return this.setEngineRunning(!this.state.engineRunning, source);
  }

  setConveyorRunning(
    running: boolean,
    source: DeviceControlSource = 'ui',
  ): boolean {
    if (this.state.conveyorRunning === running) {
      return false;
    }
    this.state = { ...this.state, conveyorRunning: running };
    this.emit({ kind: 'conveyor', running, source, current: this.state });
    return true;
  }

  toggleConveyorRunning(source: DeviceControlSource = 'ui'): boolean {
    return this.setConveyorRunning(!this.state.conveyorRunning, source);
  }

  /** Entry point reserved for future hardware adapters. */
  dispatch(command: DeviceCommand): boolean {
    switch (command.kind) {
      case 'boiler-valve':
        return this.setBoilerValveOpen(command.open, command.source);
      case 'engine':
        return this.setEngineRunning(command.running, command.source);
      case 'conveyor':
        return this.setConveyorRunning(command.running, command.source);
    }
  }

  dispose(): void {
    this.listeners.clear();
  }

  private emit(change: DeviceChange): void {
    for (const listener of this.listeners) {
      listener(change);
    }
  }
}
