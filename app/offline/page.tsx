import { AlertTriangle } from "@/components/icons";
import OfflineRetry from "@/components/OfflineRetry";

export const metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <AlertTriangle size={26} />
      </span>
      <h1 className="type-display-md">You are offline</h1>
      <p className="max-w-md type-body text-muted">
        Kinetic Trace could not reach the network. Previously visited pages stay
        available; submit your report once the connection returns.
      </p>
      <p className="max-w-md type-caption text-muted">
        Still stuck after retrying? Switch networks — Wi-Fi and mobile data do
        not always reach the same hosting domain.
      </p>
      <OfflineRetry />
    </main>
  );
}
