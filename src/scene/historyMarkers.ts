import * as THREE from 'three';
import type { ProcessAnchor } from '../history/historyTypes';

/**
 * 流程步骤的地面环标记。
 *
 * 只使用已经核实的设备锚点；不加入碰撞世界、不参与交互射线、不改变相机。
 */
export class HistoryMarkers {
  private readonly scene: THREE.Scene;
  private readonly group = new THREE.Group();
  private readonly outer: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly inner: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private active = false;
  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.group.name = 'history-step-marker';
    this.group.visible = false;
    this.group.renderOrder = 2;

    const outerGeometry = new THREE.RingGeometry(1.18, 1.42, 64);
    const innerGeometry = new THREE.RingGeometry(0.9, 1.04, 64);
    const outerMaterial = new THREE.MeshBasicMaterial({
      color: 0xd07a45,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0xf0c07a,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });

    this.outer = new THREE.Mesh(outerGeometry, outerMaterial);
    this.inner = new THREE.Mesh(innerGeometry, innerMaterial);
    this.outer.rotation.x = -Math.PI / 2;
    this.inner.rotation.x = -Math.PI / 2;
    this.outer.position.y = 0.035;
    this.inner.position.y = 0.04;
    this.group.add(this.outer, this.inner);
    this.scene.add(this.group);
  }

  show(anchor: ProcessAnchor): void {
    // 锚点的 y 是设备交互高度；地面环只需要 x/z，固定在脚边地面。
    this.group.position.set(anchor.x, 0.035, anchor.z);
    this.group.visible = true;
    this.active = true;
    this.elapsed = 0;
    this.applyPulse(0);
  }

  update(delta: number): void {
    if (!this.active) {
      return;
    }

    this.elapsed += delta;
    this.applyPulse(this.elapsed);
  }

  hide(): void {
    this.active = false;
    this.group.visible = false;
  }

  dispose(): void {
    this.hide();
    this.scene.remove(this.group);
    this.group.remove(this.outer, this.inner);
    this.outer.geometry.dispose();
    this.outer.material.dispose();
    this.inner.geometry.dispose();
    this.inner.material.dispose();
  }

  private applyPulse(elapsed: number): void {
    const wave = (Math.sin(elapsed * 3.6) + 1) * 0.5;
    this.outer.material.opacity = 0.42 + wave * 0.2;
    this.outer.scale.setScalar(1 + wave * 0.04);
    this.inner.material.opacity = 0.25 + wave * 0.16;
  }
}
