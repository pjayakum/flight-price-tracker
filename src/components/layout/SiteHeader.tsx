"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTrackedRoutes } from "@/hooks/useTrackedRoutes";

// shortLabel is shown on small phones so the header stays on one line.
const LINKS = [
  { href: "/", label: "Search", shortLabel: "Search" },
  { href: "/tracked", label: "Tracked routes", shortLabel: "Tracked" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { routes } = useTrackedRoutes();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold whitespace-nowrap text-slate-900">
          <span aria-hidden className="text-xl">✈︎</span>
          Flight Price Tracker
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-1 text-sm">
            {LINKS.map(({ href, label, shortLabel }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-md px-2.5 py-2 font-medium whitespace-nowrap sm:px-3 ${
                      active ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{label}</span>
                    {href === "/tracked" && routes.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-xs text-white">
                        {routes.length}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
