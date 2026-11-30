import * as THREE from 'three';
import {
  PLAYER_SPAWN_CANDIDATES,
  WALKABLE_AREAS,
} from '../scene/layout';
import { PlayerCollisionWorld } from './collision';
import { PlayerInput } from './input';
import { Player, type PlayerSpawn } from './player';
import { ThirdPersonCamera } from './playerCamera';
import type { InteractionInputCommand } from '../interaction/interactionTypes';

/**
 * 第四阶段总装：输入 → 角色物理 → 第三人称相机 → HUD 指针锁定状态。
 * 工厂场景继续由 main.ts 的 factory.update() 驱动，两者互不改写。
 */

export interface PlayerDebugState {
  spawnId: string;
  position: { x: number; y: number; z: number };
  heading: number;
  speed: number;
  crouchAmount: number;
  capsuleHeight: number;
  grounded: boolean;
  pointerLocked: boolean;
  modalActive: boolean;
  cameraPosition: { x: number; y: number; z: number };
  cameraYaw: number;
  cameraPitch: number;
}

export interface PlayerTouchPort {
  setMove(x: number, z: number): void;
  setSprint(active: boolean): void;
  jump(): void;
  crouch(): void;
  interact(): void;
  history(): void;
  addLook(deltaX: number, deltaY: number): void;
}

export interface PlayerControllerHandle {
  readonly player: Player;
  readonly touch: PlayerTouchPort;
  readonly view: ThirdPersonCamera;
  update(delta: number): void;
  reset(): void;
  dispose(): void;
  setModalActive(active: boolean): void;
  requestPointerLock(): void;
  consumeInteractionCommand(): InteractionInputCommand;
  getDebugState(): PlayerDebugState;
}

const RADIUS = 0.34;
const STANDING_HEIGHT = 1.8;

function isInsideWalkable(x: number, z: number): boolean {
  return WALKABLE_AREAS.some(
    (area) =>
      x >= area.bounds.minX &&
      x <= area.bounds.maxX &&
      z >= area.bounds.minZ &&
      z <= area.bounds.maxZ,
  );
}

function candidateToSpawn(candidate: (typeof PLAYER_SPAWN_CANDIDATES)[number]): PlayerSpawn {
  return {
    id: candidate.id,
    position: [
      candidate.position[0],
      candidate.position[1],
      candidate.position[2],
    ],
    heading: candidate.heading,
  };
}

function chooseSpawn(world: PlayerCollisionWorld): PlayerSpawn {
  const preferred = PLAYER_SPAWN_CANDIDATES.find(
    (candidate) => candidate.id === 'front-east',
  );
  const walkableCandidates = PLAYER_SPAWN_CANDIDATES.filter((candidate) =>
    isInsideWalkable(candidate.position[0], candidate.position[2]),
  );
  const ordered = [
    preferred,
    ...walkableCandidates,
    ...PLAYER_SPAWN_CANDIDATES,
  ].filter(
    (candidate): candidate is (typeof PLAYER_SPAWN_CANDIDATES)[number] =>
      candidate !== undefined,
  );

  const checked = new Set<string>();
  const testPosition = new THREE.Vector3();

  for (const candidate of ordered) {
    if (checked.has(candidate.id)) {
      continue;
    }
    checked.add(candidate.id);

    testPosition.set(
      candidate.position[0],
      candidate.position[1],
      candidate.position[2],
    );

    if (world.isCircleFree(testPosition, RADIUS, candidate.position[1], STANDING_HEIGHT)) {
      return candidateToSpawn(candidate);
    }
  }

  // 若环境数据被未来调整到所有候选点都冲突，仍然保留 front-east，
  // 并在控制台提示，而不是静默把玩家放到厂房中心。
  console.warn('[SteamFactory] 没有找到无碰撞出生点，回退到 front-east。');
  return candidateToSpawn(PLAYER_SPAWN_CANDIDATES[1] ?? PLAYER_SPAWN_CANDIDATES[0]);
}

export interface PlayerControllerOptions {
  readonly touchMode?: boolean;
}

export function createPlayerController(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  domElement: HTMLCanvasElement,
  options: PlayerControllerOptions = {},
): PlayerControllerHandle {
  const collisionWorld = new PlayerCollisionWorld();
  const spawn = chooseSpawn(collisionWorld);
  const player = new Player(scene, collisionWorld, spawn);
  const view = new ThirdPersonCamera(camera, collisionWorld);

  view.resetToHeading(player.state.heading, player.state);

  const lockOverlay = document.querySelector<HTMLDivElement>('#lock-overlay');
  const lockTitle = document.querySelector<HTMLParagraphElement>('#lock-overlay-title');
  const lockMeta = document.querySelector<HTMLParagraphElement>('#lock-overlay-meta');
  const body = document.body;

  const showLockOverlay = (title: string, meta: string): void => {
    if (lockOverlay) {
      lockOverlay.classList.remove('lock-overlay--hidden');
      lockOverlay.setAttribute('aria-hidden', 'false');
    }
    if (lockTitle) {
      lockTitle.textContent = title;
    }
    if (lockMeta) {
      lockMeta.textContent = meta;
    }
  };

  const hideLockOverlay = (): void => {
    if (lockOverlay) {
      lockOverlay.classList.add('lock-overlay--hidden');
      lockOverlay.setAttribute('aria-hidden', 'true');
    }
  };

  const input = new PlayerInput(domElement, {
    onLockChanged(locked, supported) {
      body.classList.toggle('is-pointer-locked', locked);
      body.classList.toggle('has-pointer-lock-error', !locked && !supported);

      if (locked) {
        hideLockOverlay();
      } else {
        showLockOverlay(
          supported ? '点击画面锁定鼠标' : '鼠标锁定不可用',
          supported
            ? 'WASD 移动 · Shift 奔跑 · Space 跳跃 · C 蹲伏 · R 出生点'
            : '可按住左键拖动视角 · WASD 移动 · Shift 奔跑 · Space 跳跃',
        );
      }
    },
    onLockError() {
      body.classList.add('has-pointer-lock-error');
      showLockOverlay(
        '鼠标锁定未成功',
        '按住左键拖动视角，或再次点击画面重试',
      );
    },
  }, { touchMode: options.touchMode });

  if (!options.touchMode && !input.isPointerLockSupported) {
    body.classList.add('has-pointer-lock-error');
    showLockOverlay(
      '鼠标锁定不可用',
      '按住左键拖动视角 · WASD 移动 · Shift 奔跑 · Space 跳跃',
    );
  }

  const handleWindowBlur = (): void => {
    if (!input.isLocked) {
      body.classList.remove('has-pointer-lock-error');
    }
  };
  window.addEventListener('blur', handleWindowBlur);

  const reset = (): void => {
    player.resetToSpawn();
    view.resetToHeading(player.state.heading, player.state);
  };

  const touch: PlayerTouchPort = {
    setMove: (x, z) => input.setTouchMove(x, z),
    setSprint: (active) => input.setTouchSprint(active),
    jump: () => input.queueTouchJump(),
    crouch: () => input.queueTouchCrouch(),
    interact: () => input.queueTouchInteract(),
    history: () => input.queueTouchHistory(),
    addLook: (deltaX, deltaY) => input.addTouchLook(deltaX, deltaY),
  };

  return {
    player,
    view,
    touch,
    update(delta) {
      const look = input.consumeLook();
      view.applyLook(look.x, look.y);

      const command = input.consumeCommand();
      if (command.reset) {
        reset();
      } else {
        player.update(delta, command, view.yaw);
      }

      view.update(delta, player.state);
    },
    reset,
    setModalActive(active: boolean) {
      input.setModalActive(active);
      if (active) {
        player.freezeHorizontalMotion();
      }
    },
    requestPointerLock(): void {
      if (options.touchMode) {
        return;
      }
      input.requestPointerLock();
    },
    consumeInteractionCommand(): InteractionInputCommand {
      return input.consumeInteractionCommand();
    },
    dispose() {
      window.removeEventListener('blur', handleWindowBlur);
      input.dispose();
      player.dispose();
      body.classList.remove('is-pointer-locked', 'has-pointer-lock-error');
    },
    getDebugState(): PlayerDebugState {
      const position = player.state.position;
      return {
        spawnId: spawn.id,
        position: { x: position.x, y: position.y, z: position.z },
        heading: player.state.heading,
        speed: player.state.speed,
        crouchAmount: player.state.crouchAmount,
        capsuleHeight: player.state.capsuleHeight,
        grounded: player.state.grounded,
        pointerLocked: input.isLocked,
        modalActive: input.isModalActive,
        cameraPosition: {
          x: camera.position.x,
          y: camera.position.y,
          z: camera.position.z,
        },
        cameraYaw: view.yaw,
        cameraPitch: view.pitch,
      };
    },
  };
}
