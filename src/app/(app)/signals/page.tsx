import { SubscriptionPanel } from "@/components/SubscriptionPanel";
import { SignalFeed } from "@/components/SignalFeed";

export default function SignalsPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Signals</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Subscribe to DexScreener signals. The monitor polls every few seconds and pushes matches into the live feed.
        </p>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SubscriptionPanel />
        <SignalFeed />
      </div>
    </div>
  );
}
