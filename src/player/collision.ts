import * as THREE from 'three';
import {
  COLLISION_DEVICES,
  HALL_BOUNDS,
} from '../scene/layout';
import type { Bounds3 } from '../scene/layout';

/**
 * 单人游戏阶段的静态碰撞数据。
 *
 * 第三阶段的 layout.ts 只保存设计包围盒；本文件把 DeviceSpace 转成
 * 便于逐帧查询的 CollisionBox，并补充高位走道支柱等没有单独碰撞数据的
 * 小型实体。工厂场景本身不被本文件修改。
 */

export interface CollisionBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

function toBox(device: { id: string; bounds: Bounds3 }): CollisionBox {
  return {
    id: device.id,
    minX: device.bounds.minX,
    maxX: device.bounds.maxX,
    minY: device.bounds.minY,
    maxY: device.bounds.maxY,
    minZ: device.bounds.minZ,
    maxZ: device.bounds.maxZ,
  };
}

/**
 * 后场高位走道有 3 根落地支柱（结构文件中的 x = -14 / 0 / 14, z = -20）。
 * layout.ts 的 high-catwalk 碰撞标记为 false，因此这里单独补充柱脚。
 */
const CATWALK_SUPPORT_BOXES: CollisionBox[] = [-14, 0, 14].map((x) => ({
  id: `catwalk-support-${x}`,
  minX: x - 0.48,
  maxX: x + 0.48,
  minY: 0,
  maxY: 9.4,
  minZ: -20.5,
  maxZ: -19.5,
}));

const PLAYER_OBSTACLES: CollisionBox[] = [
  ...COLLISION_DEVICES.map(toBox),
  ...CATWALK_SUPPORT_BOXES,
];

const CAMERA_OBSTACLES: CollisionBox[] = PLAYER_OBSTACLES;

export class PlayerCollisionWorld {
  readonly playerObstacles = PLAYER_OBSTACLES;
  readonly cameraObstacles = CAMERA_OBSTACLES;

  /** 角色中心是否位于任何实体内部（不执行推出）。 */
  isBlocked(
    position: THREE.Vector3,
    radius: number,
    feetY: number,
    height: number,
  ): boolean {
    for (const box of this.playerObstacles) {
      if (!verticalOverlap(feetY, height, box)) {
        continue;
      }
      if (circleTouchesBox(position, radius, box)) {
        return true;
      }
    }
    return false;
  }

  /** 出生点/测试用：圆形角色完全不在实体和厂房边界之外。 */
  isCircleFree(
    position: THREE.Vector3,
    radius: number,
    feetY: number,
    height: number,
  ): boolean {
    if (
      position.x < HALL_BOUNDS.minX + radius ||
      position.x > HALL_BOUNDS.maxX - radius ||
      position.z < HALL_BOUNDS.minZ + radius ||
      position.z > HALL_BOUNDS.maxZ - radius
    ) {
      return false;
    }
    return !this.isBlocked(position, radius, feetY, height);
  }

  /**
   * 原地推出角色圆与 AABB 的重叠。
   * 使用多轮迭代处理角落和相邻设备；保留切向位移，因此可沿障碍滑动。
   */
  resolveHorizontal(
    position: THREE.Vector3,
    radius: number,
    feetY: number,
    height: number,
  ): boolean {
    let resolved = false;

    for (let pass = 0; pass < 3; pass += 1) {
      let movedThisPass = false;

      for (const box of this.playerObstacles) {
        if (!verticalOverlap(feetY, height, box)) {
          continue;
        }
        if (pushCircleOutOfBox(position, radius, box)) {
          movedThisPass = true;
          resolved = true;
        }
      }

      if (!movedThisPass) {
        break;
      }
    }

    this.clampToHall(position, radius);
    return resolved;
  }

  clampToHall(position: THREE.Vector3, radius: number): void {
    position.x = THREE.MathUtils.clamp(
      position.x,
      HALL_BOUNDS.minX + radius,
      HALL_BOUNDS.maxX - radius,
    );
    position.z = THREE.MathUtils.clamp(
      position.z,
      HALL_BOUNDS.minZ + radius,
      HALL_BOUNDS.maxZ - radius,
    );
  }

  /**
   * 从 target 向相机期望位置扫掠，返回允许的最大距离。
   * 只做静态 AABB，不含角色自身。
   */
  clipCameraDistance(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDistance: number,
    radius: number,
  ): number {
    let closest = maxDistance;

    for (const box of this.cameraObstacles) {
      const entry = segmentBoxEntry(
        origin,
        direction,
        maxDistance,
        box,
        radius,
      );
      if (entry !== null && entry < closest) {
        closest = entry;
      }
    }

    return closest;
  }

  /** 相机防穿模后的实际位置。仅处理相机半径内的静态实体。 */
  clampCameraPosition(
    origin: THREE.Vector3,
    position: THREE.Vector3,
    radius: number,
  ): THREE.Vector3 {
    const direction = position.clone().sub(origin);
    const distance = direction.length();
    if (distance < 1e-5) {
      return position;
    }

    direction.divideScalar(distance);
    const allowed = this.clipCameraDistance(origin, direction, distance, radius);
    if (allowed >= distance) {
      return position;
    }

    // 不能用固定最小距离再把相机推回障碍物：贴墙时宁可让相机靠近角色，
    // 也优先保证相机实际位置在障碍物外侧。
    const safeDistance = Math.max(0.06, allowed - 0.06);
    return origin.clone().addScaledVector(direction, safeDistance);
  }
}

function verticalOverlap(
  feetY: number,
  height: number,
  box: CollisionBox,
): boolean {
  // 玩家底面略高于盒顶时可以跳过；低矮设备仍会与胶囊相交。
  const playerBottom = feetY + 0.02;
  const playerTop = feetY + height;
  return playerTop > box.minY + 0.01 && playerBottom < box.maxY - 0.01;
}

function circleTouchesBox(
  position: THREE.Vector3,
  radius: number,
  box: CollisionBox,
): boolean {
  const closestX = THREE.MathUtils.clamp(position.x, box.minX, box.maxX);
  const closestZ = THREE.MathUtils.clamp(position.z, box.minZ, box.maxZ);
  const dx = position.x - closestX;
  const dz = position.z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

function pushCircleOutOfBox(
  position: THREE.Vector3,
  radius: number,
  box: CollisionBox,
): boolean {
  const closestX = THREE.MathUtils.clamp(position.x, box.minX, box.maxX);
  const closestZ = THREE.MathUtils.clamp(position.z, box.minZ, box.maxZ);
  const dx = position.x - closestX;
  const dz = position.z - closestZ;
  const distanceSq = dx * dx + dz * dz;

  if (distanceSq >= radius * radius) {
    return false;
  }

  if (distanceSq > 1e-8) {
    const distance = Math.sqrt(distanceSq);
    const push = radius - distance + 0.0001;
    position.x += (dx / distance) * push;
    position.z += (dz / distance) * push;
    return true;
  }

  // 圆心落在矩形内部：沿最近边推出，避免出现 NaN 法线。
  const left = position.x - box.minX;
  const right = box.maxX - position.x;
  const front = position.z - box.minZ;
  const back = box.maxZ - position.z;
  const minimum = Math.min(left, right, front, back);

  if (minimum === left) {
    position.x = box.minX - radius - 0.0001;
  } else if (minimum === right) {
    position.x = box.maxX + radius + 0.0001;
  } else if (minimum === front) {
    position.z = box.minZ - radius - 0.0001;
  } else {
    position.z = box.maxZ + radius + 0.0001;
  }

  return true;
}

function segmentBoxEntry(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  maxDistance: number,
  box: CollisionBox,
  radius: number,
): number | null {
  let tMin = 0;
  let tMax = maxDistance;

  const axes: Array<[number, number, number]> = [
    [origin.x, direction.x, box.minX - radius],
    [origin.x, direction.x, box.maxX + radius],
    [origin.y, direction.y, box.minY - radius],
    [origin.y, direction.y, box.maxY + radius],
    [origin.z, direction.z, box.minZ - radius],
    [origin.z, direction.z, box.maxZ + radius],
  ];

  for (let axis = 0; axis < 3; axis += 1) {
    const originValue = axes[axis * 2][0];
    const directionValue = axes[axis * 2][1];
    const minValue = axes[axis * 2][2];
    const maxValue = axes[axis * 2 + 1][2];

    if (Math.abs(directionValue) < 1e-8) {
      if (originValue < minValue || originValue > maxValue) {
        return null;
      }
      continue;
    }

    let t1 = (minValue - originValue) / directionValue;
    let t2 = (maxValue - originValue) / directionValue;
    if (t1 > t2) {
      const swap = t1;
      t1 = t2;
      t2 = swap;
    }

    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) {
      return null;
    }
  }

  return tMin >= 0 && tMin <= maxDistance ? tMin : null;
}
