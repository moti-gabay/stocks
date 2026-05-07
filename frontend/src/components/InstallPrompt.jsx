import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { onInstallPromptChange, triggerInstall, isStandalone } from "../lib/pwa";

const DISMISS_KEY = "stockwise:install-dismissed";

export default function InstallPrompt() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(
    typeof window !== "undefined"
      ? !!window.localStorage.getItem(DISMISS_KEY)
      : false,
  );

  useEffect(() => {
    if (isStandalone()) return;
    const off = onInstallPromptChange((p) => setAvailable(!!p));
    return off;
  }, []);

  if (!available || dismissed || isStandalone()) return null;

  const onDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };
  const onInstall = async () => {
    await triggerInstall();
  };

  return (
    <div
      data-testid="install-prompt"
      className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md
                 rounded-xl border border-border bg-popover/95 backdrop-blur-md shadow-2xl
                 p-4 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center">
        <Download className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">Install StockWise</div>
        <div className="text-xs text-muted-foreground">
          Add to home screen for a faster, app-like experience
        </div>
      </div>
      <button
        type="button"
        onClick={onInstall}
        data-testid="install-btn"
        className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
      >
        Install
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        data-testid="install-dismiss"
        className="h-7 w-7 rounded-md hover:bg-accent flex items-center justify-center"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
