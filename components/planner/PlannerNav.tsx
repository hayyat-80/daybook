"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

const LINKS = [
  {
    href: "/planner",
    key: "planner.nav.dashboard",
    match: (path: string) => path === "/planner",
  },
  {
    href: "/planner/day",
    key: "planner.nav.myDay",
    match: (path: string) => path.startsWith("/planner/day"),
  },
  {
    href: "/planner/calendar",
    key: "planner.nav.calendar",
    match: (path: string) => path.startsWith("/planner/calendar"),
  },
  {
    href: "/planner/tasks",
    key: "planner.nav.tasks",
    match: (path: string) => path.startsWith("/planner/tasks"),
  },
  {
    href: "/planner/inbox",
    key: "planner.nav.inbox",
    match: (path: string) => path.startsWith("/planner/inbox"),
  },
  {
    href: "/planner/review",
    key: "planner.nav.review",
    match: (path: string) => path.startsWith("/planner/review"),
  },
] as const;

export function PlannerNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <nav className="segmented rise planner-nav" aria-label={t("planner.title")}>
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
