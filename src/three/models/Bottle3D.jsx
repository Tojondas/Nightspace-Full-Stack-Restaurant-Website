import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export default function Bottle3D({
  position = [1.4, -0.5, -0.4],
  rotation = [0, 0, 0.25],
  scale = 0.85,
  scrollRef = null,
  pourStream = false,
}) {
  const bottleRef = useRef();
  const streamRef = useRef();
  const gltf = useGLTF('/models/spirit-bottle.glb');

  const bottleObject = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((child) => {
      if (child.isMesh) {
        if (child.name === 'GoldCap') {
          child.material = new THREE.MeshStandardMaterial({
            color: '#d8aa54',
            metalness: 0.92,
            roughness: 0.2,
            emissive: '#3b280e',
            emissiveIntensity: 0.25,
          });
        } else if (child.name === 'NeonLabel') {
          child.material = new THREE.MeshStandardMaterial({
            color: '#040605',
            emissive: '#d8aa54',
            emissiveIntensity: 0.38,
            metalness: 0.65,
            roughness: 0.28,
          });
        } else {
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#1a3027',
            roughness: 0.1,
            metalness: 0.12,
            transmission: 0.6,
            thickness: 0.5,
            ior: 1.5,
            clearcoat: 1,
            transparent: true,
            opacity: 0.95,
          });
        }
        child.castShadow = true;
      }
    });
    return cloned;
  }, [gltf]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!bottleRef.current) return;

    if (scrollRef && typeof scrollRef.current === 'number') {
      const p = scrollRef.current;
      // Rotate bottle in 3D & tilt to pour into the moving glass
      bottleRef.current.rotation.y = p * Math.PI * 3.0;
      const pourTilt = Math.sin(THREE.MathUtils.clamp((p - 0.1) * 1.5, 0, Math.PI));
      bottleRef.current.rotation.z = 0.15 + pourTilt * 0.95;
      bottleRef.current.position.x = THREE.MathUtils.lerp(1.5, -0.25, THREE.MathUtils.smoothstep(p, 0.1, 0.65));
      bottleRef.current.position.y = THREE.MathUtils.lerp(0.5, 1.35, pourTilt);
    } else {
      bottleRef.current.rotation.y += delta * 0.45;
      bottleRef.current.position.y = position[1] + Math.sin(t * 1.4) * 0.1;
    }

    if (streamRef.current) {
      streamRef.current.scale.y = 0.85 + Math.sin(t * 10) * 0.12;
    }
  });

  return (
    <group ref={bottleRef} position={position} rotation={rotation} scale={scale}>
      <primitive object={bottleObject} />

      {/* Warm Amber Liquid Pour Arc */}
      {pourStream && (
        <mesh ref={streamRef} position={[-0.25, 2.2, 0]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.025, 0.045, 1.4, 16]} />
          <meshStandardMaterial
            color="#d8aa54"
            emissive="#8a5a2b"
            emissiveIntensity={0.8}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}
    </group>
  );
}

useGLTF.preload('/models/spirit-bottle.glb');
