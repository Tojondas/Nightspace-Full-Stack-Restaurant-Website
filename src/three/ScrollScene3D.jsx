import React, { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import ThreeErrorBoundary from '../components/ThreeErrorBoundary';
import CocktailGlass3D from './models/CocktailGlass3D';
import Bottle3D from './models/Bottle3D';
import IceCubes3D from './models/IceCubes3D';
import AtmosphericParticles from './models/AtmosphericParticles';

function ResponsiveScrollCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const isMobile = size.width < 640;
    const isTablet = size.width >= 640 && size.width < 1024;
    camera.position.set(0, isMobile ? -0.25 : 0.3, isMobile ? 7.6 : isTablet ? 6.6 : 5.8);
    camera.fov = isMobile ? 48 : 44;
    camera.updateProjectionMatrix();
  }, [camera, size.width]);
  return null;
}

function ScrollChoreographedStage({ scrollProgressRef }) {
  const ringsRef = useRef();
  const spotPurpleRef = useRef();
  const spotCyanRef = useRef();

  useFrame(() => {
    const p = scrollProgressRef.current || 0;
    if (ringsRef.current) {
      ringsRef.current.rotation.z = p * Math.PI * 2;
      ringsRef.current.rotation.x = Math.sin(p * Math.PI) * 0.5;
      const sep = 1 + THREE.MathUtils.smoothstep(p, 0.35, 0.9) * 0.55;
      ringsRef.current.scale.setScalar(sep);
    }
    if (spotPurpleRef.current && spotCyanRef.current) {
      spotPurpleRef.current.intensity = 22 + Math.sin(p * Math.PI) * 20;
      spotCyanRef.current.intensity = 18 + p * 26;
    }
  });

  return (
    <group>
      <CocktailGlass3D
        position={[-1.9, -0.95, 0.2]}
        scale={1.08}
        scrollRef={scrollProgressRef}
        interactive={false}
      />

      <Bottle3D position={[1.5, 0.5, -0.35]} scale={0.86} scrollRef={scrollProgressRef} pourStream />

      <IceCubes3D scrollRef={scrollProgressRef} spread={1.1} />

      <group ref={ringsRef} position={[0, 0.1, -0.8]}>
        <mesh>
          <torusGeometry args={[2.1, 0.016, 12, 80]} />
          <meshStandardMaterial color="#c49a63" emissive="#6d4c21" emissiveIntensity={0.45} metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh rotation={[Math.PI / 3, 0.4, 0]}>
          <torusGeometry args={[2.5, 0.012, 12, 80]} />
          <meshStandardMaterial color="#6f8f7d" emissive="#263c32" emissiveIntensity={0.4} />
        </mesh>
      </group>

      <spotLight ref={spotPurpleRef} position={[-3.5, 4.5, 3]} intensity={26} color="#c49a63" angle={0.55} penumbra={0.8} />
      <spotLight ref={spotCyanRef} position={[3.5, 4, 3]} intensity={22} color="#f2ede3" angle={0.55} penumbra={0.8} />
      <pointLight position={[0, -1.2, 2]} intensity={8} color="#4e6d5c" distance={7} />
    </group>
  );
}

export default function ScrollScene3D({ scrollProgressRef }) {
  return (
    <div className="w-full h-full">
      <ThreeErrorBoundary>
        <Canvas
          dpr={[1, 1.65]}
          camera={{ position: [0, 0.3, 5.8], fov: 44 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ResponsiveScrollCamera />
          <ambientLight intensity={0.55} color="#f2ede3" />
          <Suspense fallback={null}>
            <Environment preset="night" />
            <ScrollChoreographedStage scrollProgressRef={scrollProgressRef} />
            <AtmosphericParticles count={95} smokeCount={8} />
            <Sparkles count={30} scale={[8, 5, 4]} size={2} speed={0.4} color="#c49a63" />
          </Suspense>
        </Canvas>
      </ThreeErrorBoundary>
    </div>
  );
}
