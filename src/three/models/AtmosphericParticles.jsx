import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createSoftGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(242, 237, 227, 0.9)');
  grad.addColorStop(0.35, 'rgba(196, 154, 99, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export default function AtmosphericParticles({ count = 140, smokeCount = 12 }) {
  const pointsRef = useRef();
  const smokeRefs = useRef([]);

  const softTex = useMemo(() => createSoftGlowTexture(), []);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#d8aa54'),
      new THREE.Color('#f6f3eb'),
      new THREE.Color('#1f5d48'),
      new THREE.Color('#9c7747'),
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count]);

  const smokeSeeds = useMemo(
    () =>
      Array.from({ length: smokeCount }, (_, i) => ({
        x: (Math.random() - 0.5) * 4.2,
        y: -1.6 + Math.random() * 3.2,
        z: -1.2 + Math.random() * 1.4,
        scale: 1.4 + Math.random() * 1.8,
        speed: 0.14 + Math.random() * 0.18,
        phase: i * 0.7,
        color: i % 2 === 0 ? '#0d241c' : '#d8aa54',
      })),
    [smokeCount]
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.04;
      pointsRef.current.position.y = Math.sin(t * 0.35) * 0.15;
    }

    smokeSeeds.forEach((s, idx) => {
      const sprite = smokeRefs.current[idx];
      if (!sprite) return;
      sprite.position.y += delta * s.speed;
      sprite.position.x = s.x + Math.sin(t * 0.5 + s.phase) * 0.35;
      if (sprite.position.y > 2.4) {
        sprite.position.y = -1.6;
      }
    });
  });

  return (
    <group>
      {/* Floating Neon Sparkles */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          map={softTex}
          vertexColors
          transparent
          opacity={0.82}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Animated Dry-Ice Smoke Wisps */}
      {smokeSeeds.map((s, idx) => (
        <sprite
          key={idx}
          ref={(el) => (smokeRefs.current[idx] = el)}
          position={[s.x, s.y, s.z]}
          scale={[s.scale, s.scale * 0.75, 1]}
        >
          <spriteMaterial
            map={softTex}
            color={s.color}
            transparent
            opacity={0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
