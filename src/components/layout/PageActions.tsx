import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface SlotContextValue {
  slot: HTMLElement | null;
  setSlot: (element: HTMLElement | null) => void;
}

const SlotContext = createContext<SlotContextValue>({ slot: null, setSlot: () => undefined });

export function PageActionsProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return <SlotContext.Provider value={{ slot, setSlot }}>{children}</SlotContext.Provider>;
}

/** Placeholder inside the header that pages portal their primary action into. */
export function PageActionsSlot({ className }: { className?: string }) {
  const { setSlot } = useContext(SlotContext);
  return <div ref={setSlot} className={className} />;
}

/** Render page-specific header actions (e.g. "+ New plan") into the shared header. */
export function PageActions({ children }: { children: ReactNode }) {
  const { slot } = useContext(SlotContext);
  if (!slot) return null;
  return createPortal(
    <div className="flex items-center gap-2">
      {children}
      <span className="hidden h-7 w-px bg-line sm:block" aria-hidden="true" />
    </div>,
    slot,
  );
}
