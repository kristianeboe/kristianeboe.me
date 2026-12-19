"use client";

import { useId, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SimpleDialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

import { saveCookieChoice, useCookieChoice } from "./cookie-choice";

function CookieOptions({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <ul className="divide-border divide-y text-sm">
      <li className="flex items-start gap-3 pb-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Essential</p>
          <p className="text-muted-foreground mt-1">
            Signing in, keeping your session secure and remembering this choice.
          </p>
        </div>
        <span className="bg-muted text-muted-foreground rounded-chip px-2 py-1 text-xs font-medium">
          Always on
        </span>
      </li>
      <li className="flex items-start gap-3 pt-4">
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="cursor-pointer font-semibold">
            Analytics
          </label>
          <p id={id + "-detail"} className="text-muted-foreground mt-1">
            Helps us understand which pages and features people use. This can
            include session recordings.
          </p>
        </div>
        <Switch
          id={id}
          checked={value}
          onCheckedChange={onChange}
          aria-describedby={id + "-detail"}
        />
      </li>
    </ul>
  );
}

function Actions({
  draft,
  onSave,
}: {
  draft: boolean;
  onSave: (next: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <Button type="button" variant="outline" onClick={() => onSave(false)}>
        Reject all
      </Button>
      <Button type="button" variant="outline" onClick={() => onSave(true)}>
        Accept all
      </Button>
      <Button
        type="button"
        className="col-span-2 sm:col-span-1"
        onClick={() => onSave(draft)}
      >
        Save choices
      </Button>
    </div>
  );
}

export function CookieSettingsDialog({
  returnFocusRef,
  open,
  initial,
  onClose,
}: {
  open: boolean;
  initial: boolean;
  returnFocusRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<boolean>();
  const close = () => {
    setDraft(undefined);
    onClose();
  };
  const value = draft ?? initial;
  return (
    <SimpleDialog
      returnFocusRef={returnFocusRef}
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title="Cookie settings"
      description="Choose what this site may use. You can change your choice at any time."
      footer={
        <Actions
          draft={value}
          onSave={(next) => {
            saveCookieChoice(next);
            close();
          }}
        />
      }
    >
      <CookieOptions value={value} onChange={setDraft} />
    </SimpleDialog>
  );
}

export function CookieSettingsPage() {
  const choice = useCookieChoice();
  const [draft, setDraft] = useState<boolean>();
  const [saved, setSaved] = useState(false);
  const value = draft ?? choice ?? false;
  return (
    <main className="bg-background text-foreground mx-auto flex min-h-dvh max-w-lg flex-col gap-6 px-5 py-16">
      <h1 className="text-2xl font-semibold">Cookie settings</h1>
      <p>
        Choose what this site may use in this browser. You can return here to
        change your choice.
      </p>
      <noscript>
        Enable JavaScript to update settings. Optional analytics stay off
        without JavaScript.
      </noscript>
      {choice !== undefined && window.self !== window.top ? (
        <a
          href="/cookies"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Open settings in a new tab
        </a>
      ) : (
        <>
          <CookieOptions
            value={value}
            onChange={(next) => {
              setDraft(next);
              setSaved(false);
            }}
          />
          <Actions
            draft={value}
            onSave={(next) => {
              saveCookieChoice(next);
              setDraft(undefined);
              setSaved(true);
            }}
          />
          <p role="status" className="text-sm">
            {saved ? "Your cookie choice has been applied." : null}
          </p>
        </>
      )}
      <div className="flex gap-5 text-sm underline">
        <Link href="/">Home</Link>
        <Link href="/privacy">Privacy policy</Link>
      </div>
    </main>
  );
}
