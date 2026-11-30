import type { PlayerTouchPort } from '../player/playerController';
import type { UiModeController } from './uiMode';

export interface TouchControlsOptions {
  readonly root: HTMLElement;
  readonly input: PlayerTouchPort;
  readonly uiMode: UiModeController;
  readonly onInteractionChange?: (active: boolean) => void;
}

export interface TouchControlsHandle {
  setTarget(label: string | null): void;
  setEnabled(enabled: boolean): void;
  isInteracting(): boolean;
  dispose(): void;
}

const STICK_RADIUS = 42;
const STICK_DEAD_ZONE = 0.15;
const LOOK_SENSITIVITY = 1.3;

export function createTouchControls(options: TouchControlsOptions): TouchControlsHandle {
  const { root, input, uiMode } = options;
  const canvas = document.querySelector<HTMLCanvasElement>('#app canvas');
  const stick = root.querySelector<HTMLElement>('#touch-stick');
  const knob = root.querySelector<HTMLElement>('#touch-stick-knob');
  const sprintButton = root.querySelector<HTMLButtonElement>('#touch-sprint');
  const jumpButton = root.querySelector<HTMLButtonElement>('#touch-jump');
  const crouchButton = root.querySelector<HTMLButtonElement>('#touch-crouch');
  const interactButton = root.querySelector<HTMLButtonElement>('#touch-interact');
  const interactLabel = root.querySelector<HTMLElement>('#touch-interact-label');
  const historyButton = root.querySelector<HTMLButtonElement>('#touch-history');

  let enabled = true;
  let disposed = false;
  let stickPointerId: number | null = null;
  let lookPointerId: number | null = null;
  let lookLastX = 0;
  let lookLastY = 0;
  let sprintActive = false;

  const setInteraction = (active: boolean): void => {
    options.onInteractionChange?.(active);
  };

  const resetStick = (): void => {
    if (stickPointerId !== null && stick?.hasPointerCapture(stickPointerId)) {
      stick.releasePointerCapture(stickPointerId);
    }
    stickPointerId = null;
    if (knob) {
      knob.style.transform = 'translate(-50%, -50%)';
    }
    input.setMove(0, 0);
  };

  const resetLook = (): void => {
    if (lookPointerId !== null && canvas?.hasPointerCapture(lookPointerId)) {
      canvas.releasePointerCapture(lookPointerId);
    }
    lookPointerId = null;
    setInteraction(sprintActive || stickPointerId !== null);
  };

  const resetSprint = (): void => {
    sprintActive = false;
    sprintButton?.classList.remove('touch-button--active');
    input.setSprint(false);
    setInteraction(stickPointerId !== null || lookPointerId !== null);
  };

  const updateStick = (event: PointerEvent): void => {
    if (!stick || stickPointerId !== event.pointerId) {
      return;
    }
    const rect = stick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const length = Math.hypot(dx, dy);
    if (length > STICK_RADIUS) {
      dx = (dx / length) * STICK_RADIUS;
      dy = (dy / length) * STICK_RADIUS;
    }
    if (knob) {
      knob.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }

    const magnitude = Math.min(1, Math.hypot(dx, dy) / STICK_RADIUS);
    if (magnitude < STICK_DEAD_ZONE) {
      input.setMove(0, 0);
      return;
    }
    // 屏幕向上 = 角色向前；归一化后用长度保留模拟量，Player 会按长度降速。
    const directionX = dx / (magnitude * STICK_RADIUS);
    const directionY = dy / (magnitude * STICK_RADIUS);
    const scaled = (magnitude - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE);
    input.setMove(directionX * scaled, -directionY * scaled);
  };

  const handleStickDown = (event: PointerEvent): void => {
    if (!enabled || !stick) {
      return;
    }
    event.preventDefault();
    stickPointerId = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    setInteraction(true);
    updateStick(event);
  };

  const handleStickMove = (event: PointerEvent): void => {
    if (!enabled || stickPointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    updateStick(event);
  };

  const handleStickEnd = (event: PointerEvent): void => {
    if (stickPointerId !== event.pointerId) {
      return;
    }
    resetStick();
    setInteraction(lookPointerId !== null || sprintActive);
  };

  const handleSprintDown = (event: PointerEvent): void => {
    if (!enabled) {
      return;
    }
    event.preventDefault();
    sprintButton?.setPointerCapture(event.pointerId);
    sprintActive = true;
    sprintButton?.classList.add('touch-button--active');
    input.setSprint(true);
    setInteraction(true);
  };

  const handleSprintEnd = (): void => {
    if (!sprintActive) {
      return;
    }
    resetSprint();
  };

  const handleJump = (event: PointerEvent): void => {
    if (!enabled) {
      return;
    }
    event.preventDefault();
    input.jump();
    jumpButton?.classList.add('touch-button--active');
    window.setTimeout(() => jumpButton?.classList.remove('touch-button--active'), 120);
  };

  const handleCrouch = (event: PointerEvent): void => {
    if (!enabled) {
      return;
    }
    event.preventDefault();
    input.crouch();
    crouchButton?.classList.add('touch-button--active');
    window.setTimeout(() => crouchButton?.classList.remove('touch-button--active'), 120);
  };

  const handleInteract = (event: PointerEvent): void => {
    const button = interactButton;
    if (!enabled || !button || button.disabled) {
      return;
    }
    event.preventDefault();
    input.interact();
    button.classList.add('touch-button--active');
    window.setTimeout(() => button.classList.remove('touch-button--active'), 140);
  };

  const handleHistory = (event: PointerEvent): void => {
    if (!enabled) {
      return;
    }
    event.preventDefault();
    input.history();
  };

  const handleCanvasLookDown = (event: PointerEvent): void => {
    if (!enabled || !canvas || event.pointerType === 'mouse') {
      return;
    }
    // 左侧摇杆自己的 Pointer Capture 不会落到画布；这里再保留 32% 安全边。
    if (event.clientX < window.innerWidth * 0.32) {
      return;
    }
    event.preventDefault();
    lookPointerId = event.pointerId;
    lookLastX = event.clientX;
    lookLastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    setInteraction(true);
  };

  const handleCanvasLookMove = (event: PointerEvent): void => {
    if (!enabled || !canvas || lookPointerId !== event.pointerId) {
      return;
    }
    event.preventDefault();
    const dx = event.clientX - lookLastX;
    const dy = event.clientY - lookLastY;
    lookLastX = event.clientX;
    lookLastY = event.clientY;
    input.addLook(dx * LOOK_SENSITIVITY, dy * LOOK_SENSITIVITY);
  };

  const handleCanvasLookEnd = (event: PointerEvent): void => {
    if (lookPointerId !== event.pointerId) {
      return;
    }
    resetLook();
  };

  const handleContextMenu = (event: Event): void => {
    if (enabled) {
      event.preventDefault();
    }
  };

  stick?.addEventListener('pointerdown', handleStickDown);
  stick?.addEventListener('pointermove', handleStickMove);
  stick?.addEventListener('pointerup', handleStickEnd);
  stick?.addEventListener('pointercancel', handleStickEnd);
  stick?.addEventListener('lostpointercapture', handleStickEnd);
  sprintButton?.addEventListener('pointerdown', handleSprintDown);
  sprintButton?.addEventListener('pointerup', handleSprintEnd);
  sprintButton?.addEventListener('pointercancel', handleSprintEnd);
  sprintButton?.addEventListener('lostpointercapture', handleSprintEnd);
  jumpButton?.addEventListener('pointerdown', handleJump);
  crouchButton?.addEventListener('pointerdown', handleCrouch);
  interactButton?.addEventListener('pointerdown', handleInteract);
  historyButton?.addEventListener('pointerdown', handleHistory);
  canvas?.addEventListener('pointerdown', handleCanvasLookDown);
  canvas?.addEventListener('pointermove', handleCanvasLookMove);
  canvas?.addEventListener('pointerup', handleCanvasLookEnd);
  canvas?.addEventListener('pointercancel', handleCanvasLookEnd);
  canvas?.addEventListener('contextmenu', handleContextMenu);

  const unsubscribeMode = uiMode.subscribe((mode) => {
    setEnabled(mode === 'none');
  });

  const setEnabled = (next: boolean): void => {
    if (disposed) {
      return;
    }
    enabled = next;
    root.setAttribute('aria-hidden', next ? 'false' : 'true');
    if (!next) {
      resetStick();
      resetSprint();
      resetLook();
      setInteraction(false);
    }
  };

  return {
    setTarget(label: string | null): void {
      if (!interactButton || !interactLabel) {
        return;
      }
      const available = Boolean(label);
      interactButton.disabled = !available;
      interactLabel.textContent = label ?? '靠近设备';
      interactButton.setAttribute(
        'aria-label',
        available ? `${label}（触摸交互）` : '靠近设备后可交互',
      );
    },
    setEnabled,
    isInteracting(): boolean {
      return stickPointerId !== null || lookPointerId !== null || sprintActive;
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      unsubscribeMode();
      resetStick();
      resetSprint();
      resetLook();
      stick?.removeEventListener('pointerdown', handleStickDown);
      stick?.removeEventListener('pointermove', handleStickMove);
      stick?.removeEventListener('pointerup', handleStickEnd);
      stick?.removeEventListener('pointercancel', handleStickEnd);
      stick?.removeEventListener('lostpointercapture', handleStickEnd);
      sprintButton?.removeEventListener('pointerdown', handleSprintDown);
      sprintButton?.removeEventListener('pointerup', handleSprintEnd);
      sprintButton?.removeEventListener('pointercancel', handleSprintEnd);
      sprintButton?.removeEventListener('lostpointercapture', handleSprintEnd);
      jumpButton?.removeEventListener('pointerdown', handleJump);
      crouchButton?.removeEventListener('pointerdown', handleCrouch);
      interactButton?.removeEventListener('pointerdown', handleInteract);
      historyButton?.removeEventListener('pointerdown', handleHistory);
      canvas?.removeEventListener('pointerdown', handleCanvasLookDown);
      canvas?.removeEventListener('pointermove', handleCanvasLookMove);
      canvas?.removeEventListener('pointerup', handleCanvasLookEnd);
      canvas?.removeEventListener('pointercancel', handleCanvasLookEnd);
      canvas?.removeEventListener('contextmenu', handleContextMenu);
    },
  };
}
