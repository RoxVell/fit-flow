import { OfflineBanner } from "@/components/shared/offline-banner";
import { InstallPrompt } from "@/components/shared/install-prompt";
import { UpdateToast } from "@/components/shared/update-toast";

// The first applicable notice wins. Keep the others mounted to retain browser events.
export function PwaNotices() {
  return (
    <div className="pwa-notices">
      <OfflineBanner />
      <UpdateToast />
      <InstallPrompt />
    </div>
  );
}
