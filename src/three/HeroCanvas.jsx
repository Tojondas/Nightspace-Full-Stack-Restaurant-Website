import React, { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import ThreeErrorBoundary from '../components/ThreeErrorBoundary';
import CocktailGlass3D from './models/CocktailGlass3D';
import CocktailShaker3D from './models/CocktailShaker3D';
import GoldenSplashRibbon3D from './models/GoldenSplashRibbon3D';
import IceCubes3D from './models/IceCubes3D';
import AtmosphericParticles from './models/AtmosphericParticles';

function ResponsiveCamera({ scrollProgressRef, reducedMotion }) {
  const { camera, size } = useThree();
  const baseZ = size.width < 640 ? 7.6 : size.width < 1024 ? 6.4 : 5.5;
  const baseY = size.width < 640 ? 0.65 : 0.45;

  useEffect(() => {
    camera.position.set(size.width < 640 ? 0.2 : 0, baseY, baseZ);
    camera.fov = size.width < 640 ? 48 : 42;
    camera.updateProjectionMatrix();
  }, [camera, size.width, baseY, baseZ]);

  useFrame(() => {
    if (reducedMotion || !scrollProgressRef) return;
    const p = scrollProgressRef.current || 0;
    // Zoom camera gently inward during hero showcase peak (p~0.48), then pull back out
    const zoomCurve = Math.sin(THREE.MathUtils.clamp(p / 0.85, 0, 1) * Math.PI);
    const outPull = THREE.MathUtils.smoothstep(p, 0.55, 1.0);
    const targetZ = baseZ - zoomCurve * 0.85 + outPull * 1.15;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.1);
  });

  return null;
}

function HeroRig({ reducedMotion, scrollProgressRef }) {
  const rigRef = useRef();
  const glassWrapRef = useRef();
  const { size } = useThree();
  const isDesktop = size.width >= 1024;
  const restX = isDesktop ? 1.42 : 0.15;
  const restY = isDesktop ? 0.02 : -0.35;

  useFrame((state) => {
    if (!rigRef.current) return;
    const p = reducedMotion || !scrollProgressRef ? 0 : scrollProgressRef.current || 0;

    // 1) Scroll progression moves rig from right side toward screen center, zooms in, then zooms out
    const inFactor = THREE.MathUtils.smoothstep(p, 0.0, 0.48);
    const outFactor = THREE.MathUtils.smoothstep(p, 0.52, 0.98);
    const targetX = THREE.MathUtils.lerp(restX, 0.0, inFactor);
    const targetY = THREE.MathUtils.lerp(restY, 0.12, inFactor) - outFactor * 0.45;
    const zoomScale =
      1.0 +
      inFactor * (isDesktop ? 0.42 : 0.22) -
      outFactor * (isDesktop ? 0.62 : 0.35);

    rigRef.current.position.x = THREE.MathUtils.lerp(rigRef.current.position.x, targetX, 0.12);
    rigRef.current.position.y = THREE.MathUtils.lerp(rigRef.current.position.y, targetY, 0.12);

    if (glassWrapRef.current) {
      const clampedScale = Math.max(0.45, zoomScale);
      glassWrapRef.current.scale.setScalar(
        THREE.MathUtils.lerp(glassWrapRef.current.scale.x, clampedScale, 0.12)
      );
    }

    if (!reducedMotion) {
      const targetRotY = state.pointer.x * 0.24 + p * Math.PI * 1.25;
      const targetRotX = -state.pointer.y * 0.12 + Math.sin(p * Math.PI) * 0.12;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetRotY, 0.07);
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetRotX, 0.07);
    }
  });

  return (
    <group ref={rigRef} position={[restX, restY, 0]}>
      <group ref={glassWrapRef}>
        <Float speed={reducedMotion ? 0 : 1.35} rotationIntensity={0.12} floatIntensity={0.18}>
          <CocktailGlass3D
            position={[-0.1, -0.92, 0.22]}
            scale={1.18}
            fillLevel={0.82}
            rotationSpeed={reducedMotion ? 0 : 0.22}
            scrollRef={scrollProgressRef}
          />
          <GoldenSplashRibbon3D scrollRef={scrollProgressRef} />
        </Float>

        <CocktailShaker3D
          position={[1.45, -0.45, -0.75]}
          rotation={[0.08, -0.35, 0.16]}
          scale={0.72}
          scrollRef={scrollProgressRef}
        />

        <IceCubes3D spread={0.95} scrollRef={scrollProgressRef} />

        {/* Subtle obsidian pedestal shadow & gold ring glow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -1.26, 0]}>
          <circleGeometry args={[1.95, 64]} />
          <meshStandardMaterial color="#060908" transparent opacity={0.48} roughness={0.2} metalness={0.65} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -1.24, 0]}>
          <ringGeometry args={[1.45, 1.5, 64]} />
          <meshStandardMaterial color="#d8aa54" emissive="#8f661c" emissiveIntensity={0.7} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -1.24, 0]}>
          <ringGeometry args={[1.88, 1.92, 64]} />
          <meshStandardMaterial color="#184e3c" emissive="#0d241c" emissiveIntensity={0.65} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

export default function HeroCanvas({ reducedMotion = false, scrollProgressRef = null }) {
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div className="w-full h-full">
      <ThreeErrorBoundary
        fallback={
          <div className="w-full h-full flex items-center justify-end pr-12 pointer-events-none">
            <img
              src="/images/drink-nebula-martini.jpg"
              alt="Signature Gold Cocktail"
              className="w-72 h-96 object-cover rounded-3xl border border-[#D8AA54]/40 opacity-85 shadow-2xl"
            />
          </div>
        }
      >
        <Canvas
          shadows
          dpr={isCompact ? [1, 1.35] : [1, 1.75]}
          camera={{ position: [0, 0.45, 5.5], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ResponsiveCamera scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} />

          <ambientLight intensity={0.72} color="#f6f3eb" />
          <spotLight position={[4, 6, 4]} angle={0.45} penumbra={0.8} intensity={38} color="#f4df9b" castShadow />
          <spotLight position={[-4.5, 4.5, 3]} angle={0.5} penumbra={0.75} intensity={26} color="#f6f3eb" />
          <pointLight position={[0, -0.2, 2.5]} intensity={10} color="#d8aa54" distance={6} />
          <pointLight position={[1.8, 2.5, -1.5]} intensity={14} color="#16523e" distance={8} />

          <Suspense fallback={null}>
            <Environment preset="night" />
            <HeroRig reducedMotion={reducedMotion} scrollProgressRef={scrollProgressRef} />
            <AtmosphericParticles count={isCompact ? 60 : 120} smokeCount={isCompact ? 6 : 10} />
            <Sparkles count={isCompact ? 18 : 38} scale={[7, 4, 5]} size={2.2} speed={0.35} color="#f4df9b" />
          </Suspense>
        </Canvas>
      </ThreeErrorBoundary>
    </div>
  );
}
