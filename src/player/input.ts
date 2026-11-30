/**
 * 第三人称角色的键盘/鼠标输入与 Pointer Lock 管理。
 *
 * 说明：
 * - Pointer Lock 成功时使用 movementX/movementY 累积观察增量。
 * - 若浏览器拒绝 Pointer Lock，则保留“按住左键拖动视角”的降级路径，
 *   保证内嵌浏览器或受限环境下仍然可以观察场景。
 * - 输入模块不直接修改角色或相机，只提供每帧消费的命令。
 * - 第五阶段在同一套键盘监听上增加 E 交互和面板 Esc 取消，不按设备另注册监听。
 */

import type { InteractionInputCommand } from '../interaction/interactionTypes';

export interface InputCallbacks {
  onLockChanged?: (locked: boolean, supported: boolean) => void;
  onLockError?: () => void;
}

export interface LookDelta {
  x: number;
  y: number;
}

export interface PlayerInputOptions {
  readonly touchMode?: boolean;
}

export interface PlayerCommand {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  crouchToggle: boolean;
  reset: boolean;
}

export class PlayerInput {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: InputCallbacks;
  private readonly touchMode: boolean;
  private readonly keys = new Set<string>();

  private lookX = 0;
  private lookY = 0;
  private jumpQueued = false;
  private crouchToggleQueued = false;
  private resetQueued = false;
  private interactQueued = false;
  private cancelQueued = false;
  private historyQueued = false;
  private modalActive = false;

  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;

  private pointerLocked = false;
  private lockSupported = true;
  private dragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  private readonly debugCommand: PlayerCommand = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jump: false,
    crouchToggle: false,
    reset: false,
  };

  private readonly debugInteraction: InteractionInputCommand = {
    interact: false,
    cancel: false,
    history: false,
  };

  private readonly debugLook: LookDelta = { x: 0, y: 0 };

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: InputCallbacks = {},
    options: PlayerInputOptions = {},
  ) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.touchMode = options.touchMode ?? false;

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);

    this.lockSupported =
      typeof this.canvas.requestPointerLock === 'function';
  }

  get isLocked(): boolean {
    return this.pointerLocked;
  }

  get isPointerLockSupported(): boolean {
    return this.lockSupported;
  }

  get isDragging(): boolean {
    return this.dragging;
  }

  get isModalActive(): boolean {
    return this.modalActive;
  }

  /**
   * UI 面板模式的输入门控。
   *
   * 打开面板时清空移动/跳跃/蹲伏/重置状态，释放 Pointer Lock，让鼠标可以去
   * 点击 HTML 面板；关闭时只恢复游戏输入，不自动重新锁定鼠标。
   */
  setModalActive(active: boolean): void {
    if (this.modalActive === active) {
      return;
    }

    this.modalActive = active;
    this.resetMotion();
    this.touchSprint = false;

    if (active && this.pointerLocked) {
      document.exitPointerLock();
    }
  }

  consumeInteractionCommand(): InteractionInputCommand {
    this.debugInteraction.interact = this.interactQueued;
    this.debugInteraction.cancel = this.cancelQueued;
    this.debugInteraction.history = this.historyQueued;
    this.interactQueued = false;
    this.cancelQueued = false;
    this.historyQueued = false;
    return this.debugInteraction;
  }

  /** 点击画布时调用；必须在用户手势的同步调用栈里发起。 */
  requestPointerLock(): void {
    if (this.pointerLocked || this.modalActive) {
      return;
    }

    if (!this.lockSupported) {
      this.callbacks.onLockError?.();
      return;
    }

    const result = this.canvas.requestPointerLock();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        // 保留本次按下的拖动状态，让没有 Pointer Lock 的环境仍可用鼠标观察。
        // 不永久关闭锁定能力，用户可以在下一次点击时重试。
        this.callbacks.onLockError?.();
      });
    }
  }

  /** 触摸摇杆写入模拟量轴；键盘仍作为混合设备后备。 */
  setTouchMove(x: number, z: number): void {
    if (this.modalActive) {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      return;
    }
    this.touchMoveX = x;
    this.touchMoveZ = z;
  }

  setTouchSprint(active: boolean): void {
    this.touchSprint = active && !this.modalActive;
  }

  queueTouchJump(): void {
    if (!this.modalActive) {
      this.jumpQueued = true;
    }
  }

  queueTouchCrouch(): void {
    if (!this.modalActive) {
      this.crouchToggleQueued = true;
    }
  }

  queueTouchInteract(): void {
    if (!this.modalActive) {
      this.interactQueued = true;
    }
  }

  queueTouchHistory(): void {
    if (!this.modalActive) {
      this.historyQueued = true;
    }
  }

  /** 触摸拖动只叠加到同一观察增量，不建立第二套相机。 */
  addTouchLook(deltaX: number, deltaY: number): void {
    if (this.modalActive) {
      return;
    }
    this.lookX += deltaX;
    this.lookY += deltaY;
  }

  /** 每帧消费观察增量，返回复用对象；调用方不可跨帧保留引用。 */
  consumeLook(): LookDelta {
    this.debugLook.x = this.lookX;
    this.debugLook.y = this.lookY;
    this.lookX = 0;
    this.lookY = 0;
    return this.debugLook;
  }

  /** 每帧消费按键命令；跳跃/蹲伏/重置只触发一次。 */
  consumeCommand(): PlayerCommand {
    if (this.modalActive) {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchSprint = false;
      this.debugCommand.moveX = 0;
      this.debugCommand.moveZ = 0;
      this.debugCommand.sprint = false;
      this.debugCommand.jump = false;
      this.debugCommand.crouchToggle = false;
      this.debugCommand.reset = false;
      this.jumpQueued = false;
      this.crouchToggleQueued = false;
      this.resetQueued = false;
      return this.debugCommand;
    }

    const keyboardX =
      (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const keyboardZ =
      (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const hasTouchAxis = Math.hypot(this.touchMoveX, this.touchMoveZ) > 0.001;
    this.debugCommand.moveX = hasTouchAxis ? this.touchMoveX : keyboardX;
    this.debugCommand.moveZ = hasTouchAxis ? this.touchMoveZ : keyboardZ;
    this.debugCommand.sprint = this.touchSprint
      || this.keys.has('ShiftLeft')
      || this.keys.has('ShiftRight');
    this.debugCommand.jump = this.jumpQueued;
    this.debugCommand.crouchToggle = this.crouchToggleQueued;
    this.debugCommand.reset = this.resetQueued;

    this.jumpQueued = false;
    this.crouchToggleQueued = false;
    this.resetQueued = false;

    return this.debugCommand;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);

    this.keys.clear();
    this.jumpQueued = false;
    this.crouchToggleQueued = false;
    this.resetQueued = false;
    this.interactQueued = false;
    this.cancelQueued = false;
    this.historyQueued = false;
    this.modalActive = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.dragging = false;
    this.lookX = 0;
    this.lookY = 0;

    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    // 面板是输入模态：只保留一次 Esc 关闭命令和 H 历史命令，所有游戏按键都被屏蔽。
    if (this.modalActive) {
      if (event.code === 'Escape') {
        event.preventDefault();
        if (!event.repeat) {
          this.cancelQueued = true;
        }
      } else if (event.code === 'KeyH') {
        event.preventDefault();
        if (!event.repeat) {
          this.historyQueued = true;
        }
      }
      return;
    }

    switch (event.code) {
      case 'KeyW':
      case 'KeyA':
      case 'KeyS':
      case 'KeyD':
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.add(event.code);
        event.preventDefault();
        break;
      case 'Space':
        event.preventDefault();
        if (!event.repeat) {
          this.jumpQueued = true;
        }
        break;
      case 'KeyC':
        if (!event.repeat) {
          this.crouchToggleQueued = true;
        }
        break;
      case 'KeyR':
        if (!event.repeat) {
          this.resetQueued = true;
        }
        break;
      case 'KeyE':
        if (!event.repeat) {
          this.interactQueued = true;
        }
        break;
      case 'KeyH':
        event.preventDefault();
        if (!event.repeat) {
          this.historyQueued = true;
        }
        break;
      case 'Escape':
        // Pointer Lock 通常由浏览器直接响应 Esc；这里同时清理拖拽降级状态，
        // 保证内嵌浏览器里按住左键拖动时也能用 Esc 结束观察。
        this.resetMotion();
        if (this.pointerLocked) {
          document.exitPointerLock();
        }
        break;
      default:
        break;
    }
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private handleBlur = (): void => {
    this.resetMotion();
  };

  private handleVisibilityChange = (): void => {
    // 切到后台时清空按键，防止回到页面后仍保持“幽灵按键”状态。
    this.resetMotion();
  };

  private resetMotion(): void {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSprint = false;
    this.dragging = false;
    this.lookX = 0;
    this.lookY = 0;
    this.jumpQueued = false;
    this.crouchToggleQueued = false;
    this.resetQueued = false;
    this.interactQueued = false;
    this.cancelQueued = false;
    this.historyQueued = false;
  }

  private handleMouseDown = (event: MouseEvent): void => {
    if (this.touchMode || this.modalActive || event.button !== 0) {
      return;
    }

    this.dragging = true;
    this.lastMouseX = event.clientX;
    this.lastMouseY = event.clientY;

    // 点击画布即请求锁定。失败时 dragging 继续提供拖拽视角回退。
    if (!this.pointerLocked) {
      this.requestPointerLock();
    }
  };

  private handleMouseUp = (): void => {
    this.dragging = false;
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (this.touchMode || this.modalActive) {
      return;
    }

    if (this.pointerLocked) {
      this.lookX += event.movementX;
      this.lookY += event.movementY;
      return;
    }

    if (!this.dragging) {
      return;
    }

    // Some embedded browsers expose movementX but not Pointer Lock.
    const deltaX = Number.isFinite(event.movementX)
      ? event.movementX
      : event.clientX - this.lastMouseX;
    const deltaY = Number.isFinite(event.movementY)
      ? event.movementY
      : event.clientY - this.lastMouseY;

    this.lastMouseX = event.clientX;
    this.lastMouseY = event.clientY;
    this.lookX += deltaX;
    this.lookY += deltaY;
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;

    if (this.pointerLocked) {
      this.lockSupported = true;
      this.dragging = false;
      this.lookX = 0;
      this.lookY = 0;
    }

    this.callbacks.onLockChanged?.(this.pointerLocked, this.lockSupported);
  };

  private handlePointerLockError = (): void => {
    this.pointerLocked = false;
    // Pointer Lock 可能因窗口失焦、浏览器策略或用户取消而失败。
    // 保留支持状态，让下一次用户手势可以重新请求。
    this.callbacks.onLockError?.();
  };

  private handleContextMenu = (event: Event): void => {
    event.preventDefault();
  };
}
