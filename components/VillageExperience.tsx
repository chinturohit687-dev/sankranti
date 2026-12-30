"use client";

import { useEffect, useRef } from "react";
import BOOTSTRAP_JS from "@/lib/bootstrap";

declare global {
  interface Window {
    __open?: (now?: number) => void;
    __fail?: () => void;
    __sankrantiBooted?: boolean;
  }
}

/** Load a classic script once and resolve when it has executed. */
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-village-src="${src}"]`,
    );
    if (existing) {
      if (existing.dataset.loaded === "true") resolve();
      else {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => reject(new Error(src)), {
          once: true,
        });
      }
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.dataset.villageSrc = src;
    script.addEventListener("load", () => {
      script.dataset.loaded = "true";
      resolve();
    });
    script.addEventListener("error", () => reject(new Error(src)), {
      once: true,
    });
    document.body.appendChild(script);
  });
}

/**
 * Mounts the "Sankranti on the Godavari" 3D experience.
 *
 * The scene is the reference village engine — a fully procedural Three.js
 * world (1 km road, six festival locations, 11 camera modes, procedural
 * WebAudio soundscape) — loaded after the document shell is in place, exactly
 * as it runs on the reference site, but hosted inside this Next.js app.
 */
export default function VillageExperience() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    // The engine owns the canvas, its animation loop and global listeners, so
    // it must only ever boot once (including under React StrictMode).
    if (!host || window.__sankrantiBooted) return;
    window.__sankrantiBooted = true;

    (async () => {
      try {
        const res = await fetch("/village-markup.html");
        if (!res.ok) throw new Error(`markup ${res.status}`);
        const markup = await res.text();

        host.innerHTML = markup;

        // Defines window.__open / window.__fail used by the engine, and the
        // global error hook that shows the "Try again" state.
        new Function(BOOTSTRAP_JS)();

        await loadScript("/three.min.js");

        try {
          // ?v= is a cache-buster so returning visitors pick up the updated
          // engine (temple/audio hooks used by the mantra layer).
          await loadScript("/village-engine.js?v=2");
        } catch (err) {
          console.error("Village engine failed to load", err);
          window.__fail?.();
        }

        // Temple mantra layer: loops 0:00-0:25 of the chant on top of the
        // village ambience while walking through the temple.
        try {
          await loadScript("/temple-mantra.js?v=2");
        } catch (err) {
          console.warn("Temple mantra layer failed to load", err);
        }
      } catch (err) {
        console.error("Sankranti experience failed to start", err);
        host.innerHTML =
          '<div style="position:fixed;inset:0;display:grid;place-items:center;background:#060304;color:#d9b79a;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px">The village could not load. Please refresh the page.</div>';
      }
    })();
  }, []);

  return <div ref={hostRef} id="sankranti-experience" />;
}
