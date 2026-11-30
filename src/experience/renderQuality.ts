/**
 * 渲染像素比集中入口。
 * 普通桌面保留第六阶段的 min(devicePixelRatio, 2)；触摸与 Kiosk 只限 DPR，
 * 不改阴影、材质、粒子或场景内容。
 */
export type RenderProfile = 'desktop' | 'touch' | 'kiosk' | 'low';

export interface RenderQualityHandle {
  readonly profile: RenderProfile;
  readonly pixelRatio: number;
  resolvePixelRatio(): number;
}

export interface RenderQualityOptions {
  readonly isKiosk: boolean;
  readonly isTouch: boolean;
  readonly lowQuality: boolean;
}

export function createRenderQuality(options: RenderQualityOptions): RenderQualityHandle {
  let profile: RenderProfile = 'desktop';
  if (options.lowQuality) {
    profile = 'low';
  } else if (options.isKiosk) {
    profile = 'kiosk';
  } else if (options.isTouch) {
    profile = 'touch';
  }

  const maxRatio = profile === 'low'
    ? 1
    : profile === 'kiosk'
      ? 1.25
      : profile === 'touch'
        ? 1.5
        : 2;

  const resolvePixelRatio = (): number =>
    Math.max(0.75, Math.min(window.devicePixelRatio || 1, maxRatio));

  return {
    profile,
    pixelRatio: resolvePixelRatio(),
    resolvePixelRatio,
  };
}
