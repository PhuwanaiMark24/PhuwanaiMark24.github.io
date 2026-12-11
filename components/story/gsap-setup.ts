import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

// Registers the ScrollTrigger plugin once. Call it from inside a useEffect
// (browser only), never while rendering on the server.
export function setupGsap() {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger);
  registered = true;
}

export { gsap, ScrollTrigger };
