"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTrackedRoutes } from "@/hooks/useTrackedRoutes";

const LINKS = [
  { href: "/", label: "Search" },
  { href: "/tracked", label: "Tracked routes" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { routes } = useTrackedRoutes();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span aria-hidden className="text-xl">✈︎</span>
          Flight Price Tracker
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-1 text-sm">
            {LINKS.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-md px-3 py-2 font-medium ${
                      active ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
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
