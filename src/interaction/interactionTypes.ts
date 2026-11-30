export type InteractionDeviceId =
  | 'boiler'
  | 'steam-engine'
  | 'conveyor'
  | 'main-gear';

export type DeviceId = InteractionDeviceId;

export type DeviceControlSource = 'ui' | 'keyboard' | 'hardware';

/** Read-only logical state shared by the UI, animator and future hardware input. */
export interface DeviceStateSnapshot {
  readonly boilerValveOpen: boolean;
  readonly engineRunning: boolean;
  readonly conveyorRunning: boolean;
}

export interface BoilerValveIntent {
  readonly kind: 'boiler-valve';
  readonly open: boolean;
  readonly source: DeviceControlSource;
}

export interface EngineIntent {
  readonly kind: 'engine';
  readonly running: boolean;
  readonly source: DeviceControlSource;
}

export interface ConveyorIntent {
  readonly kind: 'conveyor';
  readonly running: boolean;
  readonly source: DeviceControlSource;
}

/** Commands accepted from the panel, keyboard or a future hardware adapter. */
export type DeviceCommand = BoilerValveIntent | EngineIntent | ConveyorIntent;

export interface BoilerValveChange extends BoilerValveIntent {
  readonly current: DeviceStateSnapshot;
}

export interface EngineChange extends EngineIntent {
  readonly current: DeviceStateSnapshot;
}

export interface ConveyorChange extends ConveyorIntent {
  readonly current: DeviceStateSnapshot;
}

export type DeviceChange = BoilerValveChange | EngineChange | ConveyorChange;

export type DeviceStatusTone =
  | 'running'
  | 'transition'
  | 'warning'
  | 'danger'
  | 'relief'
  | 'stopped';

export interface BoilerTelemetry {
  readonly pressureMPa: number;
  readonly pressureRatio: number;
  readonly manualValveOpen: boolean;
  readonly autoReliefActive: boolean;
  readonly effectiveReliefOpen: boolean;
  readonly overPressure: boolean;
}

export interface EngineTelemetry {
  readonly running: boolean;
  readonly drive: number;
  readonly rpm: number;
}

export interface ConveyorTelemetry {
  readonly running: boolean;
  readonly drive: number;
  readonly beltSpeed: number;
}

export interface GearTelemetry {
  readonly engineDrive: number;
  readonly mainRpm: number;
  readonly mediumRpm: number;
  readonly ratio: number;
}

export interface DeviceTelemetry {
  readonly boiler: BoilerTelemetry;
  readonly engine: EngineTelemetry;
  readonly conveyor: ConveyorTelemetry;
  readonly gear: GearTelemetry;
}

/** Static exhibition data plus the physical interaction anchor for a device. */
export interface DeviceDefinition {
  readonly id: InteractionDeviceId;
  readonly anchor: { readonly x: number; readonly y: number; readonly z: number };
  readonly triggerRadius: number;
  readonly verticalTolerance: number;
  readonly priority: number;
  readonly promptLabel: string;
  readonly dossierNo: string;
  readonly name: string;
  readonly shortName: string;
  readonly typeLabel: string;
  readonly history: string;
  readonly principle: string;
  readonly historyTopicIds: readonly string[];
}

export interface DevicePanelMetric {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
  readonly ratio?: number;
  readonly tone?: DeviceStatusTone;
}

export interface DevicePanelActions {
  readonly primary?: () => void;
  readonly close: () => void;
  readonly openTopic?: (topicId: string) => void;
  readonly getTopicLabel?: (topicId: string) => string;
}

export interface InteractionInputCommand {
  interact: boolean;
  cancel: boolean;
  history: boolean;
}
