import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import type { UiLang } from "../types.ts";

interface OfflineIndicatorProps {
  uiLang: UiLang;
}

export function OfflineIndicator({ uiLang }: OfflineIndicatorProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-600/95 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {uiLang === "si"
          ? "අන්තර්ජාල සබඳතාවය නැත — Offline mode (Saved chats ලබාගත හැක)"
          : "You're offline — saved chats remain available."}
      </span>
    </div>
  );
}
