"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

type NavItem = {
  href: string;
  labelKey: string;
  match: (path: string) => boolean;
  mark: "home" | "planner" | "career" | "german" | "salah" | "studies" | "settings";
};

/** Full set for desktop. */
const DESKTOP_ITEMS: NavItem[] = [
  {
    href: "/home",
    labelKey: "nav.home",
    match: (path) => path === "/home",
    mark: "home",
  },
  {
    href: "/planner",
    labelKey: "nav.planner",
    match: (path) => path.startsWith("/planner"),
    mark: "planner",
  },
  {
    href: "/career",
    labelKey: "nav.career",
    match: (path) => path.startsWith("/career"),
    mark: "career",
  },
  {
    href: "/german",
    labelKey: "nav.german",
    match: (path) => path.startsWith("/german"),
    mark: "german",
  },
  {
    href: "/salah",
    labelKey: "nav.salah",
    match: (path) => path.startsWith("/salah"),
    mark: "salah",
  },
  {
    href: "/studies",
    labelKey: "nav.studies",
    match: (path) => path.startsWith("/studies"),
    mark: "studies",
  },
  {
    href: "/settings",
    labelKey: "nav.settings",
    match: (path) => path.startsWith("/settings"),
    mark: "settings",
  },
];

/** Mobile bottom bar stays at 5 so tabs never wrap. Home + Settings live in the top bar. */
const MOBILE_ITEMS: NavItem[] = DESKTOP_ITEMS.filter(
  (item) => item.href !== "/settings" && item.href !== "/home",
);
export function AppNav() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const settingsActive = pathname.startsWith("/settings");

  return (
    <>
      <nav className="app-nav app-nav--desktop" aria-label={t("nav.label")}>
        <Link href="/home" className="app-nav__brand">
          {t("hub.appName")}
        </Link>
        <div className="app-nav__links">
          {DESKTOP_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`app-nav__link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </div>
      </nav>

      <header className="app-nav app-nav--mobile-top">
        <Link href="/home" className="app-nav__brand">
          {t("hub.appName")}
        </Link>
        <Link
          href="/settings"
          className={`app-nav__settings${settingsActive ? " is-active" : ""}`}
          aria-label={t("nav.settings")}
          aria-current={settingsActive ? "page" : undefined}
        >
          <span className="app-nav__mark mark mark--settings" aria-hidden />
        </Link>
      </header>

      <nav className="app-nav app-nav--mobile" aria-label={t("nav.label")}>
        {MOBILE_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`app-nav__tab${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className={`app-nav__mark mark mark--${item.mark}`} aria-hidden />
              <span className="app-nav__tab-label">{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
