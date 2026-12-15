"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "lenis/react";
import { useEffect } from "react";

let registered = false;

function ensureGsapPlugins() {
  if (registered || typeof window === "undefined") {
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  registered = true;
}

/**
 * Keep ScrollTrigger in sync with Lenis smooth scroll.
 */
export function useLenisScrollTrigger(enabled: boolean) {
  const lenis = useLenis();

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    ensureGsapPlugins();

    if (!lenis) {
      ScrollTrigger.refresh();
      return;
    }

    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value) {
        if (arguments.length) {
          lenis.scrollTo(value as number, { immediate: true });
        }
        return lenis.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
    });

    const onScroll = () => {
      ScrollTrigger.update();
    };

    lenis.on("scroll", onScroll);
    ScrollTrigger.defaults({ scroller: document.documentElement });
    ScrollTrigger.refresh();

    return () => {
      lenis.off("scroll", onScroll);
    };
  }, [enabled, lenis]);
}

export { ensureGsapPlugins, gsap, ScrollTrigger };
