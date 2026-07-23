import Link from "next/link";
import type { ReactNode } from "react";
import { KiaLogo } from "@/components/KiaLogo";

const LINKS = [
  { href: "/", label: "Floor" },
  { href: "/assistant", label: "Coach" },
  { href: "/profiles", label: "Profiles" },
  { href: "/requests", label: "Requests" },
  { href: "/library", label: "Library" },
] as const;

type SiteHeaderProps = {
  active?: "coach" | "library" | "home" | "profiles" | "requests";
  variant?: "light" | "dark";
  trailing?: ReactNode;
};

export function SiteHeader({
  active,
  variant = "light",
  trailing,
}: SiteHeaderProps) {
  const dark = variant === "dark";

  return (
    <header
      className={`border-b ${dark ? "border-white/10 bg-kia-midnight text-kia-polar" : "border-kia-light-gray bg-kia-polar text-kia-midnight"}`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-5 sm:px-6">
        <div className="flex items-center gap-8">
          <KiaLogo variant={dark ? "polar" : "midnight"} withWordmark={false} />
          <nav className="hidden items-center gap-5 text-sm sm:flex">
            {LINKS.map((link) => {
              const isActive =
                (active === "home" && link.href === "/") ||
                (active === "coach" && link.href === "/assistant") ||
                (active === "profiles" && link.href === "/profiles") ||
                (active === "requests" && link.href === "/requests") ||
                (active === "library" && link.href === "/library");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    isActive
                      ? "font-semibold"
                      : dark
                        ? "text-white/55 hover:text-white"
                        : "text-kia-dark-gray hover:text-kia-midnight"
                  }
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
        {trailing}
      </div>
    </header>
  );
}
