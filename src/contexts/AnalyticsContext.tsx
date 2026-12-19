"use client";

import { Analytics } from "@vercel/analytics/next";
import { readCookieChoice } from "@/components/analytics/cookie-choice";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { track as vercelTrack } from "@vercel/analytics/react";
import posthog from "posthog-js";

import type {
  AnalyticsMetadata,
  ClientAnalyticsEventName,
  ClientEventPropertiesDefinition,
} from "@/lib/types/analytics.types";
import { sanitizeForVercel } from "@/lib/utils/analytics.utils";
import { env } from "@/env";
import { authClient } from "@/server/better-auth/client";
import {
  CookieBanner,
  OpenCookieSettingsContext,
} from "@/components/analytics/CookieBanner";
import { CookieSettingsDialog } from "@/components/analytics/CookieSettingsDialog";
import {
  useCookieChoice,
  saveCookieChoice,
} from "@/components/analytics/cookie-choice";
import { enablePostHogCapture, disablePostHogCapture } from "./posthog-capture";

// =====================================================
// TYPES
// =====================================================

interface AnalyticsContextType {
  hasConsent: boolean;
  trackEvent: <T extends ClientAnalyticsEventName>(
    eventName: T,
    properties?: ClientEventPropertiesDefinition[T],
    meta?: AnalyticsMetadata,
  ) => void;
  identifyUser: () => void;
  reset: () => void;
  reShowConsentBanner: () => void;
}

interface ClientAnalyticsProvider {
  name: string;
  trackEvent: <T extends ClientAnalyticsEventName>(
    eventName: T,
    properties?: ClientEventPropertiesDefinition[T],
    meta?: AnalyticsMetadata,
  ) => void;
  identify?: (userId: string, traits: Record<string, unknown>) => void;
  reset?: () => void;
}

// =====================================================
// CONTEXT CREATION
// =====================================================

const AnalyticsContext = createContext<AnalyticsContextType | undefined>(
  undefined,
);

// Personal site: keep consent handling available, but suppress the banner.
const COOKIE_BANNER_ENABLED = false;

export const useAnalytics = () => {
  const context = useContext(AnalyticsContext);
  if (context === undefined) {
    throw new Error("useAnalytics must be used within an AnalyticsProvider");
  }
  return context;
};

// =====================================================
// PROVIDER COMPONENT
// =====================================================

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const session = authClient.useSession();
  const lastIdentifiedUserId = useRef<string | null>(null);

  const choice = useCookieChoice();
  const hasConsent = choice === true;
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const reShowConsentBanner = useCallback(() => {
    const active = document.activeElement;
    opener.current = active instanceof HTMLElement ? active : null;
    setSettingsOpen(true);
  }, []);
  const showBanner =
    choice === null && pathname !== "/cookies" && !session.isPending;

  useEffect(() => {
    window.addEventListener("reShowConsentBanner", reShowConsentBanner);
    return () =>
      window.removeEventListener("reShowConsentBanner", reShowConsentBanner);
  }, [reShowConsentBanner]);

  // Signing in must never override a saved refusal. Do not replay events
  // collected before the visitor decided or while analytics was disabled.
  useEffect(() => {
    if (hasConsent) {
      enablePostHogCapture(true);
    } else {
      disablePostHogCapture();
      lastIdentifiedUserId.current = null;
    }
  }, [hasConsent]);

  // Analytics providers array
  const providers: ClientAnalyticsProvider[] = useMemo(
    () => [
      // PostHog
      {
        name: "PostHog",
        trackEvent: <T extends ClientAnalyticsEventName>(
          eventName: T,
          properties?: ClientEventPropertiesDefinition[T],
        ) => {
          if (!env.NEXT_PUBLIC_POSTHOG_KEY) return;
          try {
            posthog.capture(eventName, properties as Record<string, unknown>);
          } catch (error) {
            console.error("❌ [Analytics] PostHog track failed:", error);
          }
        },
        identify: (userId, traits) => {
          if (!env.NEXT_PUBLIC_POSTHOG_KEY) return;
          try {
            posthog.identify(userId, traits);
          } catch (error) {
            console.error("❌ [Analytics] PostHog identify failed:", error);
          }
        },
        reset: () => {
          if (!env.NEXT_PUBLIC_POSTHOG_KEY) return;
          try {
            posthog.reset();
          } catch (error) {
            console.error("❌ [Analytics] PostHog reset failed:", error);
          }
        },
      },
      // Vercel Analytics
      {
        name: "Vercel",
        trackEvent: <T extends ClientAnalyticsEventName>(
          eventName: T,
          properties?: ClientEventPropertiesDefinition[T],
        ) => {
          try {
            vercelTrack(eventName, sanitizeForVercel(properties));
          } catch (error) {
            console.error("❌ [Analytics] Vercel track failed:", error);
          }
        },
      },
    ],
    [],
  );

  // Track event function
  const trackEvent = useCallback(
    <T extends ClientAnalyticsEventName>(
      eventName: T,
      properties?: ClientEventPropertiesDefinition[T],
      meta?: AnalyticsMetadata,
    ): void => {
      if (!hasConsent) return;

      console.log("🔵 [Analytics] Client event:", { eventName, properties });
      providers.forEach((provider) =>
        provider.trackEvent(eventName, properties, meta),
      );
    },
    [hasConsent, providers],
  );

  // Identify user function
  const identifyUser = useCallback(() => {
    if (!hasConsent || !session.data?.user) return;

    const userId = session.data.user.id;

    // Skip if already identified
    if (lastIdentifiedUserId.current === userId) return;

    const user = session.data.user;

    // Jetpack user traits (adapted from swipestats)
    const traits = {
      email: user.email,
      name: user.name,
      username: user.username,
      isAnonymous: user.isAnonymous,
    };

    console.log("🔵 [Analytics] Identifying user:", userId);

    // Identify user in PostHog
    providers.forEach((provider) => {
      if (provider.identify) {
        provider.identify(userId, traits);
      }
    });

    // Track organization context if available
    if (
      env.NEXT_PUBLIC_POSTHOG_KEY &&
      session.data.session?.activeOrganizationId
    ) {
      const orgId = session.data.session.activeOrganizationId;
      posthog.group("organization", orgId);
      console.log("🔵 [Analytics] Organization context set:", orgId);
    }

    lastIdentifiedUserId.current = userId;
  }, [hasConsent, session.data, providers]);

  // Reset analytics
  const reset = useCallback(() => {
    console.log("🔵 [Analytics] Resetting all providers");
    providers.forEach((provider) => {
      if (provider.reset) {
        provider.reset();
      }
    });
    lastIdentifiedUserId.current = null;
  }, [providers]);

  // Initialize analytics system when consent is given
  useEffect(() => {
    if (hasConsent) {
      console.info("🚀 [Analytics] Analytics system initialized with consent");

      // Identify user if logged in
      if (session.data?.user) {
        identifyUser();
      }
    }
  }, [hasConsent, session.data, identifyUser]);

  return (
    <AnalyticsContext.Provider
      value={{
        hasConsent,
        trackEvent,
        identifyUser,
        reset,
        reShowConsentBanner,
      }}
    >
      {hasConsent && (
        <Analytics
          beforeSend={(event) => (readCookieChoice() === true ? event : null)}
        />
      )}
      <OpenCookieSettingsContext.Provider value={reShowConsentBanner}>
        {children}
        <CookieBanner
          isOpen={COOKIE_BANNER_ENABLED && showBanner}
          onAccept={() => saveCookieChoice(true)}
          onDecline={() => saveCookieChoice(false)}
        />
      </OpenCookieSettingsContext.Provider>
      <CookieSettingsDialog
        key={String(choice)}
        open={settingsOpen}
        initial={hasConsent}
        returnFocusRef={opener}
        onClose={() => setSettingsOpen(false)}
      />
    </AnalyticsContext.Provider>
  );
}
