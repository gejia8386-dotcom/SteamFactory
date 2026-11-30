import * as THREE from 'three';
import { addBeamBetween, addBox } from './geometry';
import { COAL_PILE, COAL_SHED, CONVEYOR } from './layout';
import type { FactoryMaterials } from './factory';

export interface CoalSystemDebugState {
  beltOffset: number;
  headDrumAngle: number;
  tailDrumAngle: number;
  coalXs: readonly number[];
  spinPhase: number;
}

export interface CoalSystemHandle {
  update(delta: number, drive: number): void;
  getDebugState(): CoalSystemDebugState;
}

const BELT_START = CONVEYOR.startX;
const BELT_END = CONVEYOR.endX;
const BELT_CENTER_X = (BELT_START + BELT_END) / 2;
const BELT_LENGTH = BELT_END - BELT_START;

interface BeltCoalData {
  x: number;
  z: number;
  scale: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  spin: number;
}

export function buildCoalSystem(
  root: THREE.Group,
  materials: FactoryMaterials,
): CoalSystemHandle {
  const group = new THREE.Group();
  group.name = 'stage3-coal-system';
  root.add(group);

  buildConveyor(group, materials);
  const drums = buildDrums(group, materials);
  const beltCoal = buildBeltCoal(group, materials);
  buildDischarge(group, materials);
  buildCoalPile(group, materials);
  buildCoalShed(group, materials);

  const beltMap = materials.belt.map;
  const dummy = new THREE.Object3D();

  const beltCoalData: BeltCoalData[] = [];
  for (let i = 0; i < beltCoal.count; i += 1) {
    beltCoalData.push({
      x: BELT_START + 0.6 + Math.random() * (BELT_LENGTH - 1.2),
      z: CONVEYOR.centerZ + (Math.random() - 0.5) * 0.86,
      scale: 0.22 + Math.random() * 0.3,
      rotationX: Math.random() * Math.PI,
      rotationY: Math.random() * Math.PI,
      rotationZ: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 1.8,
    });
  }

  const writeBeltCoal = (spinPhase: number): void => {
    for (let i = 0; i < beltCoalData.length; i += 1) {
      const item = beltCoalData[i];
      dummy.position.set(item.x, CONVEYOR.beltY + 0.16 + item.scale * 0.35, item.z);
      dummy.rotation.set(
        item.rotationX,
        item.rotationY,
        item.rotationZ + spinPhase * item.spin,
      );
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      beltCoal.setMatrixAt(i, dummy.matrix);
    }
    beltCoal.instanceMatrix.needsUpdate = true;
  };

  let spinPhase = 0;
  writeBeltCoal(spinPhase);

  return {
    update(delta: number, drive: number): void {
      const clampedDrive = THREE.MathUtils.clamp(drive, 0, 1);

      if (clampedDrive > 0) {
        // 橡胶皮带表面的横向防滑纹随驱动值滚动；停机时完全冻结。
        if (beltMap) {
          beltMap.offset.x =
            (beltMap.offset.x - delta * 0.7 * clampedDrive + 1) % 1;
        }

        // 主、从动滚筒与皮带线速度同步。
        const drumSpin =
          (CONVEYOR.speed / CONVEYOR.drumRadius) * delta * clampedDrive;
        drums.head.rotation.z += drumSpin;
        drums.tail.rotation.z += drumSpin;

        for (const item of beltCoalData) {
          item.x += CONVEYOR.speed * delta * clampedDrive;
          if (item.x > BELT_END + 0.3) {
            item.x = BELT_START - 0.3;
          }
        }

        // 煤块的视觉翻转也受同一驱动值控制，避免皮带停下后煤块还自转。
        spinPhase += delta * clampedDrive;
      }

      writeBeltCoal(spinPhase);
    },
    getDebugState(): CoalSystemDebugState {
      return {
        beltOffset: beltMap?.offset.x ?? 0,
        headDrumAngle: drums.head.rotation.z,
        tailDrumAngle: drums.tail.rotation.z,
        coalXs: beltCoalData.slice(0, 4).map((item) => item.x),
        spinPhase,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 传送带机架 / 皮带
// ---------------------------------------------------------------------------
function buildConveyor(parent: THREE.Group, materials: FactoryMaterials): void {
  // 纵向主梁
  for (const z of [CONVEYOR.centerZ - 0.92, CONVEYOR.centerZ + 0.92]) {
    addBox(
      parent,
      materials.ironDark,
      [BELT_LENGTH + 0.4, 0.34, 0.2],
      [BELT_CENTER_X, 1.18, z],
    );
  }

  // 底部横梁
  for (let i = 0; i <= 5; i += 1) {
    const x = BELT_START + (BELT_LENGTH / 5) * i;
    addBox(parent, materials.iron, [0.22, 0.18, 1.95], [x, 0.65, CONVEYOR.centerZ]);
  }

  // 支腿与斜撑
  for (let i = 0; i <= 4; i += 1) {
    const x = BELT_START + (BELT_LENGTH / 4) * i;
    for (const z of [CONVEYOR.centerZ - 0.72, CONVEYOR.centerZ + 0.72]) {
      addBox(parent, materials.ironDark, [0.18, 1.15, 0.18], [x, 0.575, z]);
      addBeamBetween(
        parent,
        materials.ironDark,
        new THREE.Vector3(x - 0.5, 0.16, z),
        new THREE.Vector3(x + 0.45, 0.9, z),
        0.12,
        0.14,
      );
    }
  }

  // 皮带底托
  addBox(
    parent,
    materials.ironDark,
    [BELT_LENGTH, 0.12, CONVEYOR.beltWidth],
    [BELT_CENTER_X, CONVEYOR.beltY - 0.08, CONVEYOR.centerZ],
  );

  const beltGeometry = new THREE.PlaneGeometry(BELT_LENGTH, CONVEYOR.beltWidth);
  const belt = new THREE.Mesh(beltGeometry, materials.belt);
  belt.name = 'stage3-conveyor-belt';
  belt.rotation.x = -Math.PI / 2;
  belt.position.set(BELT_CENTER_X, CONVEYOR.beltY, CONVEYOR.centerZ);
  belt.receiveShadow = true;
  parent.add(belt);

  // 皮带两侧的低护边，避免煤块在视觉上滑出
  for (const zOffset of [-0.86, 0.86]) {
    addBox(
      parent,
      materials.iron,
      [BELT_LENGTH, 0.22, 0.08],
      [BELT_CENTER_X, CONVEYOR.beltY + 0.1, CONVEYOR.centerZ + zOffset],
    );
  }
}

// ---------------------------------------------------------------------------
// 主 / 从动滚筒
// ---------------------------------------------------------------------------
interface DrumHandle {
  head: THREE.Group;
  tail: THREE.Group;
}

function buildDrums(parent: THREE.Group, materials: FactoryMaterials): DrumHandle {
  const head = createDrum(
    parent,
    materials,
    BELT_END,
    CONVEYOR.centerZ,
    'stage3-head-drum',
  );
  const tail = createDrum(
    parent,
    materials,
    BELT_START,
    CONVEYOR.centerZ,
    'stage3-tail-drum',
  );
  return { head, tail };
}

function createDrum(
  parent: THREE.Group,
  materials: FactoryMaterials,
  x: number,
  z: number,
  name: string,
): THREE.Group {
  const drum = new THREE.Group();
  drum.name = name;
  drum.position.set(x, 1.0, z);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(
      CONVEYOR.drumRadius,
      CONVEYOR.drumRadius,
      CONVEYOR.drumLength,
      20,
    ),
    materials.iron,
  );
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  drum.add(body);

  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, CONVEYOR.drumLength + 0.35, 12),
    materials.brass,
  );
  axle.rotation.x = Math.PI / 2;
  drum.add(axle);

  // 四条纵向凸棱，让滚筒转动在视觉上可辨
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, CONVEYOR.drumLength + 0.05),
      materials.ironDark,
    );
    strip.position.set(
      Math.cos(angle) * CONVEYOR.drumRadius,
      Math.sin(angle) * CONVEYOR.drumRadius,
      0,
    );
    strip.rotation.z = angle;
    drum.add(strip);
  }

  parent.add(drum);
  return drum;
}

// ---------------------------------------------------------------------------
// 皮带上的煤块
// ---------------------------------------------------------------------------
function buildBeltCoal(
  parent: THREE.Group,
  materials: FactoryMaterials,
): THREE.InstancedMesh {
  const coalGeometry = new THREE.DodecahedronGeometry(0.3, 0);
  const coal = new THREE.InstancedMesh(coalGeometry, materials.coal, 32);
  coal.name = 'stage3-conveyor-coal';
  coal.castShadow = true;
  coal.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(coal);
  return coal;
}

// ---------------------------------------------------------------------------
// 卸料斗、煤箱与运煤手车
// ---------------------------------------------------------------------------
function buildDischarge(parent: THREE.Group, materials: FactoryMaterials): void {
  const hopperMaterial = materials.ironDark.clone();
  hopperMaterial.side = THREE.DoubleSide;

  const hopper = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 0.55, 1.65, 4, 1, true),
    hopperMaterial,
  );
  hopper.rotation.y = Math.PI / 4;
  hopper.position.set(-13.75, 2.05, CONVEYOR.centerZ);
  hopper.castShadow = true;
  parent.add(hopper);

  // 料斗顶部方框
  for (const zOffset of [-1.15, 1.15]) {
    addBox(parent, materials.iron, [2.3, 0.12, 0.12], [-13.75, 2.86, CONVEYOR.centerZ + zOffset]);
  }
  for (const xOffset of [-1.15, 1.15]) {
    addBox(parent, materials.iron, [0.12, 0.12, 2.3], [-13.75 + xOffset, 2.86, CONVEYOR.centerZ]);
  }

  // 料斗支架
  for (const xOffset of [-0.9, 0.9]) {
    for (const zOffset of [-0.9, 0.9]) {
      addBox(parent, materials.ironDark, [0.14, 1.35, 0.14], [-13.75 + xOffset, 0.675, CONVEYOR.centerZ + zOffset]);
    }
  }

  // 下料槽通向前方煤箱
  addBeamBetween(
    parent,
    materials.woodDark,
    new THREE.Vector3(-13.75, 1.35, CONVEYOR.centerZ),
    new THREE.Vector3(-13.2, 0.8, 7.35),
    0.85,
    0.75,
  );

  const bin = new THREE.Group();
  bin.name = 'stage3-coal-bin';
  bin.position.set(-13.2, 0, 7.2);
  parent.add(bin);
  addBox(bin, materials.woodDark, [2.0, 0.15, 1.2], [0, 0.08, 0]);
  addBox(bin, materials.wood, [2.0, 0.75, 0.1], [0, 0.5, -0.55]);
  addBox(bin, materials.wood, [2.0, 0.75, 0.1], [0, 0.5, 0.55]);
  addBox(bin, materials.wood, [0.1, 0.75, 1.1], [-0.95, 0.5, 0]);
  addBox(bin, materials.wood, [0.1, 0.75, 1.1], [0.95, 0.5, 0]);
  const binCoal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), materials.coal);
  binCoal.scale.set(1.5, 0.7, 1);
  binCoal.position.set(0, 0.78, 0);
  bin.add(binCoal);

  // 运煤手车
  const cart = new THREE.Group();
  cart.name = 'stage3-coal-cart';
  cart.position.set(-11.8, 0, 6.4);
  parent.add(cart);

  addBox(cart, materials.wood, [1.8, 0.16, 1.15], [0, 0.55, 0]);
  for (const xOffset of [-0.78, 0.78]) {
    addBox(cart, materials.woodDark, [0.1, 0.6, 1.15], [xOffset, 0.85, 0]);
  }
  for (const zOffset of [-0.48, 0.48]) {
    addBox(cart, materials.woodDark, [1.65, 0.55, 0.1], [0, 0.85, zOffset]);
  }
  for (const xOffset of [-0.58, 0.58]) {
    for (const zOffset of [-0.62, 0.62]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.27, 0.14, 16),
        materials.ironDark,
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(xOffset, 0.27, zOffset);
      wheel.castShadow = true;
      cart.add(wheel);
    }
  }
  for (const zOffset of [-0.5, 0.5]) {
    addBeamBetween(
      cart,
      materials.iron,
      new THREE.Vector3(0.8, 0.75, zOffset),
      new THREE.Vector3(1.55, 1.2, zOffset),
      0.08,
      0.08,
    );
  }
  const cartCoal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), materials.coal);
  cartCoal.scale.set(1.5, 0.7, 0.85);
  cartCoal.position.set(0, 0.95, 0);
  cart.add(cartCoal);
}

// ---------------------------------------------------------------------------
// 前场煤堆
// ---------------------------------------------------------------------------
function buildCoalPile(parent: THREE.Group, materials: FactoryMaterials): void {
  const pile = new THREE.Group();
  pile.name = 'stage3-coal-pile';
  pile.position.set(COAL_PILE.center[0], 0, COAL_PILE.center[2]);
  parent.add(pile);

  // 上半球煤堆，底部贴地，避免大型多面体沉入地面
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(COAL_PILE.radius, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    materials.coal,
  );
  mound.scale.set(1.06, 0.62, 0.96);
  mound.position.y = 0.06;
  mound.castShadow = true;
  mound.receiveShadow = true;
  pile.add(mound);

  // 木托盘，让煤堆有明确的堆放边界
  addBox(pile, materials.woodDark, [5.0, 0.1, 4.4], [0, 0.05, 0]);

  const lumpGeometry = new THREE.DodecahedronGeometry(0.34, 0);
  const lumps = new THREE.InstancedMesh(lumpGeometry, materials.coal, 58);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 58; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * COAL_PILE.radius * 0.86;
    const normalizedRadius = radius / COAL_PILE.radius;
    const height = (1 - normalizedRadius * normalizedRadius) * 1.18;

    dummy.position.set(
      Math.cos(angle) * radius,
      0.16 + Math.random() * 0.32 + height,
      Math.sin(angle) * radius,
    );
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    dummy.scale.setScalar(0.28 + Math.random() * 0.42);
    dummy.updateMatrix();
    lumps.setMatrixAt(i, dummy.matrix);
  }

  lumps.castShadow = true;
  pile.add(lumps);

  // 煤堆后的木挡板
  addBox(pile, materials.woodDark, [4.8, 0.8, 0.18], [0, 0.4, 2.35]);
  for (const xOffset of [-2.05, 0, 2.05]) {
    addBox(pile, materials.wood, [0.16, 1.0, 0.16], [xOffset, 0.5, 2.35]);
  }
}

// ---------------------------------------------------------------------------
// 后场煤棚与煤袋
// ---------------------------------------------------------------------------
function buildCoalShed(parent: THREE.Group, materials: FactoryMaterials): void {
  const shed = new THREE.Group();
  shed.name = 'stage3-coal-shed';
  shed.position.set(COAL_SHED.center[0], 0, COAL_SHED.center[2]);
  parent.add(shed);

  addBox(shed, materials.woodDark, [COAL_SHED.width, 0.12, COAL_SHED.depth], [0, 0.08, 0]);

  for (const xOffset of [-1.9, 1.9]) {
    for (const zOffset of [-1.3, 1.3]) {
      addBox(shed, materials.wood, [0.2, 2.2, 0.2], [xOffset, 1.1, zOffset]);
    }
  }
  addBox(shed, materials.woodDark, [4.1, 0.14, 0.12], [0, 1.65, -1.3]);
  addBox(shed, materials.woodDark, [4.1, 0.14, 0.12], [0, 1.65, 1.3]);

  // 背板与侧板，让煤棚不再像一张桌子
  addBox(shed, materials.woodDark, [4.3, 1.25, 0.12], [0, 0.8, -1.45]);
  for (const xOffset of [-2.05, 2.05]) {
    addBox(shed, materials.woodDark, [0.12, 0.95, 2.65], [xOffset, 0.6, 0]);
  }
  addBox(shed, materials.wood, [4.2, 0.16, 0.12], [0, 0.48, 1.35]);
  addBox(shed, materials.woodDark, [0.16, 0.9, 0.16], [-2.05, 0.55, 1.35]);
  addBox(shed, materials.woodDark, [0.16, 0.9, 0.16], [2.05, 0.55, 1.35]);

  // 斜屋面
  const roof = addBox(shed, materials.woodDark, [4.4, 0.14, 3.4], [0, 2.35, 0]);
  roof.rotation.x = 0.07;
  addBox(shed, materials.wood, [4.5, 0.1, 0.14], [0, 2.46, -1.35]);

  // 低矮煤堆与煤袋
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), materials.coal);
  coal.scale.set(1.8, 0.55, 1.1);
  coal.position.set(0.5, 0.35, 0.1);
  shed.add(coal);

  for (const [xOffset, zOffset] of [
    [-1.2, 0.2],
    [-0.5, -0.55],
    [1.1, 0.55],
  ]) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), materials.woodDark);
    sack.scale.set(0.75, 1.0, 0.7);
    sack.position.set(xOffset, 0.42, zOffset);
    sack.castShadow = true;
    shed.add(sack);
  }
}
