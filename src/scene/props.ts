import * as THREE from 'three';
import { addBeamBetween, addBox } from './geometry';
import { MAINTENANCE, STORAGE } from './layout';
import type { FactoryMaterials } from './factory';

/**
 * 仓储道具与检修区静态陈设。
 * 本模块不包含逐帧动画，全部对象都挂在 factory root 下，
 * 由现有的 dispose 遍历统一释放。
 */
export function buildProps(root: THREE.Group, materials: FactoryMaterials): void {
  buildStorage(root, materials);
  buildMaintenancePlatform(root, materials);
}

// ---------------------------------------------------------------------------
// 仓储区
// ---------------------------------------------------------------------------
function buildStorage(parent: THREE.Group, materials: FactoryMaterials): void {
  const storage = new THREE.Group();
  storage.name = 'stage3-storage';
  parent.add(storage);

  const crateSpecs: Array<[number, number, number, number, number, number]> = [
    [STORAGE.crates[0][0], STORAGE.crates[0][2], 2.1, 1.6, 1.2, 0.12],
    [STORAGE.crates[1][0], STORAGE.crates[1][2], 1.55, 1.3, 0.95, -0.32],
    [STORAGE.crates[2][0], STORAGE.crates[2][2], 1.75, 1.4, 1.05, 0.58],
    [STORAGE.crates[3][0], STORAGE.crates[3][2], 1.85, 1.2, 1.28, -0.2],
  ];

  crateSpecs.forEach(([x, z, width, depth, height, rotation]) => {
    createCrate(storage, materials, x, z, width, depth, height, rotation);
  });

  // 油桶托盘
  addBox(
    storage,
    materials.woodDark,
    [2.5, 0.1, 2.3],
    [STORAGE.barrels[1][0], 0.05, STORAGE.barrels[1][2] - 0.35],
  );

  STORAGE.barrels.forEach(([x, _y, z], index) => {
    createBarrel(storage, materials, x, z, 0.9 + (index % 2) * 0.1);
  });

  // 工业工具箱
  const chest = new THREE.Group();
  chest.position.set(15.0, 0, 11.1);
  chest.rotation.y = -0.18;
  storage.add(chest);
  addBox(chest, materials.copper, [0.95, 0.46, 0.52], [0, 0.31, 0]);
  addBox(chest, materials.brass, [0.98, 0.06, 0.55], [0, 0.56, 0]);
  addBox(chest, materials.ironDark, [0.2, 0.05, 0.08], [0, 0.68, 0]);
  for (const xOffset of [-0.32, 0.32]) {
    addBox(chest, materials.ironDark, [0.06, 0.12, 0.06], [xOffset, 0.08, 0.16]);
  }

  // 工具柜
  const cabinet = new THREE.Group();
  cabinet.position.set(17.25, 0, 11.2);
  cabinet.rotation.y = 0.08;
  storage.add(cabinet);
  addBox(cabinet, materials.ironDark, [1.1, 1.7, 0.52], [0, 0.9, 0]);
  addBox(cabinet, materials.iron, [1.14, 0.08, 0.56], [0, 1.77, 0]);
  for (const xOffset of [-0.27, 0.27]) {
    addBox(cabinet, materials.iron, [0.49, 1.45, 0.04], [xOffset, 0.92, 0.27]);
    addBox(cabinet, materials.brass, [0.06, 0.18, 0.05], [xOffset + 0.1, 0.98, 0.31]);
  }
  for (const xOffset of [-0.45, 0.45]) {
    addBox(cabinet, materials.ironDark, [0.12, 0.12, 0.12], [xOffset, 0.06, 0.2]);
  }

  // 靠墙斜放的备用木板与短梯
  addBox(storage, materials.woodDark, [2.6, 0.1, 0.5], [13.5, 1.25, 12.4]);
  const leaning = addBox(storage, materials.wood, [0.28, 2.2, 0.12], [12.0, 1.1, 12.3]);
  leaning.rotation.z = -0.16;
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(14.0, 0, 12.35);
  ladderGroup.rotation.z = 0.12;
  storage.add(ladderGroup);
  for (const xOffset of [-0.32, 0.32]) {
    addBox(ladderGroup, materials.wood, [0.09, 2.0, 0.09], [xOffset, 1.0, 0]);
  }
  for (let i = 0; i < 5; i += 1) {
    addBox(ladderGroup, materials.woodDark, [0.7, 0.07, 0.07], [0, 0.35 + i * 0.33, 0]);
  }
}

function createCrate(
  parent: THREE.Group,
  materials: FactoryMaterials,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  rotation: number,
): void {
  const crate = new THREE.Group();
  crate.position.set(x, 0, z);
  crate.rotation.y = rotation;
  parent.add(crate);

  // 底部垫木
  for (const xOffset of [-width / 2 + 0.12, 0, width / 2 - 0.12]) {
    addBox(crate, materials.woodDark, [0.12, 0.1, depth + 0.06], [xOffset, 0.05, 0]);
  }

  // 箱体
  addBox(crate, materials.wood, [width, height, depth], [0, 0.1 + height / 2, 0]);

  // 四面加固板条
  const slatY = [0.28, 0.5, 0.72];
  for (const yFactor of slatY) {
    const y = 0.1 + height * yFactor;
    for (const zSign of [-1, 1]) {
      addBox(crate, materials.woodDark, [width + 0.02, 0.07, 0.035], [0, y, zSign * (depth / 2 + 0.02)]);
    }
    for (const xSign of [-1, 1]) {
      addBox(crate, materials.woodDark, [0.035, 0.07, depth + 0.02], [xSign * (width / 2 + 0.02), y, 0]);
    }
  }

  // 四角立木
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      addBox(
        crate,
        materials.woodDark,
        [0.09, height + 0.03, 0.09],
        [xSign * (width / 2 - 0.03), 0.1 + height / 2, zSign * (depth / 2 - 0.03)],
      );
    }
  }

  // 正面斜撑
  addBeamBetween(
    crate,
    materials.woodDark,
    new THREE.Vector3(-width / 2 + 0.12, 0.16, depth / 2 + 0.035),
    new THREE.Vector3(width / 2 - 0.12, 0.1 + height - 0.08, depth / 2 + 0.035),
    0.07,
    0.035,
  );
}

function createBarrel(
  parent: THREE.Group,
  materials: FactoryMaterials,
  x: number,
  z: number,
  scale: number,
): void {
  const barrel = new THREE.Group();
  barrel.position.set(x, 0, z);
  barrel.scale.setScalar(scale);
  parent.add(barrel);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.04, 18), materials.iron);
  body.position.y = 0.55;
  body.castShadow = true;
  barrel.add(body);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 18), materials.ironDark);
  top.position.y = 1.08;
  barrel.add(top);

  for (const y of [0.28, 0.82]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 8, 24), materials.brass);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    barrel.add(band);
  }

  const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), materials.brass);
  bung.position.set(0.16, 1.09, 0.14);
  barrel.add(bung);
}

// ---------------------------------------------------------------------------
// 仪表与检修区
// ---------------------------------------------------------------------------
function buildMaintenancePlatform(parent: THREE.Group, materials: FactoryMaterials): void {
  const platform = new THREE.Group();
  platform.name = 'stage3-maintenance-platform';
  platform.position.set(MAINTENANCE.center[0], 0, MAINTENANCE.center[2]);
  parent.add(platform);

  // 木面钢板检修台
  addBox(platform, materials.wood, [MAINTENANCE.width, 0.16, MAINTENANCE.depth], [0, 0.82, 0]);
  addBox(platform, materials.ironDark, [MAINTENANCE.width + 0.1, 0.1, 0.14], [0, 0.7, -MAINTENANCE.depth / 2 + 0.1]);
  addBox(platform, materials.ironDark, [MAINTENANCE.width + 0.1, 0.1, 0.14], [0, 0.7, MAINTENANCE.depth / 2 - 0.1]);

  for (const xOffset of [-MAINTENANCE.width / 2 + 0.2, MAINTENANCE.width / 2 - 0.2]) {
    for (const zOffset of [-MAINTENANCE.depth / 2 + 0.2, MAINTENANCE.depth / 2 - 0.2]) {
      addBox(platform, materials.ironDark, [0.16, 0.72, 0.16], [xOffset, 0.36, zOffset]);
      addBeamBetween(
        platform,
        materials.ironDark,
        new THREE.Vector3(xOffset + Math.sign(xOffset) * 0.35, 0.12, zOffset),
        new THREE.Vector3(xOffset, 0.7, zOffset),
        0.1,
        0.12,
      );
    }
  }

  // 右侧与后侧护栏
  addRailing(
    platform,
    materials.ironDark,
    new THREE.Vector3(MAINTENANCE.width / 2 - 0.08, 0.9, -MAINTENANCE.depth / 2 + 0.1),
    new THREE.Vector3(MAINTENANCE.width / 2 - 0.08, 0.9, MAINTENANCE.depth / 2 - 0.1),
    1.02,
  );
  addRailing(
    platform,
    materials.ironDark,
    new THREE.Vector3(-MAINTENANCE.width / 2 + 0.1, 0.9, MAINTENANCE.depth / 2 - 0.08),
    new THREE.Vector3(MAINTENANCE.width / 2 - 0.1, 0.9, MAINTENANCE.depth / 2 - 0.08),
    1.02,
  );

  // 检修台扶手的黄铜压条
  addBox(
    platform,
    materials.brass,
    [0.045, 0.045, MAINTENANCE.depth - 0.18],
    [MAINTENANCE.width / 2 - 0.08, 1.92, 0],
  );
  addBox(
    platform,
    materials.brass,
    [MAINTENANCE.width - 0.2, 0.045, 0.045],
    [0, 1.92, MAINTENANCE.depth / 2 - 0.08],
  );

  // 左侧三步钢梯
  for (let i = 0; i < 3; i += 1) {
    const stepX = -MAINTENANCE.width / 2 - 0.2 - i * 0.38;
    const stepTop = 0.66 - i * 0.28;
    addBox(
      platform,
      materials.ironDark,
      [0.4, 0.14, 1.45],
      [stepX, stepTop - 0.07, 0],
    );
    for (const zOffset of [-0.55, 0.55]) {
      addBox(platform, materials.iron, [0.1, stepTop, 0.1], [stepX, stepTop / 2, zOffset]);
    }
  }
  addBeamBetween(
    platform,
    materials.iron,
    new THREE.Vector3(-MAINTENANCE.width / 2 + 0.1, 1.85, -0.78),
    new THREE.Vector3(-MAINTENANCE.width / 2 - 1.15, 0.72, -0.78),
    0.075,
    0.075,
  );

  // 仪表板
  buildInstrumentBoard(platform, materials);

  // 工作台、台钳和零散维修工具
  buildWorkbench(platform, materials);

  // 检修工具箱
  const toolChest = new THREE.Group();
  toolChest.position.set(2.15, 0.9, 1.0);
  platform.add(toolChest);
  addBox(toolChest, materials.copper, [0.9, 0.42, 0.5], [0, 0.21, 0]);
  addBox(toolChest, materials.brass, [0.92, 0.05, 0.52], [0, 0.45, 0]);
  addBox(toolChest, materials.ironDark, [0.18, 0.05, 0.07], [0, 0.53, 0]);
}

function addRailing(
  parent: THREE.Group,
  material: THREE.Material,
  start: THREE.Vector3,
  end: THREE.Vector3,
  height: number,
): void {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const segments = Math.max(1, Math.round(length / 1.45));
  const postMaterial = material;

  for (let i = 0; i <= segments; i += 1) {
    const point = start.clone().addScaledVector(direction, i / segments);
    addBox(parent, postMaterial, [0.075, height, 0.075], [point.x, point.y + height / 2, point.z]);
  }

  const topStart = start.clone().add(new THREE.Vector3(0, height, 0));
  const topEnd = end.clone().add(new THREE.Vector3(0, height, 0));
  addBeamBetween(parent, material, topStart, topEnd, 0.075, 0.075);

  const midStart = start.clone().add(new THREE.Vector3(0, height * 0.55, 0));
  const midEnd = end.clone().add(new THREE.Vector3(0, height * 0.55, 0));
  addBeamBetween(parent, material, midStart, midEnd, 0.06, 0.06);
}

function buildInstrumentBoard(parent: THREE.Group, materials: FactoryMaterials): void {
  const board = new THREE.Group();
  board.name = 'stage3-instrument-board';
  board.position.set(1.0, 0.9, 1.35);
  parent.add(board);

  addBox(board, materials.ironDark, [1.8, 1.25, 0.14], [0, 1.0, 0]);
  for (const xOffset of [-0.72, 0.72]) {
    addBox(board, materials.iron, [0.08, 0.4, 0.08], [xOffset, 0.2, 0]);
  }
  addBox(board, materials.brass, [1.84, 0.06, 0.16], [0, 1.64, 0]);
  addBox(board, materials.brass, [1.84, 0.06, 0.16], [0, 0.36, 0]);

  // 三块压力表
  const gaugePositions: Array<[number, number]> = [
    [-0.52, 1.13],
    [0, 1.08],
    [0.52, 1.13],
  ];
  for (const [x, y] of gaugePositions) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 18), materials.brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y, 0.1);
    board.add(rim);

    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 18), materials.ironDark);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(x, y, 0.145);
    board.add(dial);

    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.02), materials.copper);
    needle.position.set(x, y + 0.035, 0.16);
    needle.rotation.z = -0.5 + (x + 0.52) * 0.4;
    board.add(needle);

    for (let tick = 0; tick < 4; tick += 1) {
      const angle = -Math.PI * 0.75 + tick * 0.5;
      const tickMark = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.035, 0.012), materials.brass);
      tickMark.position.set(
        x + Math.cos(angle) * 0.095,
        y + Math.sin(angle) * 0.095,
        0.158,
      );
      tickMark.rotation.z = angle + Math.PI / 2;
      board.add(tickMark);
    }
  }

  // 仪表板下方的两根小管道与阀门
  for (const x of [-0.58, 0.58]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), materials.pipe);
    pipe.position.set(x, 0.72, -0.02);
    board.add(pipe);
  }
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16), materials.brass);
  valve.rotation.x = Math.PI / 2;
  valve.position.set(0.58, 0.4, 0.1);
  board.add(valve);
}

function buildWorkbench(parent: THREE.Group, materials: FactoryMaterials): void {
  const bench = new THREE.Group();
  bench.name = 'stage3-workbench';
  bench.position.set(-1.65, 0.9, 0.35);
  parent.add(bench);

  addBox(bench, materials.wood, [2.1, 0.12, 0.75], [0, 0.6, 0]);
  for (const xOffset of [-0.85, 0.85]) {
    for (const zOffset of [-0.3, 0.3]) {
      addBox(bench, materials.woodDark, [0.12, 0.6, 0.12], [xOffset, 0.3, zOffset]);
    }
  }
  addBox(bench, materials.woodDark, [1.8, 0.08, 0.6], [0, 0.16, 0]);

  // 台钳
  const vice = new THREE.Group();
  vice.position.set(-0.6, 0.72, 0);
  bench.add(vice);
  addBox(vice, materials.iron, [0.35, 0.18, 0.25], [0, 0, 0]);
  addBox(vice, materials.ironDark, [0.12, 0.22, 0.24], [0.2, 0.06, 0]);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 10), materials.brass);
  screw.rotation.z = Math.PI / 2;
  screw.position.set(0.35, 0, 0);
  vice.add(screw);

  // 铁锤
  const hammer = new THREE.Group();
  hammer.position.set(0.55, 0.76, 0.05);
  hammer.rotation.y = 0.45;
  bench.add(hammer);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.65, 10), materials.woodDark);
  handle.rotation.z = Math.PI / 2;
  hammer.add(handle);
  addBox(hammer, materials.iron, [0.18, 0.16, 0.12], [-0.3, 0, 0]);

  // 扳手
  const wrench = new THREE.Group();
  wrench.position.set(0.15, 0.74, 0.28);
  wrench.rotation.y = -0.35;
  bench.add(wrench);
  addBox(wrench, materials.iron, [0.55, 0.05, 0.06], [0, 0, 0]);
  addBox(wrench, materials.iron, [0.12, 0.05, 0.14], [-0.27, 0, 0]);
  addBox(wrench, materials.iron, [0.12, 0.05, 0.14], [0.27, 0, 0]);

  // 油壶
  const oilCan = new THREE.Group();
  oilCan.position.set(0.85, 0.72, -0.18);
  bench.add(oilCan);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 12), materials.copper);
  can.position.y = 0.13;
  oilCan.add(can);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.4, 8), materials.brass);
  spout.rotation.z = 0.65;
  spout.position.set(-0.16, 0.27, 0);
  oilCan.add(spout);

  // 台面下的工具箱与散落零件
  addBox(bench, materials.copper, [0.7, 0.28, 0.42], [-0.3, 0.34, 0]);
  addBox(bench, materials.ironDark, [0.2, 0.1, 0.15], [0.55, 0.2, 0.12]);
  addBox(bench, materials.brass, [0.14, 0.06, 0.1], [0.75, 0.19, -0.05]);
}
