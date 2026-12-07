"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

const LINKS = [
  { href: "/german", key: "german.nav.home", match: (p: string) => p === "/german" },
  {
    href: "/german/lesson",
    key: "german.nav.lesson",
    match: (p: string) => p.startsWith("/german/lesson"),
  },
  {
    href: "/german/practice",
    key: "german.nav.practice",
    match: (p: string) => p.startsWith("/german/practice"),
  },
  {
    href: "/german/goals",
    key: "german.nav.goals",
    match: (p: string) => p.startsWith("/german/goals"),
  },
] as const;

export function GermanNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  return (
    <nav className="segmented rise planner-nav" aria-label={t("german.title")}>
      {LINKS.map((link) => {
        const active = link.match(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`segmented__item${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {t(link.key)}
          </Link>
        );
      })}
    </nav>
  );
}
