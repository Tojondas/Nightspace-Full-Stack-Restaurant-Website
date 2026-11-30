import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const CUBE_LAYOUT = [
  { base: [-2.1, 1.25, -0.4], speed: 0.9, phase: 0.2, scale: 0.52 },
  { base: [2.15, 0.95, 0.3], speed: 1.15, phase: 1.4, scale: 0.44 },
  { base: [-1.45, -0.45, 0.7], speed: 0.8, phase: 2.3, scale: 0.38 },
  { base: [1.55, -0.85, -0.6], speed: 1.05, phase: 3.1, scale: 0.48 },
  { base: [0.15, 1.85, -0.9], speed: 0.75, phase: 4.5, scale: 0.4 },
  { base: [-0.2, 0.4, 0.1], speed: 1.25, phase: 5.2, scale: 0.32 },
];

export default function IceCubes3D({ scrollRef = null, spread = 1 }) {
  const groupRefs = useRef([]);
  const gltf = useGLTF('/models/ice-cube.glb');

  const cubes = useMemo(() => {
    return CUBE_LAYOUT.map((cfg) => {
      const clone = gltf.scene.clone(true);
      clone.traverse((child) => {
        if (child.isMesh) {
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#c9f6ff',
            roughness: 0.06,
            metalness: 0.04,
            transmission: 0.88,
            thickness: 0.4,
            ior: 1.31,
            clearcoat: 1,
            transparent: true,
            opacity: 0.86,
          });
        }
      });
      return { ...cfg, mesh: clone };
    });
  }, [gltf]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const p = scrollRef && typeof scrollRef.current === 'number' ? scrollRef.current : 0;
    const expansion = 1 + p * 0.95;

    cubes.forEach((cube, idx) => {
      const ref = groupRefs.current[idx];
      if (!ref) return;
      ref.rotation.x += delta * 0.45 * cube.speed;
      ref.rotation.y += delta * 0.6 * cube.speed;
      ref.position.x = cube.base[0] * spread * expansion + Math.sin(t * cube.speed + cube.phase) * 0.14;
      ref.position.y = cube.base[1] * spread + Math.cos(t * cube.speed * 0.9 + cube.phase) * 0.22;
      ref.position.z = cube.base[2] + Math.sin(t * 0.5 + cube.phase) * 0.18;
    });
  });

  return (
    <group>
      {cubes.map((cube, idx) => (
        <group
          key={idx}
          ref={(el) => (groupRefs.current[idx] = el)}
          position={cube.base}
          scale={cube.scale}
        >
          <primitive object={cube.mesh} />
        </group>
      ))}
    </group>
  );
}

useGLTF.preload('/models/ice-cube.glb');
