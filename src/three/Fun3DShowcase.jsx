import React, { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, Sparkles } from '@react-three/drei';
import ThreeErrorBoundary from '../components/ThreeErrorBoundary';
import {
  DancingBottleCharacter,
  DancingGlassCharacter,
  EqualizerPillars3D,
} from './models/DancingCharacters3D';
import IceCubes3D from './models/IceCubes3D';

function ResponsiveFunCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const isMobile = size.width < 640;
    camera.position.set(0, 0.65, isMobile ? 6.8 : 5.2);
    camera.fov = isMobile ? 46 : 42;
    camera.updateProjectionMatrix();
  }, [camera, size.width]);
  return null;
}

export default function Fun3DShowcase({ partyBoost = false }) {
  return (
    <div className="w-full h-[380px] sm:h-[440px] md:h-[500px] rounded-2xl overflow-hidden border border-[#F6F3EB]/14 bg-[#040605] relative">
      <ThreeErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.65, 5.2], fov: 42 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ResponsiveFunCamera />
          <color attach="background" args={['#040605']} />
          <ambientLight intensity={0.6} color="#f6f3eb" />
          <spotLight position={[3, 5, 4]} intensity={28} color="#d8aa54" angle={0.5} penumbra={0.8} castShadow />
          <spotLight position={[-3, 5, 4]} intensity={24} color="#f6f3eb" angle={0.5} penumbra={0.8} />
          <pointLight position={[0, -0.5, 2.5]} intensity={8} color="#0d241c" />

          <Suspense fallback={null}>
            <Environment preset="night" />
            <DancingGlassCharacter position={[-1.45, -0.35, 0.2]} partyBoost={partyBoost} />
            <DancingBottleCharacter position={[1.45, -0.45, 0.2]} partyBoost={partyBoost} />
            <EqualizerPillars3D partyBoost={partyBoost} />
            <IceCubes3D spread={1.25} />
            <Sparkles count={40} scale={[6, 4, 4]} size={2} speed={partyBoost ? 1.2 : 0.45} color="#d8aa54" />
            <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 1.8} minPolarAngle={Math.PI / 3} />
          </Suspense>
        </Canvas>
      </ThreeErrorBoundary>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#B8C2BC] px-2">
        <span>Drag to orbit · Hover characters to boost tempo</span>
        <span className="px-2.5 py-1 rounded-full bg-[#0D241C]/90 border border-[#F6F3EB]/15 text-[#D8AA54]">
          {partyBoost ? 'Tempo Boost Active' : 'Interactive 3D Stage'}
        </span>
      </div>
    </div>
  );
}
