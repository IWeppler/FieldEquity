"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { subActivaDe, type NavItem } from "./nav-config";
import { cn } from "@/lib/utils";

/**
 * Tabs de sub-área. Scroll horizontal a propósito: acá el scroll lateral es
 * legítimo porque las pestañas se ven cortadas y eso mismo invita a deslizar.
 * En una tabla de números no, porque una cifra fuera de pantalla no avisa.
 */
export function SubNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const activa = subActivaDe(pathname, items);

  return (
    <nav
      aria-label="Secciones"
      className="border-border -mx-4 overflow-x-auto border-b px-4 lg:mx-0 lg:px-0"
    >
      <ul className="flex min-w-max gap-1">
        {items.map((item) => {
          const active = activa === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-body flex h-12 items-center border-b-2 px-4 transition-colors",
                  active
                    ? "border-accent-text text-text-primary font-semibold"
                    : "text-text-secondary hover:text-text-primary border-transparent",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
