import * as THREE from 'three';
import { addBeamBetween, addBox } from './geometry';
import { HIGH_CATWALK, PIPE_SUPPORT, ZONES } from './layout';
import type { Bounds2, ZoneSpace } from './layout';
import type { FactoryMaterials } from './factory';

/**
 * 厂房空间结构：屋顶桁架、高位检修走道、钢梯、管道支架与地面分区。
 * 全部为静态程序化几何体，不参与逐帧动画。
 */
export function buildStructure(root: THREE.Group, materials: FactoryMaterials): void {
  buildRoofTrusses(root, materials);
  buildHighBeams(root, materials);
  buildCatwalk(root, materials);
  buildCatwalkStairs(root, materials);
  buildPipeSupports(root, materials);
  buildFloorZones(root);
}

// ---------------------------------------------------------------------------
// 后场屋顶桁架
// ---------------------------------------------------------------------------
function buildRoofTrusses(parent: THREE.Group, materials: FactoryMaterials): void {
  const trussGroup = new THREE.Group();
  trussGroup.name = 'stage3-roof-trusses';
  parent.add(trussGroup);

  const trussXs = [-12, 0, 12, 24];
  const chordStartZ = -29.5;
  const chordEndZ = -17.5;
  const apexY = 12.55;
  const chordY = 11.4;
  const apexZ = -23.5;

  for (const x of trussXs) {
    // 下弦
    addBox(trussGroup, materials.ironDark, [0.24, 0.3, chordEndZ - chordStartZ], [x, chordY, (chordStartZ + chordEndZ) / 2]);

    // 两根上弦，形成人字屋架
    addBeamBetween(
      trussGroup,
      materials.iron,
      new THREE.Vector3(x, chordY, chordStartZ),
      new THREE.Vector3(x, apexY, apexZ),
      0.18,
      0.22,
    );
    addBeamBetween(
      trussGroup,
      materials.iron,
      new THREE.Vector3(x, apexY, apexZ),
      new THREE.Vector3(x, chordY, chordEndZ),
      0.18,
      0.22,
    );

    // 中央立柱与两侧腹杆
    addBox(trussGroup, materials.ironDark, [0.14, apexY - chordY, 0.14], [x, (chordY + apexY) / 2, apexZ]);
    addBeamBetween(
      trussGroup,
      materials.ironDark,
      new THREE.Vector3(x, chordY, -26.5),
      new THREE.Vector3(x, apexY - 0.25, apexZ),
      0.13,
      0.16,
    );
    addBeamBetween(
      trussGroup,
      materials.ironDark,
      new THREE.Vector3(x, chordY, -20.5),
      new THREE.Vector3(x, apexY - 0.25, apexZ),
      0.13,
      0.16,
    );
    addBeamBetween(
      trussGroup,
      materials.ironDark,
      new THREE.Vector3(x, chordY, -26.5),
      new THREE.Vector3(x, chordY, -29.5),
      0.1,
      0.12,
    );
    addBeamBetween(
      trussGroup,
      materials.ironDark,
      new THREE.Vector3(x, chordY, -20.5),
      new THREE.Vector3(x, chordY, -17.5),
      0.1,
      0.12,
    );
  }

  // 纵向檩条，避开左侧烟囱所在的 x = -23 区域
  for (const z of [-26.5, -20.5]) {
    addBox(trussGroup, materials.ironDark, [44, 0.2, 0.24], [6, 12.1, z]);
  }

  // 局部屋面板条，增加屋顶层次
  for (const x of [-8, 4, 16]) {
    addBox(trussGroup, materials.ironDark, [0.16, 0.12, 11.8], [x, 12.28, -23.5]);
  }
}

function buildHighBeams(parent: THREE.Group, materials: FactoryMaterials): void {
  const highBeam = new THREE.Group();
  highBeam.name = 'stage3-high-beams';
  parent.add(highBeam);

  // 跨前场的高位双梁，避开飞轮与锅炉正上方
  for (const z of [6.0, 6.55]) {
    addBox(highBeam, materials.ironDark, [32, 0.36, 0.34], [8, 11.45, z]);
  }
  for (let i = 0; i <= 9; i += 1) {
    addBox(highBeam, materials.ironDark, [0.2, 0.12, 0.9], [-7.6 + i * 3.4, 11.52, 6.28]);
  }

  // 高位梁两侧的铆接节点
  for (const x of [-7.6, 23.6]) {
    for (const z of [6.0, 6.55]) {
      addBox(highBeam, materials.brass, [0.5, 0.48, 0.48], [x, 11.45, z]);
    }
  }
}

// ---------------------------------------------------------------------------
// 后方高位检修走道
// ---------------------------------------------------------------------------
function buildCatwalk(parent: THREE.Group, materials: FactoryMaterials): void {
  const catwalk = new THREE.Group();
  catwalk.name = 'stage3-catwalk';
  parent.add(catwalk);

  const midX = (HIGH_CATWALK.startX + HIGH_CATWALK.endX) / 2;
  const length = HIGH_CATWALK.endX - HIGH_CATWALK.startX;

  addBox(catwalk, materials.ironDark, [length, 0.16, HIGH_CATWALK.width], [midX, HIGH_CATWALK.y - 0.08, HIGH_CATWALK.centerZ]);
  addBox(catwalk, materials.iron, [length, 0.08, 0.18], [midX, HIGH_CATWALK.y - 0.2, HIGH_CATWALK.centerZ - HIGH_CATWALK.width / 2 + 0.1]);
  addBox(catwalk, materials.iron, [length, 0.08, 0.18], [midX, HIGH_CATWALK.y - 0.2, HIGH_CATWALK.centerZ + HIGH_CATWALK.width / 2 - 0.1]);

  // 防滑格栅条
  for (let i = 0; i < 9; i += 1) {
    addBox(catwalk, materials.brass, [0.06, 0.035, HIGH_CATWALK.width - 0.18], [HIGH_CATWALK.startX + 2 + i * 3.5, HIGH_CATWALK.y + 0.03, HIGH_CATWALK.centerZ]);
  }
  for (const zOffset of [-0.52, 0.52]) {
    addBox(catwalk, materials.ironDark, [length, 0.035, 0.05], [midX, HIGH_CATWALK.y + 0.03, HIGH_CATWALK.centerZ + zOffset]);
  }

  // 前、后两道护栏
  addRailingAlongX(
    catwalk,
    materials.ironDark,
    HIGH_CATWALK.startX,
    HIGH_CATWALK.endX,
    HIGH_CATWALK.centerZ - HIGH_CATWALK.width / 2 - 0.04,
    HIGH_CATWALK.y,
    1.0,
  );
  addRailingAlongX(
    catwalk,
    materials.ironDark,
    HIGH_CATWALK.startX,
    HIGH_CATWALK.endX,
    HIGH_CATWALK.centerZ + HIGH_CATWALK.width / 2 + 0.04,
    HIGH_CATWALK.y,
    1.0,
  );

  // 黄铜扶手压条，让高位走道在暗部仍可辨识
  for (const zOffset of [-HIGH_CATWALK.width / 2 - 0.04, HIGH_CATWALK.width / 2 + 0.04]) {
    addBox(catwalk, materials.brass, [length, 0.045, 0.045], [midX, HIGH_CATWALK.y + 1.0, HIGH_CATWALK.centerZ + zOffset]);
  }

  // 走道支柱
  for (const x of [-14, 0, 14]) {
    addBox(catwalk, materials.ironDark, [0.24, HIGH_CATWALK.y, 0.24], [x, HIGH_CATWALK.y / 2, HIGH_CATWALK.centerZ]);
    addBox(catwalk, materials.iron, [0.8, 0.14, 0.8], [x, 0.07, HIGH_CATWALK.centerZ]);
    addBeamBetween(
      catwalk,
      materials.ironDark,
      new THREE.Vector3(x + 0.7, 0.2, HIGH_CATWALK.centerZ - 0.4),
      new THREE.Vector3(x, 3.3, HIGH_CATWALK.centerZ),
      0.12,
      0.16,
    );
    addBeamBetween(
      catwalk,
      materials.ironDark,
      new THREE.Vector3(x - 0.7, 0.2, HIGH_CATWALK.centerZ + 0.4),
      new THREE.Vector3(x, 3.3, HIGH_CATWALK.centerZ),
      0.12,
      0.16,
    );
  }

  // 走道两侧的短水平连梁
  for (const x of [-14, 0, 14]) {
    addBox(catwalk, materials.iron, [0.24, 0.2, HIGH_CATWALK.width + 0.4], [x, HIGH_CATWALK.y - 0.34, HIGH_CATWALK.centerZ]);
  }
}

function buildCatwalkStairs(parent: THREE.Group, materials: FactoryMaterials): void {
  const stairs = new THREE.Group();
  stairs.name = 'stage3-catwalk-stairs';
  parent.add(stairs);

  const x = HIGH_CATWALK.ladderX;
  const stepCount = 14;
  const stepRise = HIGH_CATWALK.y / stepCount;
  const stepRun = 0.55;
  const startZ = -12.2;
  const endZ = startZ - (stepCount - 1) * stepRun;

  for (let i = 0; i < stepCount; i += 1) {
    const stepY = stepRise * (i + 1) - 0.05;
    const stepZ = startZ - i * stepRun;
    addBox(stairs, materials.ironDark, [1.15, 0.1, stepRun + 0.06], [x, stepY, stepZ]);
    addBox(stairs, materials.brass, [1.17, 0.025, 0.08], [x, stepY + 0.06, stepZ - stepRun / 2 + 0.03]);
    for (const xOffset of [-0.54, 0.54]) {
      addBox(stairs, materials.iron, [0.07, 0.1, stepRun + 0.02], [x + xOffset, stepY - 0.02, stepZ]);
    }
  }

  // 楼梯两侧斜梁
  for (const xOffset of [-0.62, 0.62]) {
    addBeamBetween(
      stairs,
      materials.ironDark,
      new THREE.Vector3(x + xOffset, 0.1, startZ + 0.2),
      new THREE.Vector3(x + xOffset, HIGH_CATWALK.y - 0.12, endZ - 0.2),
      0.14,
      0.16,
    );
  }

  // 扶手与立柱
  for (const xOffset of [-0.62, 0.62]) {
    for (let i = 0; i <= 6; i += 1) {
      const t = i / 6;
      const z = startZ - t * (startZ - endZ);
      const y = 0.1 + t * (HIGH_CATWALK.y - 0.2);
      addBox(stairs, materials.iron, [0.07, 0.95, 0.07], [x + xOffset, y + 0.48, z]);
    }
    addBeamBetween(
      stairs,
      materials.iron,
      new THREE.Vector3(x + xOffset, 1.05, startZ),
      new THREE.Vector3(x + xOffset, HIGH_CATWALK.y + 0.95, endZ),
      0.07,
      0.07,
    );
  }

  // 顶部小平台
  addBox(stairs, materials.ironDark, [1.3, 0.12, 1.1], [x, HIGH_CATWALK.y - 0.06, endZ - 0.35]);
  addBox(stairs, materials.brass, [1.3, 0.04, 0.08], [x, HIGH_CATWALK.y + 0.01, endZ - 0.9]);
}

// ---------------------------------------------------------------------------
// 管道支架
// ---------------------------------------------------------------------------
function buildPipeSupports(parent: THREE.Group, materials: FactoryMaterials): void {
  const supports = new THREE.Group();
  supports.name = 'stage3-pipe-supports';
  parent.add(supports);

  // 地面蒸汽主管的三处托架
  for (const x of [-2.5, 3.2, 9.0]) {
    addBox(supports, materials.ironDark, [0.16, 0.72, 0.16], [x, 0.36, 6.0]);
    addBox(supports, materials.iron, [0.62, 0.1, 0.55], [x, 0.77, 6.0]);
    addBox(supports, materials.brass, [0.18, 0.05, 0.18], [x, 0.83, 6.0]);
  }

  // 高位排汽管支撑塔
  addBox(supports, materials.ironDark, [0.26, PIPE_SUPPORT.height, 0.26], [PIPE_SUPPORT.x, PIPE_SUPPORT.height / 2, PIPE_SUPPORT.z]);
  addBox(supports, materials.iron, [0.9, 0.16, 0.9], [PIPE_SUPPORT.x, 0.08, PIPE_SUPPORT.z]);
  addBox(supports, materials.ironDark, [1.7, 0.18, 0.22], [PIPE_SUPPORT.x, 8.0, PIPE_SUPPORT.z]);
  addBox(supports, materials.ironDark, [1.7, 0.18, 0.22], [PIPE_SUPPORT.x, 8.8, PIPE_SUPPORT.z]);
  addBox(supports, materials.brass, [0.5, 0.12, 0.6], [PIPE_SUPPORT.x, 8.95, PIPE_SUPPORT.z]);
  for (const y of [4.0, 7.0]) {
    addBox(supports, materials.iron, [0.2, 0.16, 0.2], [PIPE_SUPPORT.x, y, PIPE_SUPPORT.z]);
    addBeamBetween(
      supports,
      materials.ironDark,
      new THREE.Vector3(PIPE_SUPPORT.x + 0.6, y - 0.55, PIPE_SUPPORT.z),
      new THREE.Vector3(PIPE_SUPPORT.x, y, PIPE_SUPPORT.z),
      0.1,
      0.12,
    );
  }
}

// ---------------------------------------------------------------------------
// 地面分区色块与边界线
// ---------------------------------------------------------------------------
function buildFloorZones(parent: THREE.Group): void {
  const zones = new THREE.Group();
  zones.name = 'stage3-floor-zones';
  parent.add(zones);

  ZONES.forEach((zone, index) => {
    drawZoneFloor(zones, zone.bounds, zone, index);
    if (zone.extraBounds) {
      drawZoneFloor(zones, zone.extraBounds, zone, index + 0.5, true);
    }
  });
}

function drawZoneFloor(
  parent: THREE.Group,
  bounds: Bounds2,
  zone: ZoneSpace,
  order: number,
  subtle = false,
): void {
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxZ - bounds.minZ;
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;
  const y = 0.013 + order * 0.0015 + (subtle ? 0.0008 : 0);

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      color: zone.tint,
      transparent: true,
      opacity: zone.tintOpacity * (subtle ? 0.7 : 1),
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(centerX, y, centerZ);
  plane.renderOrder = 2;
  parent.add(plane);

  const outlinePoints = [
    new THREE.Vector3(bounds.minX, y + 0.008, bounds.minZ),
    new THREE.Vector3(bounds.maxX, y + 0.008, bounds.minZ),
    new THREE.Vector3(bounds.maxX, y + 0.008, bounds.maxZ),
    new THREE.Vector3(bounds.minX, y + 0.008, bounds.maxZ),
  ];
  const outlineGeometry = new THREE.BufferGeometry().setFromPoints(outlinePoints);
  const outline = new THREE.LineLoop(
    outlineGeometry,
    new THREE.LineBasicMaterial({
      color: 0x8a6a42,
      transparent: true,
      opacity: subtle ? 0.32 : 0.48,
    }),
  );
  outline.renderOrder = 3;
  parent.add(outline);
}

function addRailingAlongX(
  parent: THREE.Group,
  material: THREE.Material,
  startX: number,
  endX: number,
  z: number,
  baseY: number,
  height: number,
): void {
  const length = endX - startX;
  const segments = Math.max(1, Math.round(length / 2.2));

  for (let i = 0; i <= segments; i += 1) {
    const x = startX + (length / segments) * i;
    addBox(parent, material, [0.075, height, 0.075], [x, baseY + height / 2, z]);
  }

  addBox(parent, material, [length, 0.07, 0.07], [(startX + endX) / 2, baseY + height, z]);
  addBox(parent, material, [length, 0.06, 0.06], [(startX + endX) / 2, baseY + height * 0.56, z]);
}
