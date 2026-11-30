import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function registerImageReveals(container) {
  if (!container) return () => {};
  const ctx = gsap.context(() => {
    gsap.utils.toArray('.gsap-reveal-img').forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(10% 0% 10% 0%)', scale: 1.07, opacity: 0.25 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          opacity: 1,
          duration: 1.0,
          ease: 'power3.out',
          clearProps: 'clipPath,transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none none',
            once: true,
          },
        }
      );
    });

    gsap.utils.toArray('.gsap-parallax-card').forEach((el, i) => {
      gsap.to(el, {
        y: i % 2 === 0 ? -24 : 20,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.8,
        },
      });
    });

    gsap.utils.toArray('main section:not(#home)').forEach((sec) => {
      gsap.fromTo(
        sec,
        { opacity: 0.88 },
        {
          opacity: 1,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sec,
            start: 'top 82%',
            once: true,
          },
        }
      );
    });
  }, container);

  return () => ctx.revert();
}

export { gsap, ScrollTrigger };
