import { particles } from "@/components/story/motion";

// The maths of the particle burst before the details page. Pure functions (no
// canvas, no clock), so a test can check them. LeaveOverlay draws the result.

export type Particle = {
  // Where it is now (px, from the middle of the screen).
  x: number;
  y: number;
  // Its speed (px per second).
  vx: number;
  vy: number;
  // When it is born, how long it lives (seconds), its size (px) and which colour.
  born: number;
  life: number;
  size: number;
  color: number;
};

// How many particles for a screen: by its area, never more than the ceiling
// (lower on a phone), never less than 1.
export function particleCount(width: number, height: number) {
  const ceiling = width < particles.mobileBelowPx ? particles.mobileMax : particles.desktopMax;
  return Math.max(1, Math.min(ceiling, Math.round((width * height) / particles.areaPerParticle)));
}

// All the particles of one burst. `random` is Math.random (a test passes a fixed
// one). They all start in the middle and fly out in a circle.
export function makeParticles(width: number, height: number, random: () => number): Particle[] {
  const shortSide = Math.min(width, height);
  return Array.from({ length: particleCount(width, height) }, () => {
    const angle = random() * Math.PI * 2;
    const speed = (particles.speed.min + random() * (particles.speed.max - particles.speed.min)) * shortSide;
    return {
      x: 0,
      y: 0,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      born: random() * particles.spawnSpread,
      life: particles.life.min + random() * (particles.life.max - particles.life.min),
      size: particles.size.min + random() * (particles.size.max - particles.size.min),
      color: Math.floor(random() * particles.colors.length),
    };
  });
}

// Moves one particle `step` seconds on (the drag slows it down).
export function stepParticle(particle: Particle, step: number, time: number) {
  if (time < particle.born) return;
  const slow = Math.exp(-particles.drag * step);
  particle.vx *= slow;
  particle.vy *= slow;
  particle.x += particle.vx * step;
  particle.y += particle.vy * step;
}

// How see-through it is at `time` (0 before birth and after death, fading out).
export function particleAlpha(particle: Particle, time: number) {
  const age = (time - particle.born) / particle.life;
  if (age < 0 || age >= 1) return 0;
  return (1 - age) * (1 - age);
}
