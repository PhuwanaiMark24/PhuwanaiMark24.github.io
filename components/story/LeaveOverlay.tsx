"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "@/components/story/gsap-setup";
import { leave, particles } from "@/components/story/motion";
import { makeParticles, particleAlpha, stepParticle } from "@/components/story/particles";
import { markLeft } from "@/components/story/returning";
import { leaveMessage } from "@/content/story";

type LeaveOverlayProps = {
  reducedMotion: boolean;
};

const detailsPath = "/details";

// The way out of the story, to the details page. The shell mounts it once (from
// the "skip the tour" link, or when the Visitor pushes on past the end of scene 6),
// so both ways play the same thing. The screen fades to black, particles burst
// from the middle (a canvas, drawn by requestAnimationFrame, coloured by the
// theme's tokens), and after `leave.totalSeconds` it goes to the details page.
// A press, a click, a tap, Esc or Enter goes at once. With reduced motion there is
// no animation: a black screen and the page change at once.
// Everything it starts (the frame loop, the timers, the listeners, the GSAP
// fade) is stopped by the effect's cleanup.
export default function LeaveOverlay({ reducedMotion }: LeaveOverlayProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const blackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Ref: has the page change been asked for? It is asked for only once, whichever
  // of the end of the animation, the fail-safe, or a skip comes first.
  const wentRef = useRef(false);

  useEffect(() => {
    // Keep the elements, not the refs, before handing anything to GSAP.
    const root = rootRef.current;
    const black = blackRef.current;
    const canvas = canvasRef.current;
    const startedAt = performance.now();

    const go = () => {
      if (wentRef.current) return;
      wentRef.current = true;
      markLeft();
      router.push(detailsPath);
    };

    // The details page is fetched while the animation plays.
    router.prefetch(detailsPath);
    root?.focus({ preventScroll: true });

    if (reducedMotion) {
      go();
      return;
    }

    // The black comes in.
    const ctx = gsap.context(() => {
      gsap.set(black, { autoAlpha: 0 });
      gsap.to(black, { autoAlpha: 1, duration: leave.fadeSeconds, ease: "none" });
    });

    // The particles.
    const drawing = canvas?.getContext("2d") ?? null;
    const colors = particles.colors.map((name) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    );
    let width = window.innerWidth;
    let height = window.innerHeight;
    const size = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      if (!canvas || !drawing) return;
      const ratio = Math.min(window.devicePixelRatio || 1, particles.dprMax);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      drawing.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    size();
    const items = makeParticles(width, height, Math.random);

    let frame = 0;
    let before = performance.now();
    // The animation's own clock: it does not run while the tab is hidden.
    let clock = 0;
    const tick = (now: number) => {
      frame = 0;
      if (document.hidden) return;
      const step = Math.min(Math.max((now - before) / 1000, 0), particles.maxStep);
      before = now;
      clock += step;
      if (drawing) {
        drawing.clearRect(0, 0, width, height);
        for (const item of items) {
          stepParticle(item, step, clock);
          const alpha = particleAlpha(item, clock);
          if (alpha <= 0) continue;
          drawing.globalAlpha = alpha;
          drawing.fillStyle = colors[item.color];
          drawing.beginPath();
          drawing.arc(width / 2 + item.x, height / 2 + item.y, item.size / 2, 0, Math.PI * 2);
          drawing.fill();
        }
      }
      if ((performance.now() - startedAt) / 1000 >= leave.totalSeconds) {
        go();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // A hidden tab draws nothing and costs nothing; it starts again when shown.
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame && !wentRef.current) {
        before = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", size);

    // The fail-safe: go even if the frames never report the end.
    const failSafe = window.setTimeout(go, leave.failSafeSeconds * 1000);

    // Esc and Enter skip the wait (not a key held down, not in the first moment).
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== "Escape" && event.key !== "Enter")) return;
      if (performance.now() - startedAt >= leave.skipGraceMs) go();
    };
    window.addEventListener("keydown", onKey);
    // A press or a tap on the overlay skips it too.
    const onPress = () => {
      if (performance.now() - startedAt >= leave.skipGraceMs) go();
    };
    root?.addEventListener("pointerdown", onPress);
    root?.addEventListener("click", onPress);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(failSafe);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", size);
      window.removeEventListener("keydown", onKey);
      root?.removeEventListener("pointerdown", onPress);
      root?.removeEventListener("click", onPress);
      ctx.revert();
    };
  }, [router, reducedMotion]);

  return (
    <div ref={rootRef} data-leave-overlay tabIndex={-1} className="fixed inset-0 z-50 outline-none">
      {/* What the eyes get: the black and the particles. A screen reader gets
          only the status line below. */}
      <div
        ref={blackRef}
        aria-hidden="true"
        data-leave-black
        className={`absolute inset-0 bg-void ${reducedMotion ? "" : "invisible"}`}
      />
      {!reducedMotion && (
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      )}
      <p role="status" className="sr-only">
        {leaveMessage}
      </p>
    </div>
  );
}
