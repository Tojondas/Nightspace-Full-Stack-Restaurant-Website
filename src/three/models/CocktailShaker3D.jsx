import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CocktailShaker3D({
  position = [1.45, -0.42, -0.65],
  rotation = [0.08, -0.35, 0.16],
  scale = 0.72,
  scrollRef = null,
}) {
  const shakerRef = useRef();

  const { bodyGeo, capGeo } = useMemo(() => {
    const bodyPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.38, 0.08),
      new THREE.Vector2(0.46, 1.28),
      new THREE.Vector2(0.45, 1.38),
      new THREE.Vector2(0.31, 1.66),
      new THREE.Vector2(0.29, 1.72),
    ];
    const capPts = [
      new THREE.Vector2(0.29, 1.72),
      new THREE.Vector2(0.25, 1.82),
      new THREE.Vector2(0.18, 1.94),
      new THREE.Vector2(0.18, 2.12),
      new THREE.Vector2(0.15, 2.17),
      new THREE.Vector2(0.0, 2.17),
    ];
    return {
      bodyGeo: new THREE.LatheGeometry(bodyPts, 48),
      capGeo: new THREE.LatheGeometry(capPts, 40),
    };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!shakerRef.current) return;
    const p = scrollRef && typeof scrollRef.current === 'number' ? scrollRef.current : 0;

    // Gentle hover at rest, gracefully glides right & back during hero scroll zoom
    const drift = THREE.MathUtils.smoothstep(p, 0.08, 0.55);
    const targetX = position[0] + drift * 1.15;
    const targetY = position[1] + Math.sin(t * 1.15) * 0.08 + drift * 0.35;
    const targetScale = scale * (1 - drift * 0.35);

    shakerRef.current.position.x = THREE.MathUtils.lerp(shakerRef.current.position.x, targetX, 0.1);
    shakerRef.current.position.y = THREE.MathUtils.lerp(shakerRef.current.position.y, targetY, 0.1);
    shakerRef.current.scale.setScalar(THREE.MathUtils.lerp(shakerRef.current.scale.x, targetScale, 0.1));
    shakerRef.current.rotation.y += delta * 0.22;
    shakerRef.current.rotation.z = rotation[2] + Math.sin(t * 0.7) * 0.04 + drift * 0.2;
  });

  return (
    <group ref={shakerRef} position={position} rotation={rotation} scale={scale}>
      <mesh geometry={bodyGeo} castShadow>
        <meshStandardMaterial
          color="#0d241c"
          metalness={0.86}
          roughness={0.22}
          emissive="#071410"
          emissiveIntensity={0.25}
        />
      </mesh>
      <mesh position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.455, 0.016, 12, 48]} />
        <meshStandardMaterial color="#f4df9b" metalness={0.96} roughness={0.14} />
      </mesh>
      <mesh geometry={capGeo} castShadow>
        <meshStandardMaterial
          color="#d8aa54"
          metalness={0.95}
          roughness={0.16}
          emissive="#63450f"
          emissiveIntensity={0.28}
        />
      </mesh>
    </group>
  );
}
