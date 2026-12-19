"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "./lib/utils";

const Drawer = DialogPrimitive.Root;
const DrawerTrigger = DialogPrimitive.Trigger;
const DrawerPortal = DialogPrimitive.Portal;
const DrawerClose = DialogPrimitive.Close;
const DrawerTitle = DialogPrimitive.Title;
const DrawerDescription = DialogPrimitive.Description;

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className,
      )}
      {...props}
    />
  );
}

// Start gestures only on the handle. Lists and nested popovers keep native scrolling.
function DrawerHandle() {
  const start = React.useRef<number | null>(null);
  const close = React.useRef<HTMLButtonElement>(null);
  function finish(event: React.PointerEvent<HTMLDivElement>) {
    const panel = event.currentTarget.parentElement;
    if (panel) panel.style.removeProperty("translate");
    if (
      start.current !== null &&
      event.type === "pointerup" &&
      event.clientY - start.current > 72
    )
      close.current?.click();
    start.current = null;
  }
  return (
    <>
      <div
        aria-hidden
        className="flex h-8 shrink-0 touch-none items-center justify-center"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          start.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const panel = event.currentTarget.parentElement;
          if (start.current !== null && panel)
            panel.style.translate =
              "0 " + Math.max(0, event.clientY - start.current) + "px";
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      >
        <span className="bg-muted-foreground/30 rounded-chip h-1.5 w-12" />
      </div>
      <DrawerClose
        ref={close}
        className="bg-background rounded-control pointer-events-none absolute top-1 right-3 z-10 px-2 py-1 text-sm opacity-0 focus-visible:opacity-100"
      >
        Close
      </DrawerClose>
    </>
  );
}

function DrawerContent({
  children,
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DialogPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          "bg-background rounded-t-panel data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-2rem)] min-h-0 flex-col border px-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg outline-none [&:not(:has([data-slot=dialog-body]))]:overflow-y-auto",
          className,
        )}
        {...props}
      >
        <DrawerHandle />
        {children}
      </DialogPrimitive.Content>
    </DrawerPortal>
  );
}
function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex shrink-0 flex-col gap-2 py-3", className)}
      {...props}
    />
  );
}
function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex shrink-0 justify-end gap-2 py-3", className)}
      {...props}
    />
  );
}
export {
  Drawer,
  DrawerTrigger,
  DrawerPortal,
  DrawerClose,
  DrawerTitle,
  DrawerDescription,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerOverlay,
};
