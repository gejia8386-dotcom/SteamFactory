import * as THREE from 'three';
import type { DeviceStateStore } from '../interaction/deviceState';
import type {
  BoilerTelemetry,
  ConveyorTelemetry,
  DeviceTelemetry,
  EngineTelemetry,
  GearTelemetry,
} from '../interaction/interactionTypes';
import type { CoalSystemHandle } from './conveyor';
import type { MachineryHandle } from './machinery';
import type { SteamEffectsHandle } from './steam';

/** 锅炉压力闭环参数：与面板数字、压力表指针、安全阀粒子共用同一压力值。 */
const PRESSURE_GAUGE_MAX = 1.2;
const PRESSURE_INITIAL = 0.76;
const PRESSURE_HARD_MIN = 0.05;
const PRESSURE_HARD_MAX = 1.05;
const PRESSURE_OVER_THRESHOLD = 0.95;
const PRESSURE_AUTO_START = 1.05;
const PRESSURE_AUTO_STOP = 0.9;
const PRESSURE_MANUAL_OPEN_TARGET = 0.3;
const PRESSURE_AUTO_RELIEF_TARGET = 0.76;
/** 关闭安全阀时目标高于硬上限，让保护逻辑真实介入而不是“永远到不了”。 */
const PRESSURE_CLOSED_TARGET = 1.1;
const PRESSURE_RISE_LAMBDA = 0.22;
const PRESSURE_FALL_LAMBDA = 0.92;

const ENGINE_RAMP_LAMBDA = 3.2;
const CONVEYOR_RAMP_LAMBDA = 2.2;
const DRIVE_STOP_EPSILON = 0.005;

const FLYWHEEL_RPM = 10.5;
const MAIN_GEAR_RPM = 2.9;
const MEDIUM_GEAR_RPM = 4.3;
const CONVEYOR_SPEED = 1.0;
const GEAR_RATIO = 1.5;

export interface FactoryDeviceAnimatorOptions {
  readonly state: DeviceStateStore;
  readonly gearWheel: THREE.Object3D;
  readonly pressureNeedle: THREE.Object3D;
  readonly machinery: MachineryHandle;
  readonly coalSystem: CoalSystemHandle;
  readonly steam: SteamEffectsHandle;
}

export interface DeviceAnimationDebugState {
  pressureMPa: number;
  pressureRatio: number;
  autoReliefActive: boolean;
  manualValveOpen: boolean;
  effectiveReliefOpen: boolean;
  engineDrive: number;
  conveyorDrive: number;
  mainGearAngle: number;
  pressureNeedleAngle: number;
  safetyValveRateScale: number;
  pipeVentRateScale: number;
  machinery: ReturnType<MachineryHandle['getDebugState']>;
  conveyor: ReturnType<CoalSystemHandle['getDebugState']>;
}

/**
 * 工厂设备动画驱动器。
 *
 * 逻辑状态来自 DeviceStateStore；这里负责平滑压力、驱动值和机械相位，
 * 再统一写入 Three.js 对象或蒸汽粒子。UI 从不直接修改这些对象。
 */
export class FactoryDeviceAnimator {
  private readonly state: DeviceStateStore;
  private readonly gearWheel: THREE.Object3D;
  private readonly pressureNeedle: THREE.Object3D;
  private readonly machinery: MachineryHandle;
  private readonly coalSystem: CoalSystemHandle;
  private readonly steam: SteamEffectsHandle;
  private readonly unsubscribe: () => void;

  private pressure: number;
  private autoReliefLatched = false;
  private engineTarget: number;
  private engineDrive: number;
  private conveyorTarget: number;
  private conveyorDrive: number;
  private mainGearAngle: number;
  private disposed = false;

  constructor(options: FactoryDeviceAnimatorOptions) {
    this.state = options.state;
    this.gearWheel = options.gearWheel;
    this.pressureNeedle = options.pressureNeedle;
    this.machinery = options.machinery;
    this.coalSystem = options.coalSystem;
    this.steam = options.steam;

    const snapshot = this.state.snapshot;
    this.pressure = THREE.MathUtils.clamp(
      PRESSURE_INITIAL,
      PRESSURE_HARD_MIN,
      PRESSURE_HARD_MAX,
    );
    this.engineTarget = snapshot.engineRunning ? 1 : 0;
    this.engineDrive = this.engineTarget;
    this.conveyorTarget = snapshot.conveyorRunning ? 1 : 0;
    this.conveyorDrive = this.conveyorTarget;
    this.mainGearAngle = this.gearWheel.rotation.z;

    this.unsubscribe = this.state.subscribe((change) => {
      if (change.kind === 'engine') {
        this.engineTarget = change.current.engineRunning ? 1 : 0;
      } else if (change.kind === 'conveyor') {
        this.conveyorTarget = change.current.conveyorRunning ? 1 : 0;
      }
    });

    this.applyPressureTargets();
    this.applyMotionState(0, 0);
  }

  update(delta: number, elapsed: number): void {
    if (this.disposed) {
      return;
    }

    this.engineDrive = approachDrive(
      this.engineDrive,
      this.engineTarget,
      ENGINE_RAMP_LAMBDA,
      delta,
    );
    this.conveyorDrive = approachDrive(
      this.conveyorDrive,
      this.conveyorTarget,
      CONVEYOR_RAMP_LAMBDA,
      delta,
    );

    this.machinery.update(delta, this.engineDrive);
    this.coalSystem.update(delta, this.conveyorDrive);

    if (this.engineDrive > 0) {
      this.mainGearAngle += delta * 0.3 * this.engineDrive;
    }
    this.gearWheel.rotation.z = this.mainGearAngle;

    this.updatePressure(delta);
    this.applyPressureTargets();

    const pressureRatio = this.pressure / PRESSURE_GAUGE_MAX;
    this.pressureNeedle.rotation.z = 2.25 - pressureRatio * 4.5;

    const mainSteamScale = this.getEffectiveReliefOpen()
      ? 0.86 + 0.22 * pressureRatio
      : 0.16 + 0.1 * pressureRatio;
    const pipeVentScale = 0.05 + 0.95 * this.engineDrive;
    this.steam.setEmitterRateScale(0, mainSteamScale);
    this.steam.setEmitterRateScale(1, pipeVentScale);
    this.steam.update(delta, elapsed);
  }

  getTelemetry(): DeviceTelemetry {
    const pressureRatio = this.pressure / PRESSURE_GAUGE_MAX;
    const boiler: BoilerTelemetry = {
      pressureMPa: this.pressure,
      pressureRatio,
      manualValveOpen: this.state.snapshot.boilerValveOpen,
      autoReliefActive: this.autoReliefLatched,
      effectiveReliefOpen: this.getEffectiveReliefOpen(),
      overPressure: this.pressure >= PRESSURE_OVER_THRESHOLD,
    };
    const engine: EngineTelemetry = {
      running: this.state.snapshot.engineRunning,
      drive: this.engineDrive,
      rpm: FLYWHEEL_RPM * this.engineDrive,
    };
    const conveyor: ConveyorTelemetry = {
      running: this.state.snapshot.conveyorRunning,
      drive: this.conveyorDrive,
      beltSpeed: CONVEYOR_SPEED * this.conveyorDrive,
    };
    const gear: GearTelemetry = {
      engineDrive: this.engineDrive,
      mainRpm: MAIN_GEAR_RPM * this.engineDrive,
      mediumRpm: MEDIUM_GEAR_RPM * this.engineDrive,
      ratio: GEAR_RATIO,
    };

    return { boiler, engine, conveyor, gear };
  }

  getDebugState(): DeviceAnimationDebugState {
    return {
      pressureMPa: this.pressure,
      pressureRatio: this.pressure / PRESSURE_GAUGE_MAX,
      autoReliefActive: this.autoReliefLatched,
      manualValveOpen: this.state.snapshot.boilerValveOpen,
      effectiveReliefOpen: this.getEffectiveReliefOpen(),
      engineDrive: this.engineDrive,
      conveyorDrive: this.conveyorDrive,
      mainGearAngle: this.mainGearAngle,
      pressureNeedleAngle: this.pressureNeedle.rotation.z,
      safetyValveRateScale: this.steam.getEmitterRateScale(0),
      pipeVentRateScale: this.steam.getEmitterRateScale(1),
      machinery: this.machinery.getDebugState(),
      conveyor: this.coalSystem.getDebugState(),
    };
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.unsubscribe();
  }

  private applyMotionState(delta: number, elapsed: number): void {
    this.machinery.update(delta, this.engineDrive);
    this.coalSystem.update(delta, this.conveyorDrive);
    this.gearWheel.rotation.z = this.mainGearAngle;
    this.steam.update(delta, elapsed);
  }

  private applyPressureTargets(): void {
    if (this.state.snapshot.boilerValveOpen) {
      // 手动开阀已经在泄压，自动保护无需继续标记“超压”。
      this.autoReliefLatched = false;
      return;
    }

    if (this.pressure >= PRESSURE_AUTO_START && !this.autoReliefLatched) {
      this.autoReliefLatched = true;
    } else if (this.pressure <= PRESSURE_AUTO_STOP && this.autoReliefLatched) {
      this.autoReliefLatched = false;
    }
  }

  private getEffectiveReliefOpen(): boolean {
    return this.state.snapshot.boilerValveOpen || this.autoReliefLatched;
  }

  private updatePressure(delta: number): void {
    const manualOpen = this.state.snapshot.boilerValveOpen;
    const target = manualOpen
      ? PRESSURE_MANUAL_OPEN_TARGET
      : this.autoReliefLatched
        ? PRESSURE_AUTO_RELIEF_TARGET
        : PRESSURE_CLOSED_TARGET;
    const lambda =
      target < this.pressure ? PRESSURE_FALL_LAMBDA : PRESSURE_RISE_LAMBDA;
    const factor = 1 - Math.exp(-lambda * delta);
    this.pressure += (target - this.pressure) * factor;
    this.pressure = THREE.MathUtils.clamp(
      this.pressure,
      PRESSURE_HARD_MIN,
      PRESSURE_HARD_MAX,
    );
  }
}

function approachDrive(
  current: number,
  target: number,
  lambda: number,
  delta: number,
): number {
  if (current === target) {
    return current;
  }

  const factor = 1 - Math.exp(-lambda * delta);
  const next = current + (target - current) * factor;
  return Math.abs(next - target) < DRIVE_STOP_EPSILON ? target : next;
}
