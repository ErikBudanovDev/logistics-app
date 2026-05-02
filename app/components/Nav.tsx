"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/",         label: "Dashboard", icon: "📊" },
  { href: "/scan",     label: "Scan",      icon: "📷" },
  { href: "/products", label: "Products",  icon: "📦" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-navy text-white border-t border-navy2 z-30">
      <div className="max-w-3xl mx-auto grid grid-cols-3">
        {links.map((l) => {
          const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={
                "flex flex-col items-center justify-center py-3 text-xs " +
                (active ? "text-mint" : "text-white/70 hover:text-white")
              }
            >
              <span className="text-xl leading-none">{l.icon}</span>
              <span className="mt-1">{l.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
