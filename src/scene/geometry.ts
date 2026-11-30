import * as THREE from 'three';

/**
 * 全场景共享的基础几何体。
 * 大量梁、柱、板条、护栏都通过缩放任意尺寸的 BoxGeometry 生成，
 * 减少重复几何体占用的显存，也让 dispose 逻辑保持简单。
 */
export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

/**
 * 用共享单位立方体创建一个任意尺寸的盒子。
 * 位置为盒子中心，尺寸为完整宽/高/深。
 */
export function addBox(
  parent: THREE.Object3D,
  material: THREE.Material,
  size: [number, number, number],
  position: [number, number, number],
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(UNIT_BOX, material);
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * 在两点之间创建一根方截面梁，长度沿两点连线。
 */
export function addBeamBetween(
  parent: THREE.Object3D,
  material: THREE.Material,
  start: THREE.Vector3,
  end: THREE.Vector3,
  thickness: number,
  depth = thickness,
): THREE.Mesh {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const mesh = new THREE.Mesh(UNIT_BOX, material);
  mesh.scale.set(thickness, length, depth);
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * 程序化生成平面齿轮轮廓（带中心孔与减重孔）。
 * 参数使用根圆 / 齿顶圆半径，适合不同直径的齿轮组。
 */
export function createGearGeometry(
  teeth: number,
  rootRadius: number,
  tipRadius: number,
  thickness: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i += 1) {
    const start = i * step;
    const points = [
      { angle: start + step * 0.07, radius: rootRadius },
      { angle: start + step * 0.17, radius: tipRadius },
      { angle: start + step * 0.41, radius: tipRadius },
      { angle: start + step * 0.51, radius: rootRadius },
    ];

    points.forEach((point, pointIndex) => {
      const x = Math.cos(point.angle) * point.radius;
      const y = Math.sin(point.angle) * point.radius;

      if (i === 0 && pointIndex === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    });
  }

  shape.closePath();

  // 中心轴孔
  const hubHole = new THREE.Path();
  hubHole.absarc(0, 0, rootRadius * 0.22, 0, Math.PI * 2, true);
  shape.holes.push(hubHole);

  // 减重孔数量随齿轮尺寸变化，避免小齿轮上孔洞过大
  const cutoutCount = Math.max(4, Math.round(teeth / 6));
  const cutoutRadius = rootRadius * 0.16;
  const cutoutDistance = rootRadius * 0.63;

  for (let i = 0; i < cutoutCount; i += 1) {
    const angle = (i / cutoutCount) * Math.PI * 2;
    const cutout = new THREE.Path();
    cutout.absarc(
      Math.cos(angle) * cutoutDistance,
      Math.sin(angle) * cutoutDistance,
      cutoutRadius,
      0,
      Math.PI * 2,
      true,
    );
    shape.holes.push(cutout);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 6,
  });

  geometry.center();
  return geometry;
}
