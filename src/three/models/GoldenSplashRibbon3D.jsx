import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function GoldenSplashRibbon3D({ scrollRef = null }) {
  const ribbonGroupRef = useRef();

  const { mainTubeGeo, rimSplashGeo, droplets } = useMemo(() => {
    // Sweeping helical gold splash ribbon rising around the stem to the marble bar
    const mainPts = [];
    const turns = 1.65;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const angle = u * Math.PI * 2 * turns - 0.6;
      const radius = THREE.MathUtils.lerp(1.42, 0.68, Math.pow(u, 0.8));
      const y = THREE.MathUtils.lerp(-1.22, 0.72, u);
      mainPts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const mainCurve = new THREE.CatmullRomCurve3(mainPts);
    const mainTube = new THREE.TubeGeometry(mainCurve, 96, 0.036, 14, false);

    // Upper crest splash arcing above the martini glass rim
    const splashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.92, 0.15),
      new THREE.Vector3(0.05, 1.38, -0.1),
      new THREE.Vector3(0.55, 1.66, 0.12),
      new THREE.Vector3(0.88, 1.48, 0.25),
    ]);
    const splashTube = new THREE.TubeGeometry(splashCurve, 44, 0.024, 12, false);

    const dropSeeds = [
      [0.32, 1.56, 0.2, 0.042],
      [0.64, 1.82, -0.05, 0.035],
      [0.95, 1.64, 0.3, 0.03],
      [-0.28, 1.42, 0.32, 0.028],
      [-0.85, 0.22, 0.68, 0.038],
      [0.92, -0.45, 0.62, 0.045],
      [-1.08, -0.82, -0.35, 0.032],
    ];

    return {
      mainTubeGeo: mainTube,
      rimSplashGeo: splashTube,
      droplets: dropSeeds,
    };
  }, []);

  useFrame((state, delta) => {
    if (!ribbonGroupRef.current) return;
    const t = state.clock.elapsedTime;
    const p = scrollRef && typeof scrollRef.current === 'number' ? scrollRef.current : 0;

    ribbonGroupRef.current.rotation.y += delta * (0.28 + p * 0.9);
    const scaleBoost = 1 + Math.sin(p * Math.PI) * 0.18 + Math.sin(t * 1.4) * 0.015;
    ribbonGroupRef.current.scale.setScalar(scaleBoost);
  });

  return (
    <group ref={ribbonGroupRef}>
      <mesh geometry={mainTubeGeo}>
        <meshPhysicalMaterial
          color="#f4df9b"
          emissive="#c48a28"
          emissiveIntensity={0.62}
          metalness={0.55}
          roughness={0.12}
          transmission={0.35}
          transparent
          opacity={0.9}
          clearcoat={1}
        />
      </mesh>

      <mesh geometry={rimSplashGeo}>
        <meshPhysicalMaterial
          color="#f9eab8"
          emissive="#d8aa54"
          emissiveIntensity={0.75}
          metalness={0.4}
          roughness={0.1}
          transparent
          opacity={0.92}
        />
      </mesh>

      {droplets.map(([x, y, z, r], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <sphereGeometry args={[r, 16, 16]} />
          <meshStandardMaterial
            color="#f8e8b0"
            emissive="#d8aa54"
            emissiveIntensity={0.85}
            metalness={0.75}
            roughness={0.12}
          />
        </mesh>
      ))}
    </group>
  );
}
