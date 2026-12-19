import posthog from "posthog-js";
import { env } from "@/env";

// Do not create analytics persistence before an explicit choice.
export function enablePostHogCapture(capturePageview: boolean) {
  if (!env.NEXT_PUBLIC_POSTHOG_KEY) return;
  if (!posthog.__loaded) {
    posthog.init(env.NEXT_PUBLIC_POSTHOG_KEY, {
      api_host: "/ingest", // Reverse proxy (better for bypassing ad blockers)
      ui_host: "https://eu.posthog.com", // For session recordings playback
      person_profiles: "identified_only", // Only create profiles for identified users
      defaults: "2025-11-30", // Latest defaults (includes exception autocapture)
      capture_performance: false, // Web Vitals (LCP, FCP, CLS, INP)
      capture_exceptions: false,
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      loaded: (ph) => {
        if (env.NEXT_PUBLIC_VERCEL_ENV !== "production") {
          ph.debug();
        }
      },
    });
  }
  posthog.opt_in_capturing({ captureEventName: false });
  posthog.set_config({
    capture_pageview: "history_change",
    capture_pageleave: true,
    disable_session_recording: false,
    capture_performance: true,
    capture_exceptions: true,
  });
  posthog.startSessionRecording();
  if (capturePageview) posthog.capture("$pageview");
}

export function disablePostHogCapture() {
  if (!posthog.__loaded) return;
  posthog.stopSessionRecording();
  posthog.set_config({
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    capture_performance: false,
    capture_exceptions: false,
  });
  posthog.opt_out_capturing();
}
