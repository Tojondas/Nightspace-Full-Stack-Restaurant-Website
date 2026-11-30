import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Play, Pause, Sparkles, Film, Box } from 'lucide-react';
import FloatingStickers from '../components/FloatingStickers';
import MusicEqualizer from '../components/MusicEqualizer';

const Fun3DShowcase = lazy(() => import('../three/Fun3DShowcase'));

export default function FunAnimationsSection() {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [stageMode, setStageMode] = useState('video');
  const [partyBoost, setPartyBoost] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [needsSoundTap, setNeedsSoundTap] = useState(false);
  const [inView, setInView] = useState(false);
  const userMutedRef = useRef(false);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      async ([entry]) => {
        const visible = entry.isIntersecting;
        setInView(visible);
        const vid = videoRef.current;
        if (!vid || stageMode !== 'video') return;

        if (visible) {
          try {
            vid.muted = userMutedRef.current;
            await vid.play();
            setIsPlaying(true);
            setIsMuted(vid.muted);
            setNeedsSoundTap(false);
          } catch {
            try {
              vid.muted = true;
              await vid.play();
              setIsPlaying(true);
              setIsMuted(true);
              if (!userMutedRef.current) setNeedsSoundTap(true);
            } catch {
              setIsPlaying(false);
            }
          }
        } else {
          vid.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [stageMode]);

  useEffect(() => {
    if (!needsSoundTap || !inView || stageMode !== 'video') return;
    const unlockAudio = () => {
      const vid = videoRef.current;
      if (vid && !userMutedRef.current) {
        vid.muted = false;
        setIsMuted(false);
        setNeedsSoundTap(false);
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, [needsSoundTap, inView, stageMode]);

  const togglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.muted = userMutedRef.current;
      await vid.play();
      setIsPlaying(true);
      setIsMuted(vid.muted);
      setNeedsSoundTap(false);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    userMutedRef.current = nextMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    setNeedsSoundTap(false);
  };

  return (
    <section
      ref={sectionRef}
      className="relative py-24 sm:py-32 px-4 sm:px-6 overflow-hidden bg-[#060908]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
            Nocturnal Atmosphere &amp; Sound
          </span>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-[#F6F3EB]">
            DANCE WITH THE <span className="text-[#D8AA54]">SPIRITS</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#B8C2BC]">
            Step into the pulse of NIGHTSPACE—watch the bar come alive automatically as you scroll.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStageMode('video')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2 transition-colors ${
                stageMode === 'video'
                  ? 'bg-[#D8AA54] text-[#040605]'
                  : 'bg-[#0D241C] border border-[#F6F3EB]/15 text-[#F6F3EB] hover:border-[#D8AA54]'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Bar Video
            </button>
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.pause();
                setIsPlaying(false);
                setStageMode('3d');
                setPartyBoost((v) => !v);
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2 transition-colors ${
                stageMode === '3d'
                  ? 'bg-[#D8AA54] text-[#040605]'
                  : 'bg-[#0D241C] border border-[#F6F3EB]/15 text-[#F6F3EB] hover:border-[#D8AA54]'
              }`}
            >
              <Box className="w-3.5 h-3.5" /> 3D Dance Stage
            </button>

            <div className="px-4 py-2 rounded-full bg-[#0D241C] border border-[#F6F3EB]/14 inline-flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[#D8AA54]" />
              <MusicEqualizer bars={10} active={stageMode === '3d' || isPlaying} height={22} />
            </div>
          </div>
        </div>

        {stageMode === 'video' ? (
          <div className="relative w-full h-[380px] sm:h-[460px] md:h-[520px] rounded-2xl overflow-hidden border border-[#D8AA54]/30 bg-[#040605]">
            <video
              ref={videoRef}
              src="/videos/bar-video.mp4"
              loop
              playsInline
              preload="auto"
              onClick={togglePlay}
              className="w-full h-full object-cover cursor-pointer"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040605]/75 via-transparent to-[#040605]/25" />

            {needsSoundTap && (
              <button
                type="button"
                onClick={toggleMute}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-6 py-3 rounded-full bg-[#060908]/92 border border-[#D8AA54] text-xs font-bold uppercase tracking-widest text-[#F6F3EB] inline-flex items-center gap-2 hover:bg-[#D8AA54] hover:text-[#040605] transition-colors"
              >
                <Volume2 className="w-4 h-4" />
                Tap to Enable Sound
              </button>
            )}

            <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-4 py-2 rounded-full bg-[#040605]/85 border border-[#F6F3EB]/20 hover:border-[#D8AA54] text-xs font-semibold text-[#F6F3EB] inline-flex items-center gap-2"
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#D8AA54]" /> : <Play className="w-3.5 h-3.5 text-[#D8AA54]" />}
                  {isPlaying ? 'Playing' : 'Paused'}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="px-4 py-2 rounded-full bg-[#040605]/85 border border-[#F6F3EB]/20 hover:border-[#D8AA54] text-xs font-semibold text-[#F6F3EB] inline-flex items-center gap-2"
                  aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-[#B8C2BC]" /> Sound Off
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#D8AA54]" /> Sound On
                    </>
                  )}
                </button>
              </div>

              <span className="px-3.5 py-1.5 rounded-full bg-[#040605]/80 border border-[#F6F3EB]/15 text-[11px] text-[#B8C2BC]">
                Auto-plays on scroll · Auto-pauses when scrolled away
              </span>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="w-full h-[420px] rounded-2xl bg-[#040605] border border-[#F6F3EB]/12 flex items-center justify-center text-sm text-[#B8C2BC]">
                Loading 3D Dance Floor...
              </div>
            }
          >
            <Fun3DShowcase partyBoost={partyBoost} />
          </Suspense>
        )}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-10"
        >
          <FloatingStickers />
        </motion.div>
      </div>
    </section>
  );
}
