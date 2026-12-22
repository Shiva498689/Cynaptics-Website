"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/site";
import { Logo } from "./brain-mark";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isCurrent = (href: string) => (href === "/#home" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const items = NAV.filter((item) => item.href !== "/induction");
  return (
    <header className="site-header sticky top-0 z-50">
      <div className="shell flex h-18 items-center justify-between gap-6">
        <Link href="/#home" aria-label="Cynaptics Club, IIT Indore, home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-6 min-[96rem]:gap-7">
            {items.map((item, i) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isCurrent(item.href) ? "page" : undefined} className="nav-link">
                  <span className="hidden min-[104rem]:inline" aria-hidden="true">[{String(i + 1).padStart(2, "0")}] </span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/induction" aria-current={isCurrent("/induction") ? "page" : undefined} className="button label max-xl:hidden min-h-10! px-5!">
          Inductions
        </Link>

        <button type="button" className="label -mr-3 min-h-11 px-3 xl:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Main" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-paper xl:hidden">
          <ul className="shell py-4">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} aria-current={isCurrent(item.href) ? "page" : undefined} className="block py-3 text-xl aria-[current=page]:font-semibold">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
