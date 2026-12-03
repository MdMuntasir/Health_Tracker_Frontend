import { Toaster } from "sonner";

/** App-wide toast host. Import `toast` from "sonner" to fire messages. */
export function AppToaster() {
  return (
    <Toaster
      position="bottom-right"
      theme="light"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast: "rounded-xl border border-line shadow-lift",
          title: "text-sm font-semibold text-ink",
          description: "text-xs text-body",
        },
      }}
    />
  );
}

export { toast } from "sonner";
