import * as THREE from 'three';

/**
 * 单个喷口的配置。
 * 粒子使用固定容量的环形缓冲池，不会在运行时反复创建 / 销毁 Three.js 对象。
 */
export interface SteamEmitterConfig {
  /** 世界坐标喷口位置 */
  origin: THREE.Vector3;
  /** 主喷射方向，默认竖直向上 */
  direction?: THREE.Vector3;
  /** 每秒生成粒子数 */
  rate: number;
  /** 初速度范围（单位 / 秒） */
  speed: [number, number];
  /** 生命周期范围（秒） */
  life: [number, number];
  /** 起始 / 结束尺寸（世界单位） */
  size: [number, number];
  /** 单颗粒子最高不透明度 */
  opacity: number;
  /** 横向散射强度 */
  spread: number;
  /** 喷口生成半径，默认 spread * 0.25 */
  spawnRadius?: number;
  /** 向上浮力加速度 */
  buoyancy: number;
  /** 持续风漂移速度 */
  wind?: THREE.Vector3;
  /** 周期性脉冲：周期（秒）与强度（0~1） */
  pulsePeriod?: number;
  pulseStrength?: number;
}

export interface SteamEffectsOptions {
  /** 白色蒸汽喷口，可以有多个，速度与密度各自独立 */
  steam: SteamEmitterConfig[];
  /** 烟囱灰黑烟雾 */
  smoke: SteamEmitterConfig;
}

export interface SteamEffectsHandle {
  update(delta: number, elapsed: number): void;
  resize(viewportHeightPx: number, fovDegrees: number): void;
  /** 运行时调整第 index 个蒸汽喷口的发射倍率，不改变固定粒子池容量。 */
  setEmitterRateScale(index: number, scale: number): void;
  getEmitterRateScale(index: number): number;
  dispose(): void;
}

interface EmitterRuntime {
  config: SteamEmitterConfig;
  direction: THREE.Vector3;
  wind: THREE.Vector3;
  phase: number;
  accumulator: number;
  rateScale: number;
}

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  #include <fog_pars_vertex>

  uniform float uPixelScale;

  attribute float aSize;
  attribute float aOpacity;
  attribute float aSeed;

  varying float vOpacity;
  varying float vCell;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // 世界尺寸换算为屏幕像素，保证远近关系正确
    float pointSize = aSize * uPixelScale / max(0.2, -mvPosition.z);
    gl_PointSize = min(pointSize, 512.0);

    vOpacity = aOpacity;
    vCell = floor(mod(aSeed * 4.0, 4.0));

    #include <fog_vertex>
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  #include <fog_pars_fragment>

  uniform sampler2D uMap;
  uniform vec3 uColor;

  varying float vOpacity;
  varying float vCell;

  void main() {
    // 从 2 × 2 的烟雾图集里按粒子种子取一块，避免所有粒子形状一致
    vec2 cellUv = gl_PointCoord * 0.5;
    cellUv.x += mod(vCell, 2.0) * 0.5;
    cellUv.y += floor(vCell / 2.0) * 0.5;

    float alpha = texture2D(uMap, cellUv).a * vOpacity;
    if (alpha < 0.004) {
      discard;
    }

    gl_FragColor = vec4(uColor, alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createSteamEffects(
  parent: THREE.Object3D,
  renderer: THREE.WebGLRenderer,
  options: SteamEffectsOptions,
): SteamEffectsHandle {
  const puffTexture = createPuffAtlas();

  // 容量按最长生命周期估算并留 50% 余量，环形缓冲满了以后覆盖最旧粒子
  const steamCapacity = Math.max(
    180,
    Math.ceil(options.steam.reduce((sum, emitter) => sum + emitter.rate * emitter.life[1], 0) * 1.5),
  );
  const smokeCapacity = Math.max(70, Math.ceil(options.smoke.rate * options.smoke.life[1] * 1.6));

  const steam = new ParticlePlume(parent, puffTexture, steamCapacity, options.steam, 0xe4e0d8, 5);
  const smoke = new ParticlePlume(parent, puffTexture, smokeCapacity, [options.smoke], 0x635e56, 2);

  // 在 main.ts 第一次 resize 之前先给一个按默认 50° 视角估算的像素比例
  const bufferSize = renderer.getDrawingBufferSize(new THREE.Vector2());
  const initialScale = bufferSize.y / (2 * Math.tan(THREE.MathUtils.degToRad(50) * 0.5));
  steam.setPixelScale(initialScale);
  smoke.setPixelScale(initialScale);

  return {
    update(delta: number, elapsed: number): void {
      steam.update(delta, elapsed);
      smoke.update(delta, elapsed);
    },
    resize(viewportHeightPx: number, fovDegrees: number): void {
      const scale = viewportHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDegrees) * 0.5));
      steam.setPixelScale(scale);
      smoke.setPixelScale(scale);
    },
    setEmitterRateScale(index: number, scale: number): void {
      steam.setEmitterRateScale(index, scale);
    },
    getEmitterRateScale(index: number): number {
      return steam.getEmitterRateScale(index);
    },
    dispose(): void {
      steam.dispose();
      smoke.dispose();
      puffTexture.dispose();
    },
  };
}

/**
 * 一个 Points 对象承载全部同类粒子，共享几何体、材质和纹理。
 */
class ParticlePlume {
  private readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly positionAttribute: THREE.BufferAttribute;
  private readonly sizeAttribute: THREE.BufferAttribute;
  private readonly opacityAttribute: THREE.BufferAttribute;
  private readonly seedAttribute: THREE.BufferAttribute;

  private readonly capacity: number;
  private readonly positions: Float32Array;
  private readonly sizes: Float32Array;
  private readonly opacities: Float32Array;
  private readonly seeds: Float32Array;
  private readonly ages: Float32Array;
  private readonly lives: Float32Array;
  private readonly velocities: Float32Array;
  private readonly startSizes: Float32Array;
  private readonly endSizes: Float32Array;
  private readonly baseOpacities: Float32Array;
  private readonly buoyancies: Float32Array;
  private readonly windX: Float32Array;
  private readonly windZ: Float32Array;

  private readonly emitters: EmitterRuntime[];
  private cursor = 0;
  private spawnedSinceUpdate = false;

  constructor(
    parent: THREE.Object3D,
    texture: THREE.Texture,
    capacity: number,
    configs: SteamEmitterConfig[],
    color: number,
    renderOrder: number,
  ) {
    this.capacity = capacity;

    this.positions = new Float32Array(capacity * 3);
    this.sizes = new Float32Array(capacity);
    this.opacities = new Float32Array(capacity);
    this.seeds = new Float32Array(capacity);
    this.ages = new Float32Array(capacity).fill(1);
    this.lives = new Float32Array(capacity).fill(0);
    this.velocities = new Float32Array(capacity * 3);
    this.startSizes = new Float32Array(capacity);
    this.endSizes = new Float32Array(capacity);
    this.baseOpacities = new Float32Array(capacity);
    this.buoyancies = new Float32Array(capacity);
    this.windX = new Float32Array(capacity);
    this.windZ = new Float32Array(capacity);

    this.emitters = configs.map((config) => ({
      config,
      direction: (config.direction ? config.direction.clone() : new THREE.Vector3(0, 1, 0)).normalize(),
      wind: config.wind ? config.wind.clone() : new THREE.Vector3(),
      phase: Math.random() * Math.PI * 2,
      accumulator: 0,
      rateScale: 1,
    }));

    this.geometry = new THREE.BufferGeometry();

    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3);
    this.positionAttribute.setUsage(THREE.DynamicDrawUsage);

    this.sizeAttribute = new THREE.BufferAttribute(this.sizes, 1);
    this.sizeAttribute.setUsage(THREE.DynamicDrawUsage);

    this.opacityAttribute = new THREE.BufferAttribute(this.opacities, 1);
    this.opacityAttribute.setUsage(THREE.DynamicDrawUsage);

    this.seedAttribute = new THREE.BufferAttribute(this.seeds, 1);
    this.seedAttribute.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute('position', this.positionAttribute);
    this.geometry.setAttribute('aSize', this.sizeAttribute);
    this.geometry.setAttribute('aOpacity', this.opacityAttribute);
    this.geometry.setAttribute('aSeed', this.seedAttribute);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uColor: { value: new THREE.Color(color) },
        uPixelScale: { value: 900 },
        // ShaderMaterial 需要显式声明雾效 uniform，渲染器每帧会用场景雾参数覆盖
        fogColor: { value: new THREE.Color(0x0b0c0d) },
        fogNear: { value: 24 },
        fogFar: { value: 118 },
        fogDensity: { value: 0.02 },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
      fog: true,
      toneMapped: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    // 粒子不断改变位置，禁用视锥裁剪，避免包围球滞后导致整片消失
    this.points.frustumCulled = false;
    this.points.renderOrder = renderOrder;
    this.points.matrixAutoUpdate = false;
    this.points.updateMatrix();

    parent.add(this.points);
  }

  setPixelScale(scale: number): void {
    this.material.uniforms.uPixelScale.value = scale;
  }

  setEmitterRateScale(index: number, scale: number): void {
    const emitter = this.emitters[index];
    if (!emitter) {
      return;
    }
    emitter.rateScale = THREE.MathUtils.clamp(scale, 0, 2);
  }

  getEmitterRateScale(index: number): number {
    return this.emitters[index]?.rateScale ?? 0;
  }

  update(delta: number, elapsed: number): void {
    this.emit(delta, elapsed);
    this.simulate(delta, elapsed);

    this.positionAttribute.needsUpdate = true;
    this.sizeAttribute.needsUpdate = true;
    this.opacityAttribute.needsUpdate = true;

    if (this.spawnedSinceUpdate) {
      this.seedAttribute.needsUpdate = true;
      this.spawnedSinceUpdate = false;
    }
  }

  dispose(): void {
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }

  private emit(delta: number, elapsed: number): void {
    for (const emitter of this.emitters) {
      const config = emitter.config;
      let pulse = 1;

      if (config.pulsePeriod && config.pulseStrength) {
        pulse =
          1 +
          config.pulseStrength *
            Math.sin((elapsed * Math.PI * 2) / config.pulsePeriod + emitter.phase);
      }

      emitter.accumulator += config.rate * emitter.rateScale * pulse * delta;

      let guard = 0;
      while (emitter.accumulator >= 1 && guard < 32) {
        this.spawn(emitter);
        emitter.accumulator -= 1;
        guard += 1;
      }
    }
  }

  private spawn(emitter: EmitterRuntime): void {
    const config = emitter.config;
    const index = this.cursor;
    this.cursor = (index + 1) % this.capacity;

    const i3 = index * 3;
    const speed = randRange(config.speed[0], config.speed[1]);
    const life = randRange(config.life[0], config.life[1]);
    const spawnRadius = config.spawnRadius ?? config.spread * 0.25;
    const jitterAngle = Math.random() * Math.PI * 2;
    const jitterDistance = Math.sqrt(Math.random()) * spawnRadius;

    this.positions[i3] = config.origin.x + Math.cos(jitterAngle) * jitterDistance;
    this.positions[i3 + 1] = config.origin.y + (Math.random() - 0.5) * spawnRadius * 0.4;
    this.positions[i3 + 2] = config.origin.z + Math.sin(jitterAngle) * jitterDistance;

    // 在喷射方向周围的球体内取随机速度，避免形成规则直线
    const theta = Math.random() * Math.PI * 2;
    const vertical = Math.random() * 2 - 1;
    const horizontal = Math.sqrt(1 - vertical * vertical);
    const scatter = Math.cbrt(Math.random()) * config.spread;

    this.velocities[i3] =
      emitter.direction.x * speed + Math.cos(theta) * horizontal * scatter;
    this.velocities[i3 + 1] =
      emitter.direction.y * speed + vertical * scatter;
    this.velocities[i3 + 2] =
      emitter.direction.z * speed + Math.sin(theta) * horizontal * scatter;

    this.ages[index] = 0;
    this.lives[index] = life;

    this.startSizes[index] = config.size[0] * randRange(0.85, 1.15);
    this.endSizes[index] = config.size[1] * randRange(0.9, 1.1);
    this.baseOpacities[index] = config.opacity * randRange(0.82, 1.15);

    this.seeds[index] = Math.random();
    this.buoyancies[index] = config.buoyancy;
    this.windX[index] = emitter.wind.x;
    this.windZ[index] = emitter.wind.z;

    this.sizes[index] = this.startSizes[index];
    this.opacities[index] = 0.0001;

    this.spawnedSinceUpdate = true;
  }

  private simulate(delta: number, elapsed: number): void {
    for (let i = 0; i < this.capacity; i += 1) {
      const age = this.ages[i];
      const life = this.lives[i];

      if (age >= life || life <= 0) {
        this.opacities[i] = 0;
        this.sizes[i] = 0;
        continue;
      }

      const nextAge = age + delta;
      this.ages[i] = nextAge;

      const progress = Math.min(nextAge / life, 1);
      const i3 = i * 3;
      const seed = this.seeds[i];

      this.positions[i3] += (this.velocities[i3] + this.windX[i]) * delta;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * delta;
      this.positions[i3 + 2] += (this.velocities[i3 + 2] + this.windZ[i]) * delta;

      // 蒸汽上升过程中逐渐加速，同时叠加低频横向扰动，形成自然的翻卷
      this.velocities[i3 + 1] += this.buoyancies[i] * delta;
      this.velocities[i3] +=
        Math.sin(elapsed * 1.1 + seed * 19 + this.positions[i3 + 1] * 0.42) * 0.2 * delta;
      this.velocities[i3 + 2] +=
        Math.cos(elapsed * 0.85 + seed * 27 + this.positions[i3 + 1] * 0.36) * 0.2 * delta;

      // 快速淡入、中段保持蓬松、最后 45% 生命周期再淡出
      const fadeIn = Math.min(1, progress / 0.1);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.55, 1);
      this.opacities[i] = this.baseOpacities[i] * fadeIn * fadeOut;

      const eased = 1 - Math.pow(1 - progress, 2);
      this.sizes[i] =
        this.startSizes[i] + (this.endSizes[i] - this.startSizes[i]) * eased;
    }
  }
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * 程序化生成 2 × 2 的柔和烟团图集。
 * 每个格子由多组径向渐变叠出不规则云团，并挖掉少量边缘，避免“白球”感。
 */
function createPuffAtlas(): THREE.CanvasTexture {
  const size = 512;
  const cell = size / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法生成蒸汽纹理：Canvas 2D 上下文不可用。');
  }

  ctx.clearRect(0, 0, size, size);

  for (let cellIndex = 0; cellIndex < 4; cellIndex += 1) {
    const offsetX = (cellIndex % 2) * cell;
    const offsetY = Math.floor(cellIndex / 2) * cell;

    for (let blob = 0; blob < 9; blob += 1) {
      const centerX = offsetX + cell * (0.5 + (Math.random() - 0.5) * 0.34);
      const centerY = offsetY + cell * (0.5 + (Math.random() - 0.5) * 0.34);
      const radius = cell * (0.16 + Math.random() * 0.16);

      const gradient = ctx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.04,
        centerX,
        centerY,
        radius,
      );
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.2)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 在边缘挖出小缺口，让烟团轮廓不规则
    ctx.globalCompositeOperation = 'destination-out';
    for (let hole = 0; hole < 14; hole += 1) {
      const centerX = offsetX + cell * (0.5 + (Math.random() - 0.5) * 0.92);
      const centerY = offsetY + cell * (0.5 + (Math.random() - 0.5) * 0.92);
      const radius = cell * (0.03 + Math.random() * 0.08);

      const gradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        radius,
      );
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}
