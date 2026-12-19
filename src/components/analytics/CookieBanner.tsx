"use client";

import Link from "next/link";
import { createContext, useContext } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/lib/utils";

export const OpenCookieSettingsContext = createContext<(() => void) | null>(
  null,
);

const linkClass =
  "text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors";

export function CookieBanner({
  isOpen,
  onAccept,
  onDecline,
  description,
  learnMoreHref,
  className,
}: {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
  description?: string;
  learnMoreHref?: string;
  className?: string;
}) {
  if (!isOpen || typeof window === "undefined" || window.self !== window.top)
    return null;
  return (
    <section
      aria-label="Cookie choices"
      className={cn(
        "bg-card text-foreground rounded-panel motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-y-auto border p-4 shadow-lg sm:right-auto sm:bottom-4 sm:left-4 sm:w-90",
        className,
      )}
    >
      <p className="text-sm text-pretty">
        {description ??
          "Can we use optional cookies to learn how people use this site?"}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={onDecline}>
          Reject all
        </Button>
        <Button type="button" variant="outline" onClick={onAccept}>
          Accept all
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] leading-[18px]">
        <CookiePreferencesLink className={linkClass} />
        <Link href={learnMoreHref ?? "/privacy"} className={linkClass}>
          Privacy policy
        </Link>
      </div>
    </section>
  );
}

export function CookiePreferencesLink({
  children = "Cookie settings",
  className = linkClass,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const openSettings = useContext(OpenCookieSettingsContext);
  return (
    <Link
      href="/cookies"
      className={className}
      aria-haspopup={openSettings ? "dialog" : undefined}
      onClick={(event) => {
        if (
          !openSettings ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        openSettings();
      }}
    >
      {children}
    </Link>
  );
}
