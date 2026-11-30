import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const liquidVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec3 pos = position;
    // Animate gentle liquid ripple on top surface
    if (pos.y > 0.15) {
      float wave = sin(pos.x * 5.0 + uTime * 3.0) * cos(pos.z * 5.0 + uTime * 2.4);
      pos.y += wave * uWaveAmp;
    }
    vPos = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const liquidFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    float swirl = sin(vPos.x * 4.5 + uTime * 1.8) * 0.5 + 0.5;
    float vertical = clamp((vPos.y + 0.35) * 1.1, 0.0, 1.0);
    vec3 col = mix(uColorA, uColorB, swirl);
    col = mix(col, uColorC, vertical * 0.65);

    // Fresnel edge luminescence in warm ivory-gold
    float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.2);
    col += vec3(0.92, 0.78, 0.56) * fresnel * 0.42;

    gl_FragColor = vec4(col, 0.88);
  }
`;

export default function CocktailGlass3D({
  position = [0, -0.8, 0],
  scale = 1,
  fillLevel = 0.82,
  liquidColors = ['#8c5112', '#d8aa54', '#fbe9af'],
  rotationSpeed = 0.25,
  interactive = true,
  scrollRef = null,
}) {
  const groupRef = useRef();
  const liquidRef = useRef();
  const garnishRef = useRef();
  const gltf = useGLTF('/models/cocktail-glass.glb');

  const liquidUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 0.025 },
      uColorA: { value: new THREE.Color(liquidColors[0]) },
      uColorB: { value: new THREE.Color(liquidColors[1]) },
      uColorC: { value: new THREE.Color(liquidColors[2]) },
    }),
    [liquidColors]
  );

  // Clone glass meshes and upgrade to physical crystal material
  const glassObject = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((child) => {
      if (child.isMesh) {
        if (child.name === 'GoldRim') {
          child.material = new THREE.MeshStandardMaterial({
            color: '#e6c27a',
            metalness: 0.95,
            roughness: 0.14,
            emissive: '#593d0b',
            emissiveIntensity: 0.25,
          });
        } else {
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#e8f7ff',
            roughness: 0.05,
            metalness: 0.02,
            transmission: 0.9,
            thickness: 0.25,
            ior: 1.52,
            reflectivity: 0.9,
            clearcoat: 1,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 0.95,
          });
        }
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return cloned;
  }, [gltf]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    liquidUniforms.uTime.value = t;

    if (groupRef.current) {
      if (interactive) {
        groupRef.current.rotation.y += delta * rotationSpeed;
      }
      if (scrollRef && typeof scrollRef.current === 'number') {
        const p = scrollRef.current;
        // Subtle 3D tilt driven cleanly by scroll progress
        groupRef.current.rotation.y += delta * (rotationSpeed + p * 0.55);
        groupRef.current.rotation.z = Math.sin(p * Math.PI) * -0.09;
        groupRef.current.rotation.x = Math.sin(p * Math.PI) * 0.14;
      }
    }

    if (liquidRef.current) {
      const targetFill = scrollRef && typeof scrollRef.current === 'number'
        ? THREE.MathUtils.lerp(fillLevel, Math.min(0.96, fillLevel + 0.12), Math.sin(scrollRef.current * Math.PI))
        : fillLevel;
      liquidRef.current.scale.y = THREE.MathUtils.lerp(liquidRef.current.scale.y, targetFill, 0.12);
      liquidRef.current.scale.x = THREE.MathUtils.lerp(liquidRef.current.scale.x, 0.48 + targetFill * 0.52, 0.12);
      liquidRef.current.scale.z = liquidRef.current.scale.x;
    }

    if (garnishRef.current) {
      garnishRef.current.rotation.z = Math.sin(t * 1.4) * 0.12 + 0.3;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <primitive object={glassObject} />

      {/* Animated Swirling Neon Cocktail Liquid */}
      <mesh ref={liquidRef} position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.74, 0.12, 0.66, 48, 8]} />
        <shaderMaterial
          vertexShader={liquidVertexShader}
          fragmentShader={liquidFragmentShader}
          uniforms={liquidUniforms}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Warm Antique Gold Stirrer & Amber Citrus Garnish */}
      <group ref={garnishRef} position={[0.62, 1.62, 0]}>
        <mesh>
          <torusGeometry args={[0.24, 0.032, 16, 40, Math.PI * 1.45]} />
          <meshStandardMaterial
            color="#e6b84d"
            emissive="#5c3e16"
            emissiveIntensity={0.45}
            roughness={0.32}
          />
        </mesh>
        <mesh position={[-0.45, -0.25, 0]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.018, 0.018, 1.55, 16]} />
          <meshStandardMaterial
            color="#e6b84d"
            metalness={0.88}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

useGLTF.preload('/models/cocktail-glass.glb');
