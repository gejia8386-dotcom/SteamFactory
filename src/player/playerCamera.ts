import * as THREE from 'three';
import type { PlayerCollisionWorld } from './collision';
import type { PlayerState } from './player';

/**
 * 第三人称跟随相机。
 *
 * - yaw 绕角色水平旋转，pitch 控制相机高度与俯视角度。
 * - 相机目标点位于角色胸口高度，跟随角色位置、跳跃和蹲伏平滑移动。
 * - 从目标点向期望相机位置做线段-AABB扫掠，遇到大型设备时缩短距离。
 * - 位置平滑之后再做一次夹紧，防止角色快速靠近设备时相机短暂穿模。
 */

const FOLLOW_DISTANCE = 5.0;
const TARGET_HEIGHT = 1.4;
const CROUCH_HEIGHT_OFFSET = 0.35;
const MIN_PITCH = -0.06;
const MAX_PITCH = 1.1;
const INITIAL_PITCH = 0.28;
const YAW_SENSITIVITY = 0.0024;
const PITCH_SENSITIVITY = 0.0018;
const TARGET_SMOOTHING = 14;
const POSITION_SMOOTHING = 14;
const CAMERA_RADIUS = 0.28;
const MIN_SAFE_DISTANCE = 0.1;

function dampFactor(lambda: number, delta: number): number {
  return 1 - Math.exp(-lambda * delta);
}

function normalizeAngle(angle: number): number {
  return ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

export class ThirdPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = INITIAL_PITCH;

  private readonly collisionWorld: PlayerCollisionWorld;
  private readonly smoothTarget = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly collisionAdjusted = new THREE.Vector3();
  private initialized = false;

  constructor(camera: THREE.PerspectiveCamera, collisionWorld: PlayerCollisionWorld) {
    this.camera = camera;
    this.collisionWorld = collisionWorld;
  }

  applyLook(deltaX: number, deltaY: number): void {
    this.yaw = normalizeAngle(this.yaw - deltaX * YAW_SENSITIVITY);
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + deltaY * PITCH_SENSITIVITY,
      MIN_PITCH,
      MAX_PITCH,
    );
  }

  /** 将相机立即放到当前角色身后，用于出生点与 R 重置。 */
  resetToHeading(heading: number, state: PlayerState): void {
    this.yaw = normalizeAngle(heading - Math.PI);
    this.pitch = INITIAL_PITCH;
    this.smoothTarget.set(
      state.position.x,
      state.position.y + TARGET_HEIGHT - state.crouchAmount * CROUCH_HEIGHT_OFFSET,
      state.position.z,
    );
    this.placeAtDesiredPosition();
    this.initialized = true;
  }

  update(delta: number, state: PlayerState): void {
    if (delta <= 0) {
      return;
    }

    this.desiredTarget.set(
      state.position.x,
      state.position.y + TARGET_HEIGHT - state.crouchAmount * CROUCH_HEIGHT_OFFSET,
      state.position.z,
    );

    if (!this.initialized) {
      this.smoothTarget.copy(this.desiredTarget);
      this.placeAtDesiredPosition();
      this.initialized = true;
      return;
    }

    this.smoothTarget.lerp(
      this.desiredTarget,
      dampFactor(TARGET_SMOOTHING, delta),
    );

    const cosPitch = Math.cos(this.pitch);
    this.offset.set(
      Math.sin(this.yaw) * cosPitch,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * cosPitch,
    );

    const clippedDistance = this.collisionWorld.clipCameraDistance(
      this.smoothTarget,
      this.offset,
      FOLLOW_DISTANCE,
      CAMERA_RADIUS,
    );
    const distance = clippedDistance < FOLLOW_DISTANCE
      ? Math.max(MIN_SAFE_DISTANCE, clippedDistance - 0.06)
      : FOLLOW_DISTANCE;

    this.desiredPosition
      .copy(this.smoothTarget)
      .addScaledVector(this.offset, distance);

    const positionBlend = dampFactor(POSITION_SMOOTHING, delta);
    this.camera.position.lerp(this.desiredPosition, positionBlend);

    // 平滑后的位置再按扫掠结果夹紧，避免一帧内穿过设备边缘。
    const safePosition = this.collisionWorld.clampCameraPosition(
      this.smoothTarget,
      this.camera.position,
      CAMERA_RADIUS,
    );
    this.camera.position.copy(safePosition);
    this.camera.position.y = Math.max(this.camera.position.y, 0.45);

    this.camera.lookAt(this.smoothTarget);
  }

  private placeAtDesiredPosition(): void {
    const cosPitch = Math.cos(this.pitch);
    this.offset.set(
      Math.sin(this.yaw) * cosPitch,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * cosPitch,
    );

    const clippedDistance = this.collisionWorld.clipCameraDistance(
      this.smoothTarget,
      this.offset,
      FOLLOW_DISTANCE,
      CAMERA_RADIUS,
    );
    const distance = clippedDistance < FOLLOW_DISTANCE
      ? Math.max(MIN_SAFE_DISTANCE, clippedDistance - 0.06)
      : FOLLOW_DISTANCE;

    this.collisionAdjusted
      .copy(this.smoothTarget)
      .addScaledVector(this.offset, distance);

    this.camera.position.copy(this.collisionAdjusted);
    this.camera.position.y = Math.max(this.camera.position.y, 0.45);
    this.camera.lookAt(this.smoothTarget);
  }
}
