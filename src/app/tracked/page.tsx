import type { Metadata } from "next";
import { TrackedRoutes } from "@/components/tracked/TrackedRoutes";

export const metadata: Metadata = { title: "Tracked routes · Flight Price Tracker" };

export default function TrackedPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Tracked routes</h1>
        <p className="mt-1 text-slate-600">The current lowest fare for each route you&apos;re watching.</p>
      </div>
      <TrackedRoutes />
    </div>
  );
}
