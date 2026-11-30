import * as THREE from 'three';
import type { FactoryMaterials } from './factory';
import { addBox } from './geometry';

export interface InteractionFixtureState {
  readonly reliefOpen: boolean;
  readonly engineDrive: number;
  readonly conveyorDrive: number;
  readonly pressureRatio: number;
}

export interface InteractionFixturesHandle {
  update(delta: number, state: InteractionFixtureState): void;
}

/**
 * 四个小型可读操作附件。
 *
 * 它们只负责“把交互落点与设备状态变得可见”，不改变既有设备坐标，也不加入
 * 玩家碰撞体。几何体挂在工厂 root 下，随既有工厂释放流程统一回收。
 */
export function buildInteractionFixtures(
  root: THREE.Group,
  materials: FactoryMaterials,
): InteractionFixturesHandle {
  const valveWheel = buildBoilerValveStation(root, materials);
  const engineLever = buildEngineLever(root, materials);
  const conveyorLever = buildConveyorLever(root, materials);
  const gearNeedle = buildGearDial(root, materials);

  let valveAngle = 0;

  return {
    update(delta: number, state: InteractionFixtureState): void {
      const targetValveAngle = state.reliefOpen ? Math.PI * 0.38 : 0;
      valveAngle = damp(valveAngle, targetValveAngle, 3.4, delta);
      valveWheel.rotation.z = valveAngle;

      engineLever.rotation.z = -0.28 + 0.58 * THREE.MathUtils.clamp(state.engineDrive, 0, 1);
      conveyorLever.rotation.z =
        -0.24 + 0.5 * THREE.MathUtils.clamp(state.conveyorDrive, 0, 1);
      gearNeedle.rotation.z =
        -0.62 + 1.24 * THREE.MathUtils.clamp(state.engineDrive, 0, 1);
    },
  };
}

function buildBoilerValveStation(
  root: THREE.Group,
  materials: FactoryMaterials,
): THREE.Group {
  const station = new THREE.Group();
  station.name = 'stage5-boiler-valve-station';
  station.position.set(-5.6, 0, 5.42);
  root.add(station);

  // 贴近锅炉前壁的短立柱和轴座
  addBox(station, materials.ironDark, [0.36, 0.92, 0.22], [0, 0.46, 0]);
  addBox(station, materials.brass, [0.26, 0.08, 0.26], [0, 0.94, 0]);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.42, 10),
    materials.copper,
  );
  stem.rotation.x = Math.PI / 2;
  stem.position.set(0, 1.1, 0.18);
  station.add(stem);

  const wheel = new THREE.Group();
  wheel.name = 'stage5-safety-valve-wheel';
  wheel.position.set(0, 1.1, 0.35);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.052, 8, 28),
    materials.brass,
  );
  rim.castShadow = true;
  wheel.add(rim);

  const spokeGeometry = new THREE.BoxGeometry(0.05, 0.54, 0.055);
  for (let i = 0; i < 3; i += 1) {
    const spoke = new THREE.Mesh(spokeGeometry, materials.iron);
    spoke.rotation.z = (i / 3) * Math.PI;
    spoke.castShadow = true;
    wheel.add(spoke);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12),
    materials.copper,
  );
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  station.add(wheel);

  return wheel;
}

function buildEngineLever(
  root: THREE.Group,
  materials: FactoryMaterials,
): THREE.Group {
  const station = new THREE.Group();
  station.name = 'stage5-engine-lever-station';
  station.position.set(17.1, 0, 4.62);
  root.add(station);

  addBox(station, materials.ironDark, [0.6, 0.82, 0.3], [0, 0.41, 0]);
  addBox(station, materials.brass, [0.46, 0.06, 0.24], [0, 0.83, 0]);

  const lever = buildLever(
    materials,
    new THREE.Vector3(0, 0.86, 0.04),
    0.72,
    0.12,
  );
  station.add(lever);
  return lever;
}

function buildConveyorLever(
  root: THREE.Group,
  materials: FactoryMaterials,
): THREE.Group {
  const station = new THREE.Group();
  station.name = 'stage5-conveyor-lever-station';
  station.position.set(-17.2, 0, 10.16);
  root.add(station);

  // 控制箱贴在传送带北侧梁旁
  addBox(station, materials.ironDark, [0.52, 0.55, 0.2], [0, 0.93, 0]);
  addBox(station, materials.brass, [0.38, 0.16, 0.22], [0, 1.18, 0]);
  addBox(station, materials.ironDark, [0.16, 0.55, 0.16], [0, 0.28, 0]);

  const lever = buildLever(
    materials,
    new THREE.Vector3(0, 1.24, 0.08),
    0.42,
    0.1,
  );
  station.add(lever);
  return lever;
}

function buildGearDial(
  root: THREE.Group,
  materials: FactoryMaterials,
): THREE.Group {
  const station = new THREE.Group();
  station.name = 'stage5-gear-dial-station';
  station.position.set(8.6, 0, 1.5);
  root.add(station);

  addBox(station, materials.ironDark, [0.22, 1.0, 0.22], [0, 0.5, 0]);
  addBox(station, materials.iron, [0.72, 0.1, 0.32], [0, 1.02, 0]);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.24, 20),
    materials.brass,
  );
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 1.27, 0.05);
  body.castShadow = true;
  station.add(body);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.23, 20),
    materials.gauge,
  );
  face.position.set(0, 1.27, 0.175);
  station.add(face);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.035, 6, 24),
    materials.copper,
  );
  rim.position.set(0, 1.27, 0.18);
  station.add(rim);

  const needlePivot = new THREE.Group();
  needlePivot.name = 'stage5-gear-needle';
  needlePivot.position.set(0, 1.27, 0.2);
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.18, 0.015),
    materials.ironDark,
  );
  needle.position.y = 0.09;
  needlePivot.add(needle);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10),
    materials.brass,
  );
  hub.rotation.x = Math.PI / 2;
  needlePivot.add(hub);
  station.add(needlePivot);

  return needlePivot;
}

function buildLever(
  materials: FactoryMaterials,
  pivot: THREE.Vector3,
  length: number,
  radius: number,
): THREE.Group {
  const lever = new THREE.Group();
  lever.position.copy(pivot);

  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, length, 8),
    materials.ironDark,
  );
  arm.position.y = length / 2;
  arm.castShadow = true;
  lever.add(arm);

  const grip = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8),
    materials.brass,
  );
  grip.position.y = length;
  grip.castShadow = true;
  lever.add(grip);

  return lever;
}

function damp(current: number, target: number, lambda: number, delta: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}
