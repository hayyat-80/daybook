"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

const LINKS = [
  { href: "/career", key: "career.nav.dashboard", match: (p: string) => p === "/career" },
  {
    href: "/career/jobs",
    key: "career.nav.jobs",
    match: (p: string) => p.startsWith("/career/jobs"),
  },
  {
    href: "/career/schedule",
    key: "career.nav.schedule",
    match: (p: string) => p.startsWith("/career/schedule"),
  },
  {
    href: "/career/notifications",
    key: "career.nav.notifications",
    match: (p: string) => p.startsWith("/career/notifications"),
  },
] as const;

export function CareerNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  return (
    <nav className="segmented rise planner-nav" aria-label={t("career.title")}>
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
