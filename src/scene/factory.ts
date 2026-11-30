import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGearGeometry } from './geometry';
import { buildMachinery } from './machinery';
import { buildCoalSystem } from './conveyor';
import { buildProps } from './props';
import { buildStructure } from './structure';
import { createSteamEffects } from './steam';
import { FactoryDeviceAnimator } from './deviceAnimator';
import {
  buildInteractionFixtures,
} from './interactionFixtures';
import type { DeviceStateStore } from '../interaction/deviceState';
import type { DeviceTelemetry } from '../interaction/interactionTypes';
import type { DeviceAnimationDebugState } from './deviceAnimator';

export interface FactoryHandle {
  update(delta: number, elapsed: number): void;
  resize(viewportHeightPx: number, fovDegrees: number): void;
  getDeviceTelemetry(): DeviceTelemetry;
  getAnimationDebugState(): DeviceAnimationDebugState;
  dispose(): void;
}

interface BoilerHandle {
  pressureNeedle: THREE.Group;
  safetyValveOrigin: THREE.Vector3;
}

interface ChimneyHandle {
  smokeOrigin: THREE.Vector3;
}

interface LightRig {
  furnaceLight: THREE.PointLight;
  nodes: THREE.Object3D[];
}

// 释放材质时需要一并回收的贴图槽位
const MATERIAL_TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'lightMap',
] as const;

// 全场景配色：煤黑、铁灰、暗铜、暖黄
const COLORS = {
  background: 0x050607,
  fog: 0x0b0c0d,
  iron: 0x3d4147,
  ironDark: 0x23262a,
  copper: 0x7b4726,
  brass: 0xb0863c,
  brick: 0x33241e,
  ember: 0xff6a1a,
  lamp: 0xffc37a,
} as const;

const BOILER_POSITION = new THREE.Vector3(-9, 0, 1.2);
const GEAR_POSITION = new THREE.Vector3(8.6, 5.6, 0.2);
// 齿轮后方高位排汽管的末端，第二阶段从这里增加一股较细的蒸汽
const PIPE_VENT_POSITION = new THREE.Vector3(10.6, 10.4, -5.4);

export interface FactoryMaterials {
  floor: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  chimneyBrick: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  pipe: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  rivet: THREE.MeshStandardMaterial;
  ember: THREE.MeshStandardMaterial;
  window: THREE.MeshStandardMaterial;
  gauge: THREE.MeshStandardMaterial;
  shade: THREE.MeshStandardMaterial;
  bulb: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  coal: THREE.MeshStandardMaterial;
  belt: THREE.MeshStandardMaterial;
}

export function buildFactory(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  deviceState: DeviceStateStore,
): FactoryHandle {
  scene.background = new THREE.Color(COLORS.background);
  // 线性雾让远处厂房结构自然淡入煤黑色背景
  scene.fog = new THREE.Fog(COLORS.fog, 24, 118);

  // 用本地 RoomEnvironment 生成弱环境贴图，仅用于金属高光，不依赖任何外部资源
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();

  const root = new THREE.Group();
  root.name = 'steam-factory';
  scene.add(root);

  const materials = createMaterials();

  buildGround(root, materials);
  buildHall(root, materials);
  const chimney = buildChimney(root, materials);
  const boiler = buildBoiler(root, materials);
  buildPipes(root, materials);
  const gearWheel = buildGear(root, materials);

  // 第三阶段：蒸汽机、煤运、仓储检修与厂房骨架
  const machinery = buildMachinery(root, materials);
  const coalSystem = buildCoalSystem(root, materials);
  buildProps(root, materials);
  buildStructure(root, materials);

  buildLamps(root, materials);

  const lightRig = buildLights(scene);
  const furnaceLight = lightRig.furnaceLight;

  // 蒸汽系统：锅炉安全阀为主喷口，高位排汽管为较细的副喷口，烟囱单独走灰黑烟雾
  const steam = createSteamEffects(root, renderer, {
    steam: [
      {
        origin: boiler.safetyValveOrigin,
        direction: new THREE.Vector3(0, 1, 0.06),
        rate: 28,
        speed: [1.2, 1.9],
        life: [1.7, 2.4],
        size: [0.5, 3.2],
        opacity: 0.32,
        spread: 1.6,
        spawnRadius: 0.22,
        buoyancy: 0.5,
        wind: new THREE.Vector3(0.15, 0, 0.2),
        pulsePeriod: 2.7,
        pulseStrength: 0.32,
      },
      {
        origin: PIPE_VENT_POSITION,
        direction: new THREE.Vector3(-0.35, 0.9, -0.25),
        rate: 9,
        speed: [2.2, 3.2],
        life: [1.6, 2.3],
        size: [0.3, 2],
        opacity: 0.18,
        spread: 0.7,
        spawnRadius: 0.16,
        buoyancy: 0.45,
      },
    ],
    smoke: {
      origin: chimney.smokeOrigin,
      direction: new THREE.Vector3(0.08, 1, 0.04),
      rate: 11,
      speed: [0.8, 1.2],
      life: [3.8, 4.6],
      size: [1, 5.8],
      opacity: 0.34,
      spread: 0.75,
      spawnRadius: 1.25,
      buoyancy: 0.2,
      wind: new THREE.Vector3(1, 0, 0.15),
    },
  });

  // 第五阶段：设备状态驱动器与小型操作附件
  const fixtures = buildInteractionFixtures(root, materials);
  const animator = new FactoryDeviceAnimator({
    state: deviceState,
    gearWheel,
    pressureNeedle: boiler.pressureNeedle,
    machinery,
    coalSystem,
    steam,
  });

  const fixtureState = {
    reliefOpen: false,
    engineDrive: 1,
    conveyorDrive: 1,
    pressureRatio: 0.63,
  };

  return {
    update(delta: number, elapsed: number): void {
      // 炉火轻微闪烁，带动暖色光与炉口自发光
      const flicker =
        1 + Math.sin(elapsed * 7.1) * 0.11 + Math.sin(elapsed * 17.3) * 0.05 + Math.sin(elapsed * 3.4) * 0.03;
      furnaceLight.intensity = 44 * flicker;
      materials.ember.emissiveIntensity = 2.3 * flicker;

      // 压力、机械相位、传送带和蒸汽强度由统一设备状态驱动
      animator.update(delta, elapsed);
      const telemetry = animator.getTelemetry();
      fixtureState.reliefOpen = telemetry.boiler.effectiveReliefOpen;
      fixtureState.engineDrive = telemetry.engine.drive;
      fixtureState.conveyorDrive = telemetry.conveyor.drive;
      fixtureState.pressureRatio = telemetry.boiler.pressureRatio;
      fixtures.update(delta, fixtureState);
    },
    resize(viewportHeightPx: number, fovDegrees: number): void {
      steam.resize(viewportHeightPx, fovDegrees);
    },
    getDeviceTelemetry(): DeviceTelemetry {
      return animator.getTelemetry();
    },
    getAnimationDebugState(): DeviceAnimationDebugState {
      return animator.getDebugState();
    },
    dispose(): void {
      // 先取消设备状态订阅，再释放粒子与工厂几何体
      animator.dispose();
      steam.dispose();

      // 回收厂房内所有网格的几何体、材质与贴图，共享资源只释放一次
      const disposedMaterials = new Set<THREE.Material>();
      const disposedTextures = new Set<THREE.Texture>();

      root.traverse((object) => {
        const renderable = object as unknown as {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        if (!renderable.geometry || !renderable.material) {
          return;
        }

        renderable.geometry.dispose();
        const meshMaterials = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material];

        for (const material of meshMaterials) {
          if (disposedMaterials.has(material)) {
            continue;
          }
          disposedMaterials.add(material);

          for (const key of MATERIAL_TEXTURE_KEYS) {
            const texture = (material as unknown as Record<string, THREE.Texture | null>)[key];
            if (texture) {
              disposedTextures.add(texture);
            }
          }

          material.dispose();
        }
      });

      disposedTextures.forEach((texture) => texture.dispose());
      scene.remove(root);

      for (const node of lightRig.nodes) {
        scene.remove(node);
      }

      scene.environment = null;
      environment.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 材质
// ---------------------------------------------------------------------------
function createMaterials(): FactoryMaterials {
  const floorTexture = createGrimeTexture();

  const floor = new THREE.MeshStandardMaterial({
    color: 0x9b9b9b,
    map: floorTexture,
    roughness: 0.9,
    metalness: 0.2,
  });

  const brick = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createBrickTexture(28, 10),
    roughness: 0.96,
    metalness: 0.04,
  });

  const chimneyBrick = new THREE.MeshStandardMaterial({
    color: 0xd8cfc6,
    map: createBrickTexture(8, 12),
    roughness: 0.96,
    metalness: 0.04,
  });

  const iron = new THREE.MeshStandardMaterial({
    color: COLORS.iron,
    roughness: 0.46,
    metalness: 0.78,
  });

  const ironDark = new THREE.MeshStandardMaterial({
    color: COLORS.ironDark,
    roughness: 0.56,
    metalness: 0.82,
  });

  const pipe = new THREE.MeshStandardMaterial({
    color: 0x4a3f36,
    roughness: 0.42,
    metalness: 0.82,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: COLORS.copper,
    roughness: 0.38,
    metalness: 0.88,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.32,
    metalness: 0.92,
  });

  const rivet = new THREE.MeshStandardMaterial({
    color: 0x6b5338,
    roughness: 0.45,
    metalness: 0.85,
  });

  const ember = new THREE.MeshStandardMaterial({
    color: 0x2a1206,
    emissive: COLORS.ember,
    emissiveIntensity: 2.3,
    roughness: 0.7,
    metalness: 0.1,
  });

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x1c140b,
    emissive: 0xffa955,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const gauge = new THREE.MeshStandardMaterial({
    color: 0x2a1e12,
    emissive: 0xffe2ae,
    emissiveIntensity: 0.5,
    roughness: 0.6,
    metalness: 0.1,
  });

  const shade = new THREE.MeshStandardMaterial({
    color: 0x3a322c,
    emissive: 0x2a1608,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });

  const bulb = new THREE.MeshStandardMaterial({
    color: 0x3a2410,
    emissive: 0xffd9a0,
    emissiveIntensity: 2.4,
    roughness: 0.4,
    metalness: 0.1,
  });

  const woodTexture = createWoodTexture();

  const wood = new THREE.MeshStandardMaterial({
    color: 0xc49a6c,
    map: woodTexture,
    roughness: 0.86,
    metalness: 0.02,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x765238,
    map: woodTexture,
    roughness: 0.9,
    metalness: 0.02,
  });

  const coal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createCoalTexture(),
    roughness: 0.9,
    metalness: 0.16,
    flatShading: true,
  });

  const beltTexture = createBeltTexture();
  const belt = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: beltTexture,
    roughness: 0.78,
    metalness: 0.08,
  });

  return {
    floor,
    brick,
    chimneyBrick,
    iron,
    ironDark,
    pipe,
    copper,
    brass,
    rivet,
    ember,
    window: windowMaterial,
    gauge,
    shade,
    bulb,
    wood,
    woodDark,
    coal,
    belt,
  };
}

// 程序化生成地面污渍纹理，替代外部贴图
function createGrimeTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成地面纹理：Canvas 2D 上下文不可用。');
  }

  ctx.fillStyle = '#5c5d5f';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const radius = 4 + Math.random() * 46;
    const alpha = Math.random() * 0.14;

    ctx.fillStyle = `rgba(8, 8, 8, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 240; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const length = 8 + Math.random() * 80;

    ctx.strokeStyle = `rgba(196, 184, 162, ${(Math.random() * 0.05).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + (Math.random() - 0.5) * 9);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(26, 26);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// 程序化砖墙纹理：错缝砌法 + 砂浆缝 + 每块砖的色差
function createBrickTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const size = 512;
  const brickWidth = 64;
  const brickHeight = 32;
  const gap = 3;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成砖墙纹理：Canvas 2D 上下文不可用。');
  }

  // 砂浆底色
  ctx.fillStyle = '#231a15';
  ctx.fillRect(0, 0, size, size);

  const rows = size / brickHeight;
  const columns = size / brickWidth;

  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 === 0 ? 0 : -brickWidth / 2;
    const baseR = 78;
    const baseG = 55;
    const baseB = 44;

    for (let column = -1; column <= columns; column += 1) {
      const x = column * brickWidth + offset + gap / 2;
      const y = row * brickHeight + gap / 2;
      const shade = (Math.random() - 0.5) * 26;

      ctx.fillStyle = `rgb(${baseR + shade}, ${baseG + shade * 0.72}, ${baseB + shade * 0.55})`;
      ctx.fillRect(x, y, brickWidth - gap, brickHeight - gap);

      // 砖面细碎斑点，让平铺不呆板
      for (let spot = 0; spot < 3; spot += 1) {
        const spotX = x + Math.random() * (brickWidth - gap);
        const spotY = y + Math.random() * (brickHeight - gap);
        ctx.fillStyle = `rgba(20, 14, 10, ${(0.08 + Math.random() * 0.1).toFixed(3)})`;
        ctx.fillRect(spotX, spotY, 1 + Math.random() * 4, 1 + Math.random() * 2);
      }
    }
  }

  // 整体烟熏痕迹
  for (let i = 0; i < 160; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const radius = 20 + Math.random() * 70;
    ctx.fillStyle = `rgba(6, 5, 4, ${(Math.random() * 0.06).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// 程序化木板纹理：竖向板缝、木纹与节疤
function createWoodTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成木板纹理：Canvas 2D 上下文不可用。');
  }

  ctx.fillStyle = '#6a462b';
  ctx.fillRect(0, 0, size, size);

  const plankWidth = size / 9;
  for (let plank = 0; plank < 9; plank += 1) {
    const shade = (Math.random() - 0.5) * 26;
    ctx.fillStyle = `rgb(${112 + shade}, ${76 + shade * 0.8}, ${46 + shade * 0.6})`;
    ctx.fillRect(plank * plankWidth + 1, 0, plankWidth - 3, size);

    // 木板接缝
    ctx.fillStyle = 'rgba(18, 12, 8, 0.55)';
    ctx.fillRect(plank * plankWidth, 0, 2, size);

    // 纵向木纹
    for (let grain = 0; grain < 12; grain += 1) {
      const x = plank * plankWidth + 4 + Math.random() * (plankWidth - 8);
      const alpha = 0.05 + Math.random() * 0.1;
      ctx.strokeStyle = `rgba(42, 27, 15, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (Math.random() - 0.5) * 12,
        size * 0.33,
        x + (Math.random() - 0.5) * 14,
        size * 0.66,
        x + (Math.random() - 0.5) * 8,
        size,
      );
      ctx.stroke();
    }

    // 节疤
    if (Math.random() > 0.5) {
      const knotX = plank * plankWidth + plankWidth * 0.5 + (Math.random() - 0.5) * 20;
      const knotY = Math.random() * size;
      ctx.fillStyle = 'rgba(40, 24, 12, 0.55)';
      ctx.beginPath();
      ctx.ellipse(knotX, knotY, 2 + Math.random() * 4, 6 + Math.random() * 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 边缘污渍
  for (let i = 0; i < 80; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(12, 8, 5, ${(Math.random() * 0.06).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 6 + Math.random() * 26, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// 程序化煤块纹理：近黑底色上的碎面高光与煤尘
function createCoalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成煤块纹理：Canvas 2D 上下文不可用。');
  }

  ctx.fillStyle = '#121214';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const radius = 1 + Math.random() * 9;
    const shade = 24 + Math.random() * 34;
    ctx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 3}, ${0.18 + Math.random() * 0.32})`;
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius * 0.8, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius * 0.8, y);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(88, 68, 48, ${(Math.random() * 0.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// 程序化橡胶输送带纹理：深色带面 + 横向防滑齿
function createBeltTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成输送带纹理：Canvas 2D 上下文不可用。');
  }

  ctx.fillStyle = '#18140f';
  ctx.fillRect(0, 0, width, height);

  // 横向凸棱：在 UV 重复后沿皮带运动方向滚动
  for (let x = 0; x < width; x += 32) {
    ctx.fillStyle = '#2b241b';
    ctx.fillRect(x, 0, 5, height);
    ctx.fillStyle = 'rgba(178, 150, 104, 0.22)';
    ctx.fillRect(x + 5, 0, 2, height);
  }

  for (let i = 0; i < 70; i += 1) {
    ctx.fillStyle = `rgba(5, 4, 3, ${(Math.random() * 0.12).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(Math.random() * width, Math.random() * height, 2 + Math.random() * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(6, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ---------------------------------------------------------------------------
// 地面与网格辅助线
// ---------------------------------------------------------------------------
function buildGround(root: THREE.Group, materials: FactoryMaterials): void {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const grid = new THREE.GridHelper(240, 120, 0xb08040, 0x3a3128);
  grid.position.y = 0.02;
  const gridMaterial = grid.material as THREE.LineBasicMaterial;
  gridMaterial.transparent = true;
  gridMaterial.opacity = 0.45;
  root.add(grid);
}

// ---------------------------------------------------------------------------
// 厂房：砖墙、高窗、铸铁立柱与横梁
// ---------------------------------------------------------------------------
function buildHall(root: THREE.Group, materials: FactoryMaterials): void {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(110, 28, 2), materials.brick);
  wall.position.set(0, 14, -31);
  wall.castShadow = true;
  wall.receiveShadow = true;
  root.add(wall);

  // 三扇拱形高窗，暗黄色玻璃提供远景暖光
  [-22, 0, 22].forEach((x) => {
    root.add(createArchedWindow(x, 5, -29.86, materials));
  });

  const columnXs = [-25, 25];
  const columnZs = [-8, 8];

  for (const x of columnXs) {
    for (const z of columnZs) {
      root.add(createColumn(x, z, materials));
    }
  }

  // 纵向主梁
  for (const x of columnXs) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 19), materials.ironDark);
    beam.position.set(x, 11.9, 0);
    beam.castShadow = true;
    root.add(beam);
  }

  // 横向联系梁
  for (const z of columnZs) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(50.85, 0.9, 0.85), materials.ironDark);
    beam.position.set(0, 11.9, z);
    beam.castShadow = true;
    root.add(beam);
  }
}

function createColumn(x: number, z: number, materials: FactoryMaterials): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), materials.ironDark);
  base.position.y = 0.3;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 10.4, 20), materials.iron);
  shaft.position.y = 5.8;
  shaft.castShadow = true;
  group.add(shaft);

  for (const height of [3.1, 8.4]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.06, 8, 24), materials.copper);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height;
    group.add(ring);
  }

  const capital = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), materials.ironDark);
  capital.position.y = 11.15;
  capital.castShadow = true;
  group.add(capital);

  return group;
}

function createArchedWindow(
  x: number,
  baseY: number,
  z: number,
  materials: FactoryMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, baseY, z);

  const shape = new THREE.Shape();
  shape.moveTo(-2.9, 0);
  shape.lineTo(2.9, 0);
  shape.lineTo(2.9, 5.6);
  shape.absarc(0, 5.6, 2.9, 0, Math.PI, false);
  shape.lineTo(-2.9, 0);

  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), materials.window);
  group.add(glass);

  for (const offsetX of [-0.97, 0.97]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 8, 0.12), materials.ironDark);
    mullion.position.set(offsetX, 4.1, 0.06);
    group.add(mullion);
  }

  for (const offsetY of [2.85, 5.6]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.12, 0.12), materials.ironDark);
    bar.position.set(0, offsetY, 0.06);
    group.add(bar);
  }

  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 8.2, 0.2), materials.ironDark);
    jamb.position.set(side * 3.0, 4.0, 0.06);
    group.add(jamb);
  }

  const sill = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 0.32), materials.ironDark);
  sill.position.set(0, -0.06, 0.1);
  group.add(sill);

  return group;
}

// ---------------------------------------------------------------------------
// 砖砌大烟囱
// ---------------------------------------------------------------------------
function buildChimney(root: THREE.Group, materials: FactoryMaterials): ChimneyHandle {
  const height = 21;
  const bottomRadius = 2.7;
  const topRadius = 1.7;
  const originX = -23;
  const originZ = -18;

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.4, 5.4), materials.chimneyBrick);
  base.position.set(originX, 0.7, originZ);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius, bottomRadius, height, 28, 1),
    materials.chimneyBrick,
  );
  shaft.position.set(originX, height / 2 + 1.4, originZ);
  shaft.castShadow = true;
  root.add(shaft);

  for (const bandHeight of [5, 10, 15, 20]) {
    const radius =
      bottomRadius + ((topRadius - bottomRadius) * bandHeight) / height + 0.05;
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.1, 8, 32), materials.ironDark);
    band.rotation.x = Math.PI / 2;
    band.position.set(originX, bandHeight + 1.4, originZ);
    root.add(band);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.6, 28), materials.ironDark);
  cap.position.set(originX, height + 1.4, originZ);
  cap.castShadow = true;
  root.add(cap);

  // 烟雾从烟囱帽上方生成，坐标为烟囱几何体的实际顶部
  return {
    smokeOrigin: new THREE.Vector3(originX, height + 1.4 + 0.35, originZ),
  };
}

// ---------------------------------------------------------------------------
// 锅炉主体
// ---------------------------------------------------------------------------
function buildBoiler(root: THREE.Group, materials: FactoryMaterials): BoilerHandle {
  const boiler = new THREE.Group();
  boiler.position.copy(BOILER_POSITION);
  root.add(boiler);

  const base = new THREE.Mesh(new THREE.BoxGeometry(15, 1, 8.6), materials.brick);
  base.position.y = 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  boiler.add(base);

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.25, 7.8), materials.ironDark);
  basePlate.position.y = 1.1;
  basePlate.receiveShadow = true;
  boiler.add(basePlate);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 11, 48, 1), materials.iron);
  drum.rotation.z = Math.PI / 2;
  drum.position.y = 4.5;
  drum.castShadow = true;
  drum.receiveShadow = true;
  boiler.add(drum);

  for (const x of [-5.45, 5.45]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.24, 0.17, 10, 48), materials.copper);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(x, 4.5, 0);
    rim.castShadow = true;
    boiler.add(rim);
  }

  // 弧形锅壳封头，避免端面出现突兀的平切黑圆
  for (const direction of [-1, 1]) {
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      materials.iron,
    );
    head.rotation.z = direction > 0 ? -Math.PI / 2 : Math.PI / 2;
    head.scale.set(1, 0.3, 1);
    head.position.set(direction * 5.5, 4.5, 0);
    head.castShadow = true;
    head.receiveShadow = true;
    boiler.add(head);
  }

  // 前端人孔盖，给封头增加可辨认的机械细节
  const manholePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.22, 24),
    materials.ironDark,
  );
  manholePlate.rotation.z = Math.PI / 2;
  manholePlate.position.set(6.35, 4.9, 0);
  boiler.add(manholePlate);

  const manholeRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 8, 26), materials.brass);
  manholeRing.rotation.y = Math.PI / 2;
  manholeRing.position.set(6.47, 4.9, 0);
  boiler.add(manholeRing);

  // 铆接箍带
  for (const x of [-3.8, 0, 3.8]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.12, 8, 48), materials.copper);
    band.rotation.y = Math.PI / 2;
    band.position.set(x, 4.5, 0);
    band.castShadow = true;
    boiler.add(band);
  }

  boiler.add(createRivetBands(materials));

  // 顶部汽包
  const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.18, 32), materials.ironDark);
  domeBase.position.set(-1, 7.75, 0);
  boiler.add(domeBase);

  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 1.15, 28), materials.copper);
  dome.position.set(-1, 8.35, 0);
  dome.castShadow = true;
  boiler.add(dome);

  const domeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    materials.copper,
  );
  domeCap.position.set(-1, 8.92, 0);
  boiler.add(domeCap);

  // 主蒸汽出口
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.7, 20), materials.pipe);
  nozzle.position.set(1.7, 8.55, 0);
  nozzle.castShadow = true;
  boiler.add(nozzle);

  const nozzleFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 20), materials.brass);
  nozzleFlange.position.set(1.7, 9.4, 0);
  boiler.add(nozzleFlange);

  // 安全阀
  const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.8, 18), materials.brass);
  valveBody.position.set(3.2, 8.05, 0);
  valveBody.castShadow = true;
  boiler.add(valveBody);

  const valveCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), materials.brass);
  valveCap.position.set(3.2, 8.46, 0);
  boiler.add(valveCap);

  // 炉口：暗铁门框 + 自发光炉膛 + 铸铁炉栅
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.5), materials.ironDark);
  doorFrame.position.set(0, 3.9, 2.95);
  doorFrame.castShadow = true;
  boiler.add(doorFrame);

  const glow = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.1, 0.12), materials.ember);
  glow.position.set(0, 3.9, 3.17);
  boiler.add(glow);

  for (let i = 0; i < 5; i += 1) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.18), materials.ironDark);
    bar.position.set(0, 3.0 + i * 0.45, 3.25);
    boiler.add(bar);
  }

  let hingeCount = 0;
  for (const hingeY of [3.1, 4.7]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.18), materials.brass);
    hinge.position.set(-1.5, hingeY, 3.3);
    boiler.add(hinge);
    hingeCount += 1;
  }
  if (hingeCount !== 2) {
    throw new Error('炉门铰链数量异常。');
  }

  // 压力表
  const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.38, 24), materials.brass);
  gaugeBody.rotation.x = Math.PI / 2;
  gaugeBody.position.set(3.9, 6.3, 2.85);
  boiler.add(gaugeBody);

  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), materials.gauge);
  gaugeFace.position.set(3.9, 6.3, 3.05);
  boiler.add(gaugeFace);

  const gaugeRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 28), materials.copper);
  gaugeRim.position.set(3.9, 6.3, 3.04);
  boiler.add(gaugeRim);

  // 独立指针枢轴：指针从圆心向外延伸，旋转围绕表盘中心而不是几何体中心
  const needlePivot = new THREE.Group();
  needlePivot.name = 'pressure-needle';
  needlePivot.position.set(3.9, 6.3, 3.08);

  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.016), materials.ironDark);
  needle.position.y = 0.14;
  needlePivot.add(needle);

  const needleHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12),
    materials.brass,
  );
  needleHub.rotation.x = Math.PI / 2;
  needleHub.position.z = 0.012;
  needlePivot.add(needleHub);

  boiler.add(needlePivot);

  return {
    pressureNeedle: needlePivot,
    safetyValveOrigin: new THREE.Vector3(
      BOILER_POSITION.x + 3.2,
      BOILER_POSITION.y + 8.72,
      BOILER_POSITION.z,
    ),
  };
}

function createRivetBands(materials: FactoryMaterials): THREE.InstancedMesh {
  const bandXs = [-3.8, 0, 3.8];
  const perBand = 44;

  const rivets = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    materials.rivet,
    bandXs.length * perBand,
  );

  const dummy = new THREE.Object3D();
  let index = 0;

  for (const x of bandXs) {
    for (let i = 0; i < perBand; i += 1) {
      const angle = (i / perBand) * Math.PI * 2;
      dummy.position.set(x, 4.5 + Math.cos(angle) * 3.33, Math.sin(angle) * 3.33);
      dummy.updateMatrix();
      rivets.setMatrixAt(index, dummy.matrix);
      index += 1;
    }
  }

  rivets.castShadow = true;
  return rivets;
}

// ---------------------------------------------------------------------------
// 金属管道
// ---------------------------------------------------------------------------
function buildPipes(root: THREE.Group, materials: FactoryMaterials): void {
  // 从锅炉顶部跨向齿轮机架的弯曲蒸汽管
  addCurvedPipe(
    root,
    [
      new THREE.Vector3(-7.3, 9.4, 1.2),
      new THREE.Vector3(-7.3, 10.9, 1.0),
      new THREE.Vector3(-5.6, 12.2, 0.2),
      new THREE.Vector3(-1.2, 12.7, -0.6),
      new THREE.Vector3(3.6, 11.9, -1.0),
      new THREE.Vector3(5.8, 10.3, -1.3),
      new THREE.Vector3(6.3, 8.6, -1.9),
      new THREE.Vector3(6.3, 7.1, -1.9),
    ],
    0.3,
    materials.pipe,
    materials.brass,
    [0.04, 0.28, 0.5, 0.76, 0.96],
  );

  // 地面上的长输汽管
  addStraightPipe(root, materials);
  addValveWheel(root, materials, 2.2, 6.0);

  // 齿轮后方的高位排汽管
  addCurvedPipe(
    root,
    [
      new THREE.Vector3(13.4, 0.3, -3.4),
      new THREE.Vector3(13.4, 4.0, -3.4),
      new THREE.Vector3(13.4, 8.4, -3.4),
      new THREE.Vector3(13.0, 9.8, -3.7),
      new THREE.Vector3(11.8, 10.4, -4.2),
      PIPE_VENT_POSITION.clone(),
    ],
    0.28,
    materials.pipe,
    materials.brass,
    [0.18, 0.44, 0.7],
  );
}

function addCurvedPipe(
  root: THREE.Group,
  points: THREE.Vector3[],
  radius: number,
  pipeMaterial: THREE.MeshStandardMaterial,
  flangeMaterial: THREE.MeshStandardMaterial,
  flangeTs: number[],
): void {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.42);
  const segments = Math.max(72, points.length * 26);

  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, segments, radius, 14, false),
    pipeMaterial,
  );
  tube.castShadow = true;
  tube.receiveShadow = true;
  root.add(tube);

  const zAxis = new THREE.Vector3(0, 0, 1);

  for (const t of flangeTs) {
    const flange = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.09, 0.075, 8, 24),
      flangeMaterial,
    );

    const position = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();

    flange.position.copy(position);
    flange.quaternion.setFromUnitVectors(zAxis, tangent);
    flange.castShadow = true;
    root.add(flange);
  }
}

function addStraightPipe(root: THREE.Group, materials: FactoryMaterials): void {
  const pipeRadius = 0.27;
  const pipeY = 0.95;
  const pipeZ = 6;
  const startX = -5;
  const endX = 12.5;
  const length = endX - startX;

  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(pipeRadius, pipeRadius, length, 24, 1),
    materials.pipe,
  );
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set((startX + endX) / 2, pipeY, pipeZ);
  pipe.castShadow = true;
  pipe.receiveShadow = true;
  root.add(pipe);

  for (const x of [-2.6, 1.4, 5.4, 9.4, 12.4]) {
    const flange = new THREE.Mesh(
      new THREE.TorusGeometry(pipeRadius + 0.09, 0.07, 8, 22),
      materials.brass,
    );
    flange.rotation.y = Math.PI / 2;
    flange.position.set(x, pipeY, pipeZ);
    root.add(flange);
  }

  for (const x of [-1, 4, 9]) {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), materials.ironDark);
    support.position.set(x, 0.35, pipeZ);
    support.castShadow = true;
    root.add(support);
  }
}

function addValveWheel(
  root: THREE.Group,
  materials: FactoryMaterials,
  x: number,
  z: number,
): void {
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 14), materials.brass);
  stem.position.set(x, 1.55, z);
  stem.castShadow = true;
  root.add(stem);

  const wheel = new THREE.Group();
  wheel.position.set(x, 2.05, z);
  wheel.rotation.x = Math.PI / 2;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.07, 8, 26), materials.brass);
  wheel.add(rim);

  for (const angle of [0, Math.PI / 2]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.12), materials.brass);
    spoke.rotation.y = angle;
    wheel.add(spoke);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 12), materials.brass);
  wheel.add(hub);

  root.add(wheel);
}

// ---------------------------------------------------------------------------
// 大型齿轮
// ---------------------------------------------------------------------------
function buildGear(root: THREE.Group, materials: FactoryMaterials): THREE.Group {
  const wheel = new THREE.Group();
  wheel.position.copy(GEAR_POSITION);

  const gearMesh = new THREE.Mesh(
    createGearGeometry(36, 4.3, 4.75, 0.7),
    materials.iron,
  );
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  wheel.add(gearMesh);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.6, 32), materials.copper);
  hub.rotation.x = Math.PI / 2;
  hub.castShadow = true;
  wheel.add(hub);

  // 轮毂螺栓
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10), materials.brass);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(angle) * 0.82, Math.sin(angle) * 0.82, 0.82);
    wheel.add(bolt);
  }

  root.add(wheel);

  // 机架
  const frameZ = -2.4;

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 3.2), materials.ironDark);
  basePlate.position.set(GEAR_POSITION.x, 0.3, frameZ);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  for (const offsetX of [-2.1, 2.1]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.4, 0.85), materials.iron);
    upright.position.set(GEAR_POSITION.x + offsetX, 3.9, frameZ);
    upright.castShadow = true;
    root.add(upright);
  }

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.6, 1), materials.ironDark);
  topBeam.position.set(GEAR_POSITION.x, 7.7, frameZ);
  topBeam.castShadow = true;
  root.add(topBeam);

  for (const angle of [1.02, -1.02]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, 0.24), materials.ironDark);
    brace.position.set(GEAR_POSITION.x, 4.1, frameZ - 0.55);
    brace.rotation.z = angle;
    root.add(brace);
  }

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4.6, 24), materials.iron);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(GEAR_POSITION.x, GEAR_POSITION.y, -0.7);
  shaft.castShadow = true;
  root.add(shaft);

  for (const z of [-2.1, 1.2]) {
    const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.45, 24), materials.brass);
    bearing.rotation.x = Math.PI / 2;
    bearing.position.set(GEAR_POSITION.x, GEAR_POSITION.y, z);
    bearing.castShadow = true;
    root.add(bearing);
  }

  return wheel;
}

// ---------------------------------------------------------------------------
// 工业照明灯
// ---------------------------------------------------------------------------
function buildLamps(root: THREE.Group, materials: FactoryMaterials): void {
  createLamp(root, materials, -20, 9);
  createLamp(root, materials, 15, -6.5);
  // 第三阶段新增的仓储侧工作灯（不投射阴影）
  createLamp(root, materials, 20.8, 12.0);
}

function createLamp(
  root: THREE.Group,
  materials: FactoryMaterials,
  x: number,
  z: number,
): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.3, 18), materials.ironDark);
  base.position.y = 0.15;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 6.1, 14), materials.iron);
  pole.position.y = 3.2;
  pole.castShadow = true;
  group.add(pole);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.55, 20, 1, true),
    materials.shade,
  );
  shade.position.y = 5.95;
  group.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), materials.bulb);
  bulb.position.y = 5.7;
  group.add(bulb);

  const light = new THREE.PointLight(COLORS.lamp, 26, 24, 2);
  light.position.set(0, 5.6, 0);
  group.add(light);

  root.add(group);
}

// ---------------------------------------------------------------------------
// 灯光
// ---------------------------------------------------------------------------
function buildLights(scene: THREE.Scene): LightRig {
  const nodes: THREE.Object3D[] = [];

  const ambient = new THREE.AmbientLight(0x4a3a2a, 0.55);
  scene.add(ambient);
  nodes.push(ambient);

  const hemisphere = new THREE.HemisphereLight(0x2b3038, 0x161008, 0.45);
  scene.add(hemisphere);
  nodes.push(hemisphere);

  // 斜上方暖色主光，模拟厂房高窗与天光，负责投影
  const directional = new THREE.DirectionalLight(0xffb26b, 2.1);
  directional.position.set(16, 26, 14);
  directional.target.position.set(0, 2, 0);
  directional.castShadow = true;
  directional.shadow.mapSize.set(2048, 2048);
  directional.shadow.camera.left = -38;
  directional.shadow.camera.right = 38;
  directional.shadow.camera.top = 34;
  directional.shadow.camera.bottom = -30;
  directional.shadow.camera.near = 1;
  directional.shadow.camera.far = 90;
  directional.shadow.bias = -0.0004;
  directional.shadow.normalBias = 0.03;
  scene.add(directional);
  scene.add(directional.target);
  nodes.push(directional, directional.target);

  // 背后冷色轮廓光，只做金属边缘提亮，不投影
  const rimLight = new THREE.DirectionalLight(0x6d84a6, 0.32);
  rimLight.position.set(-20, 14, -24);
  rimLight.target.position.set(2, 5, 0);
  scene.add(rimLight);
  scene.add(rimLight.target);
  nodes.push(rimLight, rimLight.target);

  // 炉火点光源，位置略在炉门外侧
  const furnaceLight = new THREE.PointLight(0xff7a2e, 44, 28, 2);
  furnaceLight.position.set(BOILER_POSITION.x, 3.9, BOILER_POSITION.z + 4.4);
  scene.add(furnaceLight);
  nodes.push(furnaceLight);

  return { furnaceLight, nodes };
}
