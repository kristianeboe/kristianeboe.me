import { useSyncExternalStore } from "react";

const CHOICE = "cookieConsent";
const UPDATED = "cookieConsentTimestamp";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const CHANGE = "cookieChoiceChanged";
let temporaryChoice: boolean | undefined;

// Keep the existing storage keys and the one-week reminder after a refusal.
// An account session or an embedded document never grants permission.
export function readCookieChoice(): boolean | null {
  if (typeof window === "undefined" || window.self !== window.top) return null;
  if (temporaryChoice !== undefined) return temporaryChoice;
  try {
    const saved = window.localStorage.getItem(CHOICE);
    if (saved === "true") return true;
    const age = Date.now() - Number(window.localStorage.getItem(UPDATED));
    if (saved === "false" && age >= 0 && age <= WEEK) return false;
  } catch {
    // Private browsing may deny access even to the localStorage getter.
  }
  return null;
}

export function saveCookieChoice(allowed: boolean) {
  if (window.self !== window.top) return;
  try {
    window.localStorage.setItem(CHOICE, String(allowed));
    window.localStorage.setItem(UPDATED, String(Date.now()));
    temporaryChoice = undefined;
  } catch {
    // A blocked write must not prevent withdrawal during this visit.
    temporaryChoice = allowed;
  }
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(refresh: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === CHOICE || event.key === UPDATED || event.key === null) {
      temporaryChoice = undefined;
      refresh();
    }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE, refresh);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE, refresh);
  };
}

export function useCookieChoice() {
  return useSyncExternalStore(subscribe, readCookieChoice, () => undefined);
}
