import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

const SHARD_EVENT = 'expensesplitter:particle-shard';

/**
 * Trigger a geometric particle shard burst at screen coordinates (x, y).
 */
export function emitShardBurst(x, y, options = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(SHARD_EVENT, {
      detail: {
        x,
        y,
        count: options.count ?? 16,
        colors: options.colors ?? null,
      },
    })
  );
}

/**
 * Interactive high-DPI canvas layer:
 * - Ambient floating micro-particles (when showAmbient is true) with cursor repulsion & constellation links
 * - Interactive polygonal particle sharding bursts triggered by clicks and custom status events
 *
 * calm (landing page only): bursts are fewer, slower, smaller and more
 * transparent, tap rings are smaller and fade slower, and the touch drag
 * trail is off — the page stays quiet. Dashboards and modals keep the
 * full effect.
 */
export default function ParticleCanvas({ showAmbient = false, calm = false }) {
  const canvasRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined' || shouldReduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const getThemePalette = () => {
      const isDark = document.documentElement.classList.contains('dark');
      return isDark
        ? ['#20d6a8', '#38bdf8', '#a78bfa', '#34d399', '#fbbf24']
        : ['#08b98d', '#0284c7', '#7c3aed', '#059669', '#d97706'];
    };

    const pointer = { x: -9999, y: -9999, active: false };

    // Ambient drifting nodes (for hero/landing & auth screens)
    const ambientCount = showAmbient ? (width < 640 ? 22 : 44) : 0;
    const ambientParticles = Array.from({ length: ambientCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      baseVx: (Math.random() - 0.5) * 0.35,
      baseVy: (Math.random() - 0.5) * 0.35,
      r: 1.4 + Math.random() * 2.1,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    // Active click / interaction shard particles & expanding tap rings
    const shards = [];
    const ripples = [];
    let lastTouchTrailAt = 0;

    const spawnRipple = (x, y, color = null) => {
      const palette = getThemePalette();
      ripples.push({
        x,
        y,
        r: 4,
        maxR: calm ? 32 : 46,
        life: 1,
        color: color || palette[0],
      });
    };

    const spawnShards = (x, y, count = 16, customColors = null) => {
      const palette = customColors || getThemePalette();
      const maxShards = 220;
      if (shards.length > maxShards) {
        shards.splice(0, shards.length - maxShards);
      }

      // Calm mode: half as many shards, slower, smaller, longer-lived.
      const shardCount = calm ? Math.max(1, Math.round(count * 0.5)) : count;

      for (let i = 0; i < shardCount; i++) {
        const angle = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.45;
        const speed = calm ? 1.4 + Math.random() * 2.6 : 2.2 + Math.random() * 5.2;
        const size = calm ? 2 + Math.random() * 3.5 : 3 + Math.random() * 5.5;
        const shapeType = i % 3; // 0: triangle shard, 1: diamond shard, 2: spark dot

        shards.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          life: 1,
          decay: calm ? 0.012 + Math.random() * 0.012 : 0.02 + Math.random() * 0.022,
          color: palette[Math.floor(Math.random() * palette.length)],
          shapeType,
          calm,
        });
      }
    };

    const handlePointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      // Mobile / touch drag particle trail — off in calm mode.
      if (e.pointerType === 'touch' && !calm) {
        const now = performance.now();
        if (now - lastTouchTrailAt > 28) {
          lastTouchTrailAt = now;
          spawnShards(e.clientX, e.clientY, 3);
        }
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handlePointerDown = (e) => {
      const target = e.target;
      const isInteractive =
        target &&
        typeof target.closest === 'function' &&
        Boolean(target.closest('button, a, [role="button"], [role="tab"], input, select'));

      // Buttons that fire their own explicit burst on click (modal saves,
      // simulator actions) opt out of the generic pointer burst, so a
      // successful save produces exactly one burst instead of two.
      const skipShards =
        target &&
        typeof target.closest === 'function' &&
        Boolean(target.closest('[data-no-pointer-burst]'));

      if (!skipShards) {
        spawnShards(e.clientX, e.clientY, isInteractive ? 18 : 10);
      }
      spawnRipple(e.clientX, e.clientY);

      // Push ambient particles outward on click shockwave
      for (const p of ambientParticles) {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 170) {
          const force = ((170 - dist) / 170) * (calm ? 3 : 5.5);
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }
    };

    const handleCustomShard = (e) => {
      const { x, y, count, colors } = e.detail || {};
      if (typeof x === 'number' && typeof y === 'number') {
        spawnShards(x, y, count, colors);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener(SHARD_EVENT, handleCustomShard);

    const render = () => {
      if (document.hidden) {
        animationFrameId = window.requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains('dark');
      const primaryRgb = isDark ? '32, 214, 168' : '8, 185, 141';

      // 1. Update & draw ambient nodes + cursor interaction
      if (ambientParticles.length > 0) {
        for (let i = 0; i < ambientParticles.length; i++) {
          const p = ambientParticles[i];

          // Cursor magnetic repulsion
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < 130) {
              const force = ((130 - dist) / 130) * 0.42;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          // Smooth velocity damping back toward base drift
          p.vx += (p.baseVx - p.vx) * 0.04;
          p.vy += (p.baseVy - p.vy) * 0.04;

          p.x += p.vx;
          p.y += p.vy;

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${primaryRgb}, ${p.alpha})`;
          ctx.fill();

          // Constellation line to cursor
          if (pointer.active) {
            const dxC = p.x - pointer.x;
            const dyC = p.y - pointer.y;
            const distC = Math.hypot(dxC, dyC);
            if (distC < 150) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.strokeStyle = `rgba(${primaryRgb}, ${(1 - distC / 150) * 0.32})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          // Constellation lines between nearby particles
          for (let j = i + 1; j < ambientParticles.length; j++) {
            const p2 = ambientParticles[j];
            const distP = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (distP < 110) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `rgba(${primaryRgb}, ${(1 - distP / 110) * 0.14})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
      }

      // 2. Update & draw expanding tap/click rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.14;
        rp.life -= calm ? 0.03 : 0.045;
        if (rp.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life * (calm ? 0.28 : 0.45));
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Update & draw geometric particle shards
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.09; // subtle gravity
        s.vx *= 0.965;
        s.vy *= 0.965;
        s.rotation += s.vRot;
        s.life -= s.decay;

        if (s.life <= 0) {
          shards.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life * (s.calm ? 0.55 : 1));
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.fillStyle = s.color;

        const r = s.size * (0.4 + s.life * 0.6);
        if (s.shapeType === 0) {
          // Triangular crystal shard
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.85, r * 0.75);
          ctx.lineTo(-r * 0.7, r * 0.55);
          ctx.closePath();
          ctx.fill();
        } else if (s.shapeType === 1) {
          // Diamond shard
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.65, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          // Glowing micro spark
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener(SHARD_EVENT, handleCustomShard);
    };
  }, [showAmbient, shouldReduceMotion, calm]);

  if (shouldReduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55]"
    />
  );
}
