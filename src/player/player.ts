import * as THREE from 'three';
import type { PlayerCollisionWorld } from './collision';

/**
 * 第四阶段角色单位：程序化 19 世纪工业工人。
 *
 * 角色根节点的脚底在世界 y = 0，视觉模型的局部 +Z 为正面。
 * PlayerAvatar 是预留的替换接口；未来换成 glTF 时只需替换
 * createWorkerAvatar()，Player 的物理与相机无需改动。
 */

export interface PlayerPose {
  phase: number;
  time: number;
  speed: number;
  moving: boolean;
  sprinting: boolean;
  crouch: number;
  grounded: boolean;
  verticalVelocity: number;
}

export interface PlayerAvatar {
  readonly root: THREE.Group;
  update(delta: number, pose: PlayerPose): void;
  dispose(): void;
}

export interface PlayerState {
  readonly position: THREE.Vector3;
  heading: number;
  speed: number;
  crouchAmount: number;
  capsuleHeight: number;
  grounded: boolean;
  verticalVelocity: number;
}

export interface PlayerSpawn {
  id: string;
  position: [number, number, number];
  heading: number;
}

export interface PlayerCommand {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  crouchToggle: boolean;
  reset: boolean;
}

const PLAYER_RADIUS = 0.34;
const STANDING_HEIGHT = 1.8;
const CROUCH_HEIGHT = 1.3;
const WALK_SPEED = 2.7;
const RUN_SPEED = 4.5;
const CROUCH_SPEED = 1.5;
const JUMP_SPEED = 5.0;
const GRAVITY = 12.0;
const GROUND_ACCELERATION = 10;
const AIR_ACCELERATION = 4;
const HEADING_DAMPING = 12;
const CROUCH_DAMPING = 10;

function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let difference = target - current;
  difference = ((difference + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return current + difference * (1 - Math.exp(-lambda * dt));
}

function normalizeAngle(angle: number): number {
  return ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

/**
 * 简洁的维多利亚工人：深棕外套、灰裤、工帽、黄铜纽扣。
 * 所有几何体共享三套基础几何；释放时只释放一次。
 */
export function createWorkerAvatar(): PlayerAvatar {
  const root = new THREE.Group();
  root.name = 'stage4-industrial-worker';

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitSphere = new THREE.SphereGeometry(1, 16, 12);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 16);

  const coat = new THREE.MeshStandardMaterial({
    color: 0x5a3f2e,
    roughness: 0.86,
    metalness: 0.04,
    emissive: 0x1b0f07,
    emissiveIntensity: 0.24,
  });
  const coatDark = new THREE.MeshStandardMaterial({
    color: 0x3d2b21,
    roughness: 0.9,
    metalness: 0.03,
    emissive: 0x0d0704,
    emissiveIntensity: 0.16,
  });
  const trousers = new THREE.MeshStandardMaterial({
    color: 0x46443b,
    roughness: 0.94,
    metalness: 0.02,
  });
  const boot = new THREE.MeshStandardMaterial({
    color: 0x211b16,
    roughness: 0.72,
    metalness: 0.06,
  });
  const skin = new THREE.MeshStandardMaterial({
    color: 0xb18462,
    roughness: 0.82,
    metalness: 0.01,
  });
  const shirt = new THREE.MeshStandardMaterial({
    color: 0x91806b,
    roughness: 0.92,
    metalness: 0.02,
  });
  const capMaterial = new THREE.MeshStandardMaterial({
    color: 0x3a2a1f,
    roughness: 0.88,
    metalness: 0.04,
  });
  const leather = new THREE.MeshStandardMaterial({
    color: 0x6b472c,
    roughness: 0.68,
    metalness: 0.06,
    emissive: 0x170c05,
    emissiveIntensity: 0.16,
  });
  const canvasStrap = new THREE.MeshStandardMaterial({
    color: 0x7b674e,
    roughness: 0.92,
    metalness: 0.02,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0x9a783b,
    roughness: 0.38,
    metalness: 0.68,
  });
  const hair = new THREE.MeshStandardMaterial({
    color: 0x2a2018,
    roughness: 0.95,
    metalness: 0.01,
  });
  const eye = new THREE.MeshStandardMaterial({
    color: 0x17110d,
    roughness: 0.65,
    metalness: 0.02,
  });

  const visual = new THREE.Group();
  root.add(visual);

  // 两段式腿部：髋部枢轴让摆腿动作自然，脚底保持在 y = 0 附近。
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.145, 0.84, 0);
  visual.add(leftLeg);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.145, 0.84, 0);
  visual.add(rightLeg);

  const leftThigh = new THREE.Mesh(unitBox, trousers);
  leftThigh.scale.set(0.19, 0.68, 0.23);
  leftThigh.position.set(0, -0.34, 0);
  leftLeg.add(leftThigh);

  const rightThigh = new THREE.Mesh(unitBox, trousers);
  rightThigh.scale.set(0.19, 0.68, 0.23);
  rightThigh.position.set(0, -0.34, 0);
  rightLeg.add(rightThigh);

  const leftBoot = new THREE.Mesh(unitBox, boot);
  leftBoot.scale.set(0.21, 0.14, 0.31);
  leftBoot.position.set(0, -0.73, 0.04);
  leftLeg.add(leftBoot);

  const rightBoot = new THREE.Mesh(unitBox, boot);
  rightBoot.scale.set(0.21, 0.14, 0.31);
  rightBoot.position.set(0, -0.73, 0.04);
  rightLeg.add(rightBoot);

  // 躯干与长外套
  const torso = new THREE.Mesh(unitBox, coat);
  torso.scale.set(0.58, 0.66, 0.35);
  torso.position.set(0, 1.13, 0);
  visual.add(torso);

  const coatSkirt = new THREE.Mesh(unitBox, coatDark);
  coatSkirt.scale.set(0.56, 0.3, 0.37);
  coatSkirt.position.set(0, 0.77, -0.01);
  visual.add(coatSkirt);

  const shirtFront = new THREE.Mesh(unitBox, shirt);
  shirtFront.scale.set(0.21, 0.42, 0.025);
  shirtFront.position.set(0, 1.22, 0.177);
  visual.add(shirtFront);

  const belt = new THREE.Mesh(unitBox, coatDark);
  belt.scale.set(0.61, 0.085, 0.37);
  belt.position.set(0, 0.855, 0);
  visual.add(belt);

  // 后背细节：肩部育克、背带和工具挎包，确保第三人称默认视角不会只看到
  // 一块没有裁剪结构的棕色方箱。
  const backYoke = new THREE.Mesh(unitBox, coatDark);
  backYoke.scale.set(0.5, 0.17, 0.025);
  backYoke.position.set(0, 1.4, -0.185);
  visual.add(backYoke);

  for (const x of [-0.16, 0.16]) {
    const suspender = new THREE.Mesh(unitBox, canvasStrap);
    suspender.scale.set(0.045, 0.45, 0.022);
    suspender.position.set(x, 1.18, -0.193);
    visual.add(suspender);

    const suspenderBuckle = new THREE.Mesh(unitBox, brass);
    suspenderBuckle.scale.set(0.055, 0.045, 0.025);
    suspenderBuckle.position.set(x, 0.98, -0.2);
    visual.add(suspenderBuckle);
  }

  const backStrap = new THREE.Mesh(unitBox, leather);
  backStrap.scale.set(0.055, 0.55, 0.025);
  backStrap.position.set(0.02, 1.22, -0.197);
  backStrap.rotation.z = 0.58;
  visual.add(backStrap);

  const coatTailLeft = new THREE.Mesh(unitBox, coatDark);
  coatTailLeft.scale.set(0.22, 0.25, 0.04);
  coatTailLeft.position.set(-0.13, 0.69, -0.19);
  visual.add(coatTailLeft);

  const coatTailRight = new THREE.Mesh(unitBox, coatDark);
  coatTailRight.scale.set(0.22, 0.25, 0.04);
  coatTailRight.position.set(0.13, 0.69, -0.19);
  visual.add(coatTailRight);

  const toolBag = new THREE.Mesh(unitBox, leather);
  toolBag.scale.set(0.25, 0.27, 0.13);
  toolBag.position.set(-0.25, 0.77, -0.23);
  visual.add(toolBag);

  const toolBagFlap = new THREE.Mesh(unitBox, coatDark);
  toolBagFlap.scale.set(0.26, 0.09, 0.14);
  toolBagFlap.position.set(-0.25, 0.89, -0.232);
  visual.add(toolBagFlap);

  const toolBagBuckle = new THREE.Mesh(unitBox, brass);
  toolBagBuckle.scale.set(0.045, 0.045, 0.02);
  toolBagBuckle.position.set(-0.25, 0.86, -0.3);
  visual.add(toolBagBuckle);

  const buckle = new THREE.Mesh(unitBox, brass);
  buckle.scale.set(0.075, 0.065, 0.025);
  buckle.position.set(0, 0.855, 0.19);
  visual.add(buckle);

  // 黄铜纽扣
  for (let i = 0; i < 3; i += 1) {
    const button = new THREE.Mesh(unitSphere, brass);
    button.scale.setScalar(0.026);
    button.position.set(0, 1.35 - i * 0.125, 0.195);
    visual.add(button);
  }

  const collar = new THREE.Mesh(unitBox, shirt);
  collar.scale.set(0.28, 0.09, 0.2);
  collar.position.set(0, 1.47, 0.005);
  visual.add(collar);

  // 肩部与手臂：肩部枢轴负责摆臂。手臂略靠后并向外展开，
  // 从默认的背向镜头也能看出双臂轮廓，而不是被躯干完全挡住。
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.37, -0.07);
  leftArm.rotation.z = -0.09;
  visual.add(leftArm);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.37, -0.07);
  rightArm.rotation.z = 0.09;
  visual.add(rightArm);

  const leftShoulder = new THREE.Mesh(unitBox, leather);
  leftShoulder.scale.set(0.19, 0.11, 0.25);
  leftShoulder.position.set(-0.39, 1.44, -0.06);
  visual.add(leftShoulder);

  const rightShoulder = new THREE.Mesh(unitBox, leather);
  rightShoulder.scale.set(0.19, 0.11, 0.25);
  rightShoulder.position.set(0.39, 1.44, -0.06);
  visual.add(rightShoulder);

  const leftSleeve = new THREE.Mesh(unitBox, coat);
  leftSleeve.scale.set(0.18, 0.59, 0.24);
  leftSleeve.position.set(0, -0.3, 0);
  leftArm.add(leftSleeve);

  const rightSleeve = new THREE.Mesh(unitBox, coat);
  rightSleeve.scale.set(0.18, 0.59, 0.24);
  rightSleeve.position.set(0, -0.3, 0);
  rightArm.add(rightSleeve);

  const leftCuff = new THREE.Mesh(unitBox, coatDark);
  leftCuff.scale.set(0.19, 0.08, 0.25);
  leftCuff.position.set(0, -0.59, 0);
  leftArm.add(leftCuff);

  const rightCuff = new THREE.Mesh(unitBox, coatDark);
  rightCuff.scale.set(0.19, 0.08, 0.25);
  rightCuff.position.set(0, -0.59, 0);
  rightArm.add(rightCuff);

  const leftHand = new THREE.Mesh(unitSphere, skin);
  leftHand.scale.set(0.082, 0.095, 0.082);
  leftHand.position.set(0, -0.67, -0.01);
  leftArm.add(leftHand);

  const rightHand = new THREE.Mesh(unitSphere, skin);
  rightHand.scale.set(0.082, 0.095, 0.082);
  rightHand.position.set(0, -0.67, -0.01);
  rightArm.add(rightHand);

  // 头部、面部与工帽
  const neck = new THREE.Mesh(unitCylinder, skin);
  neck.scale.set(0.075, 0.12, 0.075);
  neck.position.set(0, 1.46, 0);
  visual.add(neck);

  const backCollar = new THREE.Mesh(unitBox, shirt);
  backCollar.scale.set(0.27, 0.075, 0.025);
  backCollar.position.set(0, 1.47, -0.184);
  visual.add(backCollar);

  const head = new THREE.Mesh(unitSphere, skin);
  head.scale.set(0.18, 0.195, 0.17);
  head.position.set(0, 1.6, 0);
  visual.add(head);

  // 后脑与鬓角：从背后观察时提供头发轮廓，避免“光头球”感。
  const hairBack = new THREE.Mesh(unitSphere, hair);
  hairBack.scale.set(0.187, 0.15, 0.13);
  hairBack.position.set(0, 1.62, -0.055);
  visual.add(hairBack);

  const leftEar = new THREE.Mesh(unitSphere, skin);
  leftEar.scale.set(0.045, 0.07, 0.032);
  leftEar.position.set(-0.185, 1.6, -0.01);
  visual.add(leftEar);

  const rightEar = new THREE.Mesh(unitSphere, skin);
  rightEar.scale.set(0.045, 0.07, 0.032);
  rightEar.position.set(0.185, 1.6, -0.01);
  visual.add(rightEar);

  const leftEye = new THREE.Mesh(unitSphere, eye);
  leftEye.scale.set(0.019, 0.022, 0.012);
  leftEye.position.set(-0.063, 1.625, 0.16);
  visual.add(leftEye);

  const rightEye = new THREE.Mesh(unitSphere, eye);
  rightEye.scale.set(0.019, 0.022, 0.012);
  rightEye.position.set(0.063, 1.625, 0.16);
  visual.add(rightEye);

  const nose = new THREE.Mesh(unitBox, skin);
  nose.scale.set(0.052, 0.062, 0.075);
  nose.position.set(0, 1.59, 0.165);
  visual.add(nose);

  const moustache = new THREE.Mesh(unitBox, hair);
  moustache.scale.set(0.135, 0.035, 0.045);
  moustache.position.set(0, 1.535, 0.168);
  visual.add(moustache);

  const leftSideburn = new THREE.Mesh(unitBox, hair);
  leftSideburn.scale.set(0.032, 0.1, 0.12);
  leftSideburn.position.set(-0.155, 1.59, -0.02);
  visual.add(leftSideburn);

  const rightSideburn = new THREE.Mesh(unitBox, hair);
  rightSideburn.scale.set(0.032, 0.1, 0.12);
  rightSideburn.position.set(0.155, 1.59, -0.02);
  visual.add(rightSideburn);

  const capCrown = new THREE.Mesh(unitCylinder, capMaterial);
  capCrown.scale.set(0.195, 0.1, 0.195);
  capCrown.position.set(0, 1.84, 0);
  visual.add(capCrown);

  const capBand = new THREE.Mesh(unitCylinder, leather);
  capBand.scale.set(0.198, 0.026, 0.198);
  capBand.position.set(0, 1.782, 0);
  visual.add(capBand);

  const capBrim = new THREE.Mesh(unitBox, capMaterial);
  capBrim.scale.set(0.37, 0.034, 0.19);
  capBrim.position.set(0, 1.79, 0.1);
  visual.add(capBrim);

  const capBadge = new THREE.Mesh(unitCylinder, brass);
  capBadge.scale.set(0.035, 0.012, 0.035);
  capBadge.rotation.x = Math.PI / 2;
  capBadge.position.set(0, 1.84, 0.188);
  visual.add(capBadge);

  // 工人随身工具：腰侧小油壶，增加 19 世纪车间识别度。
  const oilCanBody = new THREE.Mesh(unitCylinder, brass);
  oilCanBody.scale.set(0.06, 0.12, 0.06);
  oilCanBody.position.set(0.29, 0.86, 0.05);
  visual.add(oilCanBody);

  const oilCanHandle = new THREE.Mesh(unitBox, coatDark);
  oilCanHandle.scale.set(0.09, 0.035, 0.035);
  oilCanHandle.position.set(0.29, 0.94, 0.05);
  visual.add(oilCanHandle);

  root.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = false;
      object.frustumCulled = true;
    }
  });

  const geometries = new Set<THREE.BufferGeometry>([
    unitBox,
    unitSphere,
    unitCylinder,
  ]);
  const materials = new Set<THREE.Material>([
    coat,
    coatDark,
    trousers,
    boot,
    skin,
    shirt,
    capMaterial,
    leather,
    canvasStrap,
    brass,
    hair,
    eye,
  ]);

  let dispose = false;

  return {
    root,
    update(delta, pose) {
      if (delta <= 0) {
        return;
      }

      const moveWeight = THREE.MathUtils.clamp(pose.speed / RUN_SPEED, 0, 1);
      const stride = pose.moving
        ? (pose.sprinting ? 0.82 : 0.62) * Math.max(0.28, moveWeight)
        : 0;
      const swing = Math.sin(pose.phase) * stride;
      const crouchScale = 1 - pose.crouch * 0.3;

      if (pose.grounded) {
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.82;
        rightArm.rotation.x = swing * 0.82;
      } else {
        leftLeg.rotation.x = 0.34;
        rightLeg.rotation.x = -0.18;
        leftArm.rotation.x = 0.42;
        rightArm.rotation.x = 0.22;
      }

      // 蹲伏不是骨骼变形，而是视觉层压缩；碰撞高度由 Player 单独同步。
      visual.scale.x = 1 + pose.crouch * 0.045;
      visual.scale.y = crouchScale;
      visual.scale.z = 1 + pose.crouch * 0.035;

      const gaitBob = pose.moving && pose.grounded
        ? Math.abs(Math.sin(pose.phase * 2)) * 0.018
        : 0;
      const idleBob = pose.moving ? 0 : Math.sin(pose.time * 1.55) * 0.004;
      visual.position.y = gaitBob + idleBob;

      // 跑步时躯干轻微前倾，静止时保持自然站姿。
      const lean = pose.moving ? moveWeight * (pose.sprinting ? 0.08 : 0.035) : 0;
      visual.rotation.x = lean;
    },
    dispose() {
      if (dispose) {
        return;
      }
      dispose = true;

      root.removeFromParent();
      root.clear();

      for (const geometry of geometries) {
        geometry.dispose();
      }
      for (const material of materials) {
        material.dispose();
      }
    },
  };
}

export class Player {
  readonly root: THREE.Group;
  readonly state: PlayerState;
  readonly avatar: PlayerAvatar;

  private readonly scene: THREE.Scene;
  private readonly collisionWorld: PlayerCollisionWorld;
  private readonly spawn: PlayerSpawn;

  private readonly horizontalVelocity = new THREE.Vector2();
  private verticalVelocity = 0;
  private grounded = true;
  private crouching = false;
  private crouchAmount = 0;
  private heading = 0;
  private animationTime = 0;
  private walkPhase = 0;

  constructor(scene: THREE.Scene, collisionWorld: PlayerCollisionWorld, spawn: PlayerSpawn) {
    this.scene = scene;
    this.collisionWorld = collisionWorld;
    this.spawn = spawn;

    this.root = new THREE.Group();
    this.root.name = 'stage4-player-root';
    this.avatar = createWorkerAvatar();
    this.root.add(this.avatar.root);
    this.scene.add(this.root);

    this.state = {
      position: new THREE.Vector3(),
      heading: 0,
      speed: 0,
      crouchAmount: 0,
      capsuleHeight: STANDING_HEIGHT,
      grounded: true,
      verticalVelocity: 0,
    };

    this.resetToSpawn();
  }

  get capsuleHeight(): number {
    return STANDING_HEIGHT - (STANDING_HEIGHT - CROUCH_HEIGHT) * this.crouchAmount;
  }

  get cameraHeight(): number {
    return 1.4 - this.crouchAmount * 0.35;
  }

  get isCrouching(): boolean {
    return this.crouching;
  }

  update(delta: number, command: PlayerCommand, cameraYaw: number): void {
    if (delta <= 0) {
      return;
    }
    if (command.reset) {
      this.resetToSpawn();
      return;
    }
    if (command.crouchToggle) {
      this.crouching = !this.crouching;
    }

    this.crouchAmount = damp(
      this.crouchAmount,
      this.crouching ? 1 : 0,
      CROUCH_DAMPING,
      delta,
    );
    const height = this.capsuleHeight;

    if (command.jump && this.grounded) {
      this.verticalVelocity = JUMP_SPEED;
      this.grounded = false;
    }

    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let directionX = forwardX * command.moveZ + rightX * command.moveX;
    let directionZ = forwardZ * command.moveZ + rightZ * command.moveX;
    const directionLength = Math.hypot(directionX, directionZ);

    if (directionLength > 1) {
      directionX /= directionLength;
      directionZ /= directionLength;
    }

    const hasDirection = directionLength > 0.01;
    const targetSpeed = this.crouching
      ? CROUCH_SPEED
      : command.sprint
        ? RUN_SPEED
        : WALK_SPEED;

    const targetVelocityX = hasDirection ? directionX * targetSpeed : 0;
    const targetVelocityZ = hasDirection ? directionZ * targetSpeed : 0;
    const velocityDamping = this.grounded ? GROUND_ACCELERATION : AIR_ACCELERATION;

    this.horizontalVelocity.x = damp(
      this.horizontalVelocity.x,
      targetVelocityX,
      velocityDamping,
      delta,
    );
    this.horizontalVelocity.y = damp(
      this.horizontalVelocity.y,
      targetVelocityZ,
      velocityDamping,
      delta,
    );

    if (hasDirection) {
      const targetHeading = Math.atan2(directionX, directionZ);
      this.heading = normalizeAngle(
        dampAngle(this.heading, targetHeading, HEADING_DAMPING, delta),
      );
    }

    const beforeX = this.state.position.x;
    const beforeZ = this.state.position.z;

    const steps = Math.max(1, Math.ceil(delta / (1 / 30)));
    const stepDelta = delta / steps;

    for (let step = 0; step < steps; step += 1) {
      this.verticalVelocity -= GRAVITY * stepDelta;
      this.state.position.y += this.verticalVelocity * stepDelta;

      if (this.state.position.y <= 0) {
        this.state.position.y = 0;
        this.verticalVelocity = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }

      this.state.position.x += this.horizontalVelocity.x * stepDelta;
      this.state.position.z += this.horizontalVelocity.y * stepDelta;

      this.collisionWorld.resolveHorizontal(
        this.state.position,
        PLAYER_RADIUS,
        this.state.position.y,
        height,
      );
    }

    const travelled = Math.hypot(
      this.state.position.x - beforeX,
      this.state.position.z - beforeZ,
    );
    const actualSpeed = travelled / delta;
    const moving = hasDirection && actualSpeed > 0.06;

    this.animationTime += delta;
    if (moving) {
      this.walkPhase += delta * (2.8 + actualSpeed * 1.15);
    } else {
      this.walkPhase += delta * 0.55;
    }

    this.state.speed = actualSpeed;
    this.state.heading = this.heading;
    this.state.crouchAmount = this.crouchAmount;
    this.state.capsuleHeight = height;
    this.state.grounded = this.grounded;
    this.state.verticalVelocity = this.verticalVelocity;

    this.root.position.copy(this.state.position);
    this.root.rotation.y = this.heading;

    this.avatar.update(delta, {
      phase: this.walkPhase,
      time: this.animationTime,
      speed: actualSpeed,
      moving,
      sprinting: command.sprint && !this.crouching,
      crouch: this.crouchAmount,
      grounded: this.grounded,
      verticalVelocity: this.verticalVelocity,
    });
  }

  /** 面板打开时立即停止水平漂移，保留垂直重力与碰撞。 */
  freezeHorizontalMotion(): void {
    this.horizontalVelocity.set(0, 0);
    this.state.speed = 0;
  }

  resetToSpawn(): void {
    const [x, y, z] = this.spawn.position;
    this.state.position.set(x, y, z);
    this.state.heading = this.spawn.heading;
    this.state.speed = 0;
    this.state.crouchAmount = 0;
    this.state.capsuleHeight = STANDING_HEIGHT;
    this.state.grounded = true;
    this.state.verticalVelocity = 0;

    this.horizontalVelocity.set(0, 0);
    this.verticalVelocity = 0;
    this.grounded = true;
    this.crouching = false;
    this.crouchAmount = 0;
    this.heading = normalizeAngle(this.spawn.heading);
    this.animationTime = 0;
    this.walkPhase = 0;

    this.root.position.copy(this.state.position);
    this.root.rotation.y = this.heading;
    this.collisionWorld.clampToHall(this.state.position, PLAYER_RADIUS);

    this.avatar.update(0.016, {
      phase: 0,
      time: 0,
      speed: 0,
      moving: false,
      sprinting: false,
      crouch: 0,
      grounded: true,
      verticalVelocity: 0,
    });
  }

  /** 相机目标点，蹲伏/跳跃时跟随角色高度变化。 */
  getCameraTarget(target: THREE.Vector3): THREE.Vector3 {
    return target.set(
      this.state.position.x,
      this.state.position.y + this.cameraHeight,
      this.state.position.z,
    );
  }

  dispose(): void {
    this.avatar.dispose();
    this.scene.remove(this.root);
    this.root.clear();
  }
}
