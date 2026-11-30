import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

export function DancingGlassCharacter({ position = [-1.4, -0.35, 0], partyBoost = false }) {
  const rootRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const strawRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const speed = partyBoost || hovered ? 8.5 : 4.8;
    const bounce = Math.abs(Math.sin(t * speed));

    if (rootRef.current) {
      rootRef.current.position.y = position[1] + bounce * 0.24;
      rootRef.current.rotation.z = Math.sin(t * (speed * 0.5)) * 0.12;
      rootRef.current.rotation.y = Math.sin(t * 1.4) * 0.35 + (hovered ? 0.5 : 0);
      const targetScale = hovered ? 1.12 : 1.0;
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, 0.12));
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.z = 0.65 + Math.sin(t * speed) * 0.5;
      rightArmRef.current.rotation.z = -0.65 - Math.cos(t * speed) * 0.5;
    }
    if (strawRef.current) {
      strawRef.current.rotation.z = -0.35 + Math.sin(t * speed * 1.2) * 0.14;
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.16, 0.72, 32, 1, false]} />
        <meshPhysicalMaterial
          color="#f6f3eb"
          transmission={0.78}
          roughness={0.08}
          thickness={0.3}
          transparent
          opacity={0.86}
        />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.52, 0.14, 0.52, 32]} />
        <meshStandardMaterial color="#d8aa54" emissive="#6d471f" emissiveIntensity={0.65} roughness={0.22} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.5, 16]} />
        <meshStandardMaterial color="#d8aa54" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, -0.36, 0]}>
        <cylinderGeometry args={[0.36, 0.4, 0.06, 32]} />
        <meshStandardMaterial color="#d8aa54" metalness={0.9} roughness={0.18} />
      </mesh>

      <mesh position={[-0.18, 0.52, 0.49]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color="#f6f3eb" emissive="#f6f3eb" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.18, 0.52, 0.49]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color="#f6f3eb" emissive="#f6f3eb" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 0.38, 0.44]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.11, 0.02, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#f6f3eb" emissive="#d8aa54" emissiveIntensity={0.6} />
      </mesh>

      <group ref={leftArmRef} position={[-0.45, 0.35, 0]}>
        <mesh position={[-0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.035, 0.34, 8, 12]} />
          <meshStandardMaterial color="#d8aa54" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.45, 0.35, 0]}>
        <mesh position={[0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.035, 0.34, 8, 12]} />
          <meshStandardMaterial color="#d8aa54" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>

      <mesh ref={strawRef} position={[0.25, 0.92, 0]} rotation={[0, 0, -0.35]}>
        <cylinderGeometry args={[0.03, 0.03, 0.72, 14]} />
        <meshStandardMaterial color="#d8aa54" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function DancingBottleCharacter({ position = [1.4, -0.45, 0], partyBoost = false }) {
  const rootRef = useRef();
  const visorRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const speed = partyBoost || hovered ? 8.5 : 4.8;
    const bounce = Math.abs(Math.cos(t * speed));

    if (rootRef.current) {
      rootRef.current.position.y = position[1] + bounce * 0.22;
      rootRef.current.rotation.z = Math.cos(t * (speed * 0.5)) * 0.11;
      rootRef.current.rotation.y = Math.cos(t * 1.2) * 0.35 - (hovered ? 0.5 : 0);
      const targetScale = hovered ? 1.1 : 1.0;
      rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, 0.12));
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.z = -0.5 + Math.cos(t * speed) * 0.45;
      rightArmRef.current.rotation.z = 0.5 - Math.sin(t * speed) * 0.45;
    }
    if (visorRef.current) {
      visorRef.current.material.emissiveIntensity = 0.65 + Math.sin(t * 6) * 0.2;
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.45, 1.15, 32]} />
        <meshPhysicalMaterial
          color="#060908"
          roughness={0.14}
          metalness={0.2}
          clearcoat={1}
          emissive="#0c1915"
          emissiveIntensity={0.3}
        />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.16, 0.42, 0.3, 32]} />
        <meshPhysicalMaterial color="#0d241c" roughness={0.14} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <cylinderGeometry args={[0.15, 0.16, 0.35, 24]} />
        <meshStandardMaterial color="#d8aa54" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh ref={visorRef} position={[0, 0.56, 0.39]}>
        <boxGeometry args={[0.58, 0.16, 0.14]} />
        <meshStandardMaterial color="#d8aa54" emissive="#d8aa54" emissiveIntensity={0.7} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.445, 0.445, 0.28, 32]} />
        <meshStandardMaterial color="#d8aa54" metalness={0.85} roughness={0.22} />
      </mesh>
      <group ref={leftArmRef} position={[-0.44, 0.4, 0]}>
        <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.038, 0.32, 8, 12]} />
          <meshStandardMaterial color="#f6f3eb" roughness={0.3} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.44, 0.4, 0]}>
        <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.038, 0.32, 8, 12]} />
          <meshStandardMaterial color="#f6f3eb" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

export function EqualizerPillars3D({ partyBoost = false }) {
  const pillarRefs = useRef([]);
  const count = 11;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const speed = partyBoost ? 9 : 5;
    pillarRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const h = 0.25 + Math.abs(Math.sin(t * speed + i * 0.55)) * (partyBoost ? 1.35 : 0.9);
      mesh.scale.y = h;
      mesh.position.y = -0.85 + h * 0.5;
    });
  });

  return (
    <group position={[0, 0, -1.2]}>
      {Array.from({ length: count }).map((_, i) => {
        const x = (i - (count - 1) / 2) * 0.46;
        const color = i % 3 === 0 ? '#d8aa54' : i % 3 === 1 ? '#5f7f6d' : '#f6f3eb';
        return (
          <mesh key={i} ref={(el) => (pillarRefs.current[i] = el)} position={[x, -0.4, 0]}>
            <boxGeometry args={[0.24, 1, 0.24]} />
            <meshStandardMaterial color={color} metalness={0.4} roughness={0.25} />
          </mesh>
        );
      })}
      <Float speed={2} rotationIntensity={0.4} floatIntensity={0.5}>
        <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 4, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color="#d8aa54" metalness={0.85} roughness={0.18} />
        </mesh>
      </Float>
    </group>
  );
}
