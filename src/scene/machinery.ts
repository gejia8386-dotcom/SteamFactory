import * as THREE from 'three';
import {
  addBeamBetween,
  addBox,
  createGearGeometry,
  UNIT_BOX,
} from './geometry';
import {
  ENGINE_CRANK_RADIUS,
  ENGINE_FLYWHEEL_RADIUS,
  ENGINE_FLYWHEEL_SPEED,
  ENGINE_POSITION,
  ENGINE_ROD_LENGTH,
  LINE_SHAFT,
  MEDIUM_GEAR_POSITION,
  MEDIUM_GEAR_ROOT_RADIUS,
  MEDIUM_GEAR_TEETH,
  MEDIUM_GEAR_THICKNESS,
  MEDIUM_GEAR_TIP_RADIUS,
} from './layout';
import type { FactoryMaterials } from './factory';

export interface MachineryDebugState {
  flywheelAngle: number;
  mediumGearAngle: number;
  lineShaftAngle: number;
  crossheadX: number;
  pistonRodX: number;
}

export interface MachineryHandle {
  update(delta: number, drive: number): void;
  getDebugState(): MachineryDebugState;
}

const Y_AXIS = new THREE.Vector3(0, 1, 0);

/** 驱动平面相对飞轮中心的前后偏移，避免连杆与轮盘相交 */
const DRIVE_Z = 0.55;
const CYLINDER_LOCAL_X = 6.4;
const CYLINDER_LENGTH = 3;
const CROSSHEAD_MIN_LOCAL_X = 3;
const CROSSHEAD_MAX_LOCAL_X = 4.9;
const MEDIUM_GEAR_PHASE = Math.PI / MEDIUM_GEAR_TEETH;

export function buildMachinery(
  root: THREE.Group,
  materials: FactoryMaterials,
): MachineryHandle {
  const engine = buildSteamEngine(root, materials);
  const mediumGear = buildMediumGear(root, materials);
  const lineShaft = buildLineShaft(root, materials);

  // 复用的连杆计算向量，避免逐帧创建临时对象
  const rodStart = new THREE.Vector3();
  const rodEnd = new THREE.Vector3();
  const rodDirection = new THREE.Vector3();

  // 相位独立累加：停机时冻结在当前角度，重启时从原位连续运转。
  let flywheelAngle = 0;
  let mediumGearAngle = 0;
  let lineShaftAngle = 0;

  const setMechanismPose = (theta: number): void => {
    // 飞轮与曲柄同步旋转
    engine.flywheel.rotation.z = theta;

    // 曲柄销挂在飞轮组上，随飞轮一起旋转
    const crankX = Math.cos(theta) * ENGINE_CRANK_RADIUS;
    const crankY = Math.sin(theta) * ENGINE_CRANK_RADIUS;

    // 十字头受连杆长度约束，在水平导轨上往复
    const horizontalOffset = Math.sqrt(
      Math.max(0.0001, ENGINE_ROD_LENGTH * ENGINE_ROD_LENGTH - crankY * crankY),
    );
    const crossheadX = THREE.MathUtils.clamp(
      crankX + horizontalOffset,
      CROSSHEAD_MIN_LOCAL_X,
      CROSSHEAD_MAX_LOCAL_X,
    );

    engine.crosshead.position.x = crossheadX;
    engine.pistonRod.position.x = crossheadX + 0.95;

    rodStart.set(crankX, 5 + crankY, DRIVE_Z);
    rodEnd.set(crossheadX, 5, DRIVE_Z);
    rodDirection.copy(rodEnd).sub(rodStart);
    engine.connectingRod.position.copy(rodStart).addScaledVector(rodDirection, 0.5);
    engine.connectingRod.quaternion.setFromUnitVectors(
      Y_AXIS,
      rodDirection.normalize(),
    );
  };

  setMechanismPose(0);

  return {
    update(delta: number, drive: number): void {
      const clampedDrive = THREE.MathUtils.clamp(drive, 0, 1);
      if (clampedDrive > 0) {
        flywheelAngle += delta * ENGINE_FLYWHEEL_SPEED * clampedDrive;
        mediumGearAngle += delta * 0.45 * clampedDrive;
        lineShaftAngle += delta * LINE_SHAFT.speed * clampedDrive;
      }

      setMechanismPose(flywheelAngle);

      // 24 齿齿轮与 36 齿主齿轮反向啮合（36 / 24 = 1.5）
      mediumGear.gear.rotation.z = MEDIUM_GEAR_PHASE - mediumGearAngle;

      // 高位横向传动轴绕自身 x 轴转动
      lineShaft.rotatingGroup.rotation.x = lineShaftAngle;
    },
    getDebugState(): MachineryDebugState {
      return {
        flywheelAngle,
        mediumGearAngle,
        lineShaftAngle,
        crossheadX: engine.crosshead.position.x,
        pistonRodX: engine.pistonRod.position.x,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 蒸汽动力机组
// ---------------------------------------------------------------------------
interface SteamEngineHandle {
  flywheel: THREE.Group;
  crosshead: THREE.Mesh;
  pistonRod: THREE.Mesh;
  connectingRod: THREE.Mesh;
}

function buildSteamEngine(root: THREE.Group, materials: FactoryMaterials): SteamEngineHandle {
  const engine = new THREE.Group();
  engine.name = 'stage3-steam-engine';
  engine.position.set(ENGINE_POSITION[0], ENGINE_POSITION[1], ENGINE_POSITION[2]);
  root.add(engine);

  // 铸铁底座：承托飞轮轴承座与汽缸
  addBox(engine, materials.ironDark, [9.6, 0.45, 2.4], [3.4, 0.225, 0]);
  addBox(engine, materials.iron, [9.0, 0.12, 1.8], [3.4, 0.51, 0]);

  addBox(engine, materials.brass, [8.8, 0.055, 0.06], [3.4, 0.585, 1.19]);

  // 底座边缘的铆接压条
  for (const localX of [-1.2, 0.8, 2.8, 4.8, 6.8, 8.2]) {
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.12, 8),
      materials.brass,
    );
    bolt.position.set(localX, 0.57, 0.92);
    engine.add(bolt);
  }

  // 飞轮后轴承座
  addBox(engine, materials.ironDark, [2.9, 0.5, 2.1], [0, 0.25, -1.05]);
  for (const localX of [-0.78, 0.78]) {
    addBox(engine, materials.iron, [0.64, 4.55, 0.62], [localX, 2.5, -1.05]);
    addBeamBetween(
      engine,
      materials.ironDark,
      new THREE.Vector3(localX * 1.9, 0.55, -1.05),
      new THREE.Vector3(localX * 0.55, 4.1, -1.05),
      0.18,
      0.2,
    );
  }
  addBox(engine, materials.ironDark, [2.2, 0.52, 0.95], [0, 4.78, -1.05]);
  addBox(engine, materials.copper, [1.1, 0.8, 1.0], [0, 5.05, -0.66]);

  const flywheelShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 2.1, 16),
    materials.iron,
  );
  flywheelShaft.rotation.x = Math.PI / 2;
  flywheelShaft.position.set(0, 5, -0.55);
  flywheelShaft.castShadow = true;
  engine.add(flywheelShaft);

  // 飞轮：暗铜轮缘 + 12 根轮辐 + 黄铜轮毂
  const flywheel = new THREE.Group();
  flywheel.name = 'stage3-flywheel';
  flywheel.position.set(0, 5, 0);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(ENGINE_FLYWHEEL_RADIUS - 0.25, 0.25, 12, 64),
    materials.copper,
  );
  rim.castShadow = true;
  rim.receiveShadow = true;
  flywheel.add(rim);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(ENGINE_FLYWHEEL_RADIUS - 0.62, 0.035, 6, 48),
    materials.brass,
  );
  flywheel.add(innerRing);

  const spokeGeometry = new THREE.BoxGeometry(0.14, 2.3, 0.17);
  for (let i = 0; i < 12; i += 1) {
    const holder = new THREE.Group();
    holder.rotation.z = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeometry, materials.iron);
    spoke.position.y = 1.18;
    spoke.castShadow = true;
    holder.add(spoke);
    flywheel.add(holder);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.25, 24),
    materials.brass,
  );
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  flywheel.add(hub);

  const crankBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.48, 16),
    materials.ironDark,
  );
  crankBoss.rotation.x = Math.PI / 2;
  crankBoss.position.set(ENGINE_CRANK_RADIUS, 0, 0.36);
  crankBoss.castShadow = true;
  flywheel.add(crankBoss);

  const crankPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.92, 12),
    materials.brass,
  );
  crankPin.name = 'stage3-crank-pin';
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(ENGINE_CRANK_RADIUS, 0, DRIVE_Z);
  crankPin.castShadow = true;
  flywheel.add(crankPin);

  engine.add(flywheel);

  // 汽缸与活塞支架
  for (const localX of [5.35, 7.35]) {
    addBox(engine, materials.iron, [0.58, 4.2, 0.7], [localX, 2.1, DRIVE_Z]);
  }
  addBox(engine, materials.ironDark, [2.8, 0.42, 1.4], [CYLINDER_LOCAL_X, 4.25, DRIVE_Z]);
  addBox(engine, materials.copper, [1.05, 0.42, 1.15], [CYLINDER_LOCAL_X, 4.48, DRIVE_Z]);

  // 活塞汽缸本体（轴向 x）
  const cylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, CYLINDER_LENGTH, 24),
    materials.iron,
  );
  cylinder.name = 'stage3-engine-cylinder';
  cylinder.rotation.z = Math.PI / 2;
  cylinder.position.set(CYLINDER_LOCAL_X, 5, DRIVE_Z);
  cylinder.castShadow = true;
  cylinder.receiveShadow = true;
  engine.add(cylinder);

  for (const localX of [CYLINDER_LOCAL_X - CYLINDER_LENGTH / 2, CYLINDER_LOCAL_X + CYLINDER_LENGTH / 2]) {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.18, 20),
      materials.brass,
    );
    flange.rotation.z = Math.PI / 2;
    flange.position.set(localX, 5, DRIVE_Z);
    engine.add(flange);
  }

  // 汽缸上的铜箍，强化横向机械轮廓
  const bandGeometry = new THREE.CylinderGeometry(0.75, 0.75, 0.07, 24);
  for (const localX of [5.55, 6.4, 7.25]) {
    const band = new THREE.Mesh(bandGeometry, materials.copper);
    band.rotation.z = Math.PI / 2;
    band.position.set(localX, 5, DRIVE_Z);
    band.castShadow = true;
    engine.add(band);
  }

  // 汽缸顶部进汽管与阀门
  const steamPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.35, 14),
    materials.pipe,
  );
  steamPipe.position.set(CYLINDER_LOCAL_X, 6.05, DRIVE_Z - 0.2);
  steamPipe.castShadow = true;
  engine.add(steamPipe);

  const valveWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.055, 8, 20),
    materials.brass,
  );
  valveWheel.rotation.x = Math.PI / 2;
  valveWheel.position.set(CYLINDER_LOCAL_X, 6.72, DRIVE_Z - 0.2);
  engine.add(valveWheel);

  // 十字头导轨
  for (const yOffset of [-0.62, 0.62]) {
    addBox(
      engine,
      materials.ironDark,
      [2.35, 0.18, 0.22],
      [(CROSSHEAD_MIN_LOCAL_X + CROSSHEAD_MAX_LOCAL_X) / 2, 5 + yOffset, DRIVE_Z],
    );
  }

  const crosshead = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.66),
    materials.iron,
  );
  crosshead.name = 'stage3-crosshead';
  crosshead.position.set(CROSSHEAD_MAX_LOCAL_X, 5, DRIVE_Z);
  crosshead.castShadow = true;
  engine.add(crosshead);

  const crossheadPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.7, 12),
    materials.brass,
  );
  crossheadPin.rotation.x = Math.PI / 2;
  crosshead.add(crossheadPin);

  // 活塞杆：可见段从十字头伸进汽缸
  const pistonRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 1.9, 12),
    materials.brass,
  );
  pistonRod.name = 'stage3-piston-rod';
  pistonRod.rotation.z = Math.PI / 2;
  pistonRod.position.set(CROSSHEAD_MAX_LOCAL_X + 0.95, 5, DRIVE_Z);
  pistonRod.castShadow = true;
  engine.add(pistonRod);

  // 曲柄连杆
  const connectingRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, ENGINE_ROD_LENGTH, 12),
    materials.iron,
  );
  connectingRod.name = 'stage3-connecting-rod';
  connectingRod.position.set(0, 5, DRIVE_Z);
  connectingRod.castShadow = true;
  engine.add(connectingRod);

  const rodJointGeometry = new THREE.CylinderGeometry(0.18, 0.18, 0.16, 12);
  for (const localY of [-1.8, 1.8]) {
    const joint = new THREE.Mesh(rodJointGeometry, materials.brass);
    joint.position.y = localY;
    joint.castShadow = true;
    connectingRod.add(joint);
  }

  // 飞轮轮毂上的小检修台阶与护板
  addBox(engine, materials.ironDark, [1.6, 0.16, 0.9], [1.2, 0.64, 1.18]);
  addBox(engine, materials.brass, [1.0, 0.05, 0.18], [1.2, 0.735, 1.58]);

  // 机组前侧的矮护栏：只护住底座，不遮挡飞轮与汽缸
  for (const localX of [-0.7, 1.6, 3.6, 5.8, 8.0]) {
    addBox(engine, materials.ironDark, [0.07, 0.82, 0.07], [localX, 0.41, 1.43]);
  }
  addBox(engine, materials.ironDark, [8.8, 0.06, 0.06], [3.65, 0.82, 1.43]);
  addBox(engine, materials.brass, [8.8, 0.035, 0.035], [3.65, 0.88, 1.43]);

  return { flywheel, crosshead, pistonRod, connectingRod };
}

// ---------------------------------------------------------------------------
// 24 齿啮合齿轮
// ---------------------------------------------------------------------------
interface MediumGearHandle {
  gear: THREE.Group;
}

function buildMediumGear(root: THREE.Group, materials: FactoryMaterials): MediumGearHandle {
  const gearGroup = new THREE.Group();
  gearGroup.name = 'stage3-medium-gear';
  gearGroup.position.set(
    MEDIUM_GEAR_POSITION[0],
    MEDIUM_GEAR_POSITION[1],
    MEDIUM_GEAR_POSITION[2],
  );

  const gearMesh = new THREE.Mesh(
    createGearGeometry(
      MEDIUM_GEAR_TEETH,
      MEDIUM_GEAR_ROOT_RADIUS,
      MEDIUM_GEAR_TIP_RADIUS,
      MEDIUM_GEAR_THICKNESS,
    ),
    materials.iron,
  );
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  gearGroup.add(gearMesh);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.95, 20),
    materials.copper,
  );
  hub.rotation.x = Math.PI / 2;
  gearGroup.add(hub);

  // 同轴小皮带轮，位于齿轮后侧
  const pulley = new THREE.Group();
  pulley.position.z = -1.5;
  const pulleyRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.08, 8, 24),
    materials.brass,
  );
  pulley.add(pulleyRim);
  for (let i = 0; i < 4; i += 1) {
    const holder = new THREE.Group();
    holder.rotation.z = (i / 4) * Math.PI * 2;
    const spoke = new THREE.Mesh(UNIT_BOX, materials.brass);
    spoke.scale.set(0.06, 1.5, 0.08);
    spoke.position.y = 0.75;
    holder.add(spoke);
    pulley.add(holder);
  }
  const pulleyHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.3, 12),
    materials.brass,
  );
  pulleyHub.rotation.x = Math.PI / 2;
  pulley.add(pulleyHub);
  gearGroup.add(pulley);

  root.add(gearGroup);

  // 齿轮轴承架
  const frame = new THREE.Group();
  frame.name = 'stage3-medium-gear-frame';
  frame.position.set(MEDIUM_GEAR_POSITION[0], 0, -2.7);
  root.add(frame);

  addBox(frame, materials.ironDark, [3.2, 0.5, 2.0], [0, 0.25, 0]);
  for (const localX of [-0.8, 0.8]) {
    addBox(frame, materials.iron, [0.7, 4.75, 0.72], [localX, 2.45, 0]);
    addBeamBetween(
      frame,
      materials.ironDark,
      new THREE.Vector3(localX * 2.1, 0.55, 0.45),
      new THREE.Vector3(localX * 0.45, 4.15, 0.2),
      0.16,
      0.2,
    );
  }
  addBox(frame, materials.ironDark, [2.2, 0.5, 0.9], [0, 4.85, 0]);
  addBox(frame, materials.copper, [1.0, 0.7, 0.9], [0, 5.25, 0.2]);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 2.8, 16),
    materials.iron,
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 5.6, -0.9);
  shaft.castShadow = true;
  frame.add(shaft);

  return { gear: gearGroup };
}

// ---------------------------------------------------------------------------
// 高位横向传动轴与吊架
// ---------------------------------------------------------------------------
interface LineShaftHandle {
  rotatingGroup: THREE.Group;
}

function buildLineShaft(root: THREE.Group, materials: FactoryMaterials): LineShaftHandle {
  const centerX = (LINE_SHAFT.startX + LINE_SHAFT.endX) / 2;
  const length = LINE_SHAFT.endX - LINE_SHAFT.startX;

  // 承重钢梁
  const beam = addBox(
    root,
    materials.ironDark,
    [length + 1, 0.45, 0.45],
    [centerX, 11.3, LINE_SHAFT.center[2]],
  );
  beam.name = 'stage3-line-shaft-beam';

  for (const localX of [5, 13, 21]) {
    addBox(root, materials.ironDark, [0.22, 2.8, 0.22], [localX, 9.9, LINE_SHAFT.center[2]]);
    addBox(root, materials.iron, [0.58, 0.42, 0.58], [localX, 8.5, LINE_SHAFT.center[2]]);
    addBox(root, materials.brass, [0.24, 0.12, 0.24], [localX, 8.77, LINE_SHAFT.center[2]]);
  }

  const rotatingGroup = new THREE.Group();
  rotatingGroup.name = 'stage3-line-shaft';
  rotatingGroup.position.set(0, LINE_SHAFT.center[1], LINE_SHAFT.center[2]);
  root.add(rotatingGroup);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(LINE_SHAFT.radius, LINE_SHAFT.radius, length, 18),
    materials.iron,
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = centerX;
  shaft.castShadow = true;
  rotatingGroup.add(shaft);

  for (const localX of [5, 13, 21]) {
    const pulley = new THREE.Group();
    pulley.position.x = localX;

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.065, 8, 24),
      materials.brass,
    );
    rim.rotation.y = Math.PI / 2;
    pulley.add(rim);

    for (let i = 0; i < 4; i += 1) {
      const holder = new THREE.Group();
      holder.rotation.x = (i / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(UNIT_BOX, materials.brass);
      spoke.scale.set(0.06, 0.06, 1.05);
      spoke.position.z = 0.52;
      holder.add(spoke);
      pulley.add(holder);
    }

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.35, 12),
      materials.copper,
    );
    hub.rotation.z = Math.PI / 2;
    pulley.add(hub);
    rotatingGroup.add(pulley);
  }

  // 轴端联轴器
  const coupling = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.5, 16),
    materials.copper,
  );
  coupling.rotation.z = Math.PI / 2;
  coupling.position.x = LINE_SHAFT.endX - 0.2;
  rotatingGroup.add(coupling);

  return { rotatingGroup };
}
