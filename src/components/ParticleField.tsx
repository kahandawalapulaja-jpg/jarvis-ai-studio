import { useEffect, useRef } from "react";

interface ParticleFieldProps {
  intensity?: "subtle" | "gaming";
  reducedMotion?: boolean;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: "cyan" | "blue" | "violet";
  alpha: number;
}

export function ParticleField({
  intensity = "subtle",
  reducedMotion = false,
  className = "",
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced =
      reducedMotion ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduced-motion");

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const isMobile = window.innerWidth < 768;
    const count =
      intensity === "gaming" ? (isMobile ? 22 : 44) : isMobile ? 12 : 24;
    const speedScale = intensity === "gaming" ? 0.36 : 0.16;

    const colors: Record<Particle["hue"], string> = {
      cyan: "56, 189, 248",
      blue: "96, 165, 250",
      violet: "167, 139, 250",
    };
    const hues: Particle["hue"][] = ["cyan", "blue", "violet"];

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * speedScale,
      vy: (Math.random() - 0.5) * speedScale,
      r: intensity === "gaming" ? 1.3 + Math.random() * 1.9 : 1 + Math.random() * 1.4,
      hue: hues[i % hues.length],
      alpha: intensity === "gaming" ? 0.3 + Math.random() * 0.45 : 0.18 + Math.random() * 0.25,
    }));

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
          if (p.y < -8) p.y = height + 8;
          if (p.y > height + 8) p.y = -8;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colors[p.hue]}, ${p.alpha})`;
        ctx.fill();
      }

      if (intensity === "gaming") {
        const linkDist = isMobile ? 86 : 122;
        const linkDistSq = linkDist * linkDist;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const distSq = dx * dx + dy * dy;
            if (distSq < linkDistSq) {
              const a = (1 - Math.sqrt(distSq) / linkDist) * 0.14;
              ctx.beginPath();
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.strokeStyle = `rgba(96, 165, 250, ${a})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
      }
    };

    drawFrame();

    let inView = true;
    let running = false;

    const startLoop = () => {
      if (prefersReduced || running || document.hidden || !inView) return;
      running = true;
      const tick = () => {
        if (document.hidden || !inView) {
          running = false;
          rafId = 0;
          return;
        }
        drawFrame();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        running = false;
      } else {
        startLoop();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((e) => e.isIntersecting);
              if (inView) {
                startLoop();
              } else if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
                running = false;
              }
            },
            { threshold: 0.01 }
          )
        : null;

    observer?.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, [intensity, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
