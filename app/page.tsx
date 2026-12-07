"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";

import { DayOrbitLazy } from "@/components/landing/DayOrbitLazy";
import { APP_MODULES } from "@/modules/registry";
import { useAuthStore } from "@/stores/authStore";

const STEPS = ["capture", "plan", "track"] as const;

export default function LandingPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const signedIn = Boolean(user);

  const primaryHref = signedIn ? "/home" : "/register";
  const primaryLabel = signedIn ? t("landing.nav.openApp") : t("landing.hero.primary");

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link href="/" className="landing-nav__brand">
          {t("hub.appName")}
        </Link>
        <nav className="landing-nav__links" aria-label={t("landing.navLabel")}>
          <a href="#features">{t("landing.nav.features")}</a>
          <a href="#how">{t("landing.nav.how")}</a>
          <a href="#why">{t("landing.nav.why")}</a>
        </nav>
        <div className="landing-nav__actions" aria-busy={!authHydrated}>
          {!authHydrated ? (
            <span className="landing-nav__cta-slot" aria-hidden />
          ) : signedIn ? (
            <Link href="/home" className="ui-btn ui-btn--primary landing-nav__cta">
              {t("landing.nav.openApp")}
            </Link>
          ) : (
            <>
              <Link href="/login" className="landing-link">
                {t("landing.nav.signIn")}
              </Link>
              <Link href="/register" className="ui-btn ui-btn--primary landing-nav__cta">
                {t("landing.nav.getStarted")}
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero__visual" aria-hidden>
            <DayOrbitLazy />
          </div>
          <div className="landing-hero__content">
            <p className="landing-kicker">{t("hub.appName")}</p>
            <h1 className="landing-hero__title">{t("landing.hero.title")}</h1>
            <p className="landing-hero__lead">{t("landing.hero.lead")}</p>
            <div className="landing-hero__actions" aria-busy={!authHydrated}>
              {authHydrated ? (
                <>
                  <Link href={primaryHref} className="ui-btn ui-btn--primary">
                    {primaryLabel}
                  </Link>
                  {!signedIn ? (
                    <Link href="/login" className="ui-btn ui-btn--ghost">
                      {t("landing.hero.secondary")}
                    </Link>
                  ) : null}
                </>
              ) : (
                <span className="landing-hero__cta-slot" aria-hidden />
              )}
            </div>
          </div>
        </section>

        <section className="landing-section" id="overview">
          <div className="landing-section__inner">
            <h2 className="landing-section__title">{t("landing.overview.title")}</h2>
            <p className="landing-section__text">{t("landing.overview.body")}</p>
          </div>
        </section>

        <section className="landing-section landing-section--features" id="features">
          <div className="landing-section__inner">
            <h2 className="landing-section__title">{t("landing.features.title")}</h2>
            <p className="landing-section__text">{t("landing.features.lead")}</p>
            <ul className="landing-features">
              {APP_MODULES.filter((mod) => mod.enabled).map((mod) => (
                <li key={mod.id} className="landing-feature" style={{ ["--feature-accent" as string]: mod.accent }}>
                  <span className={`landing-feature__mark mark mark--${mod.mark}`} aria-hidden />
                  <div>
                    <h3 className="landing-feature__title">{t(mod.titleKey)}</h3>
                    <p className="landing-feature__body">{t(mod.subtitleKey)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-section" id="how">
          <div className="landing-section__inner">
            <h2 className="landing-section__title">{t("landing.how.title")}</h2>
            <ol className="landing-steps">
              {STEPS.map((step, i) => (
                <li key={step} className="landing-step">
                  <span className="landing-step__n">{i + 1}</span>
                  <div>
                    <h3 className="landing-step__title">{t(`landing.how.steps.${step}.title`)}</h3>
                    <p className="landing-step__body">{t(`landing.how.steps.${step}.body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing-section landing-section--why" id="why">
          <div className="landing-section__inner">
            <h2 className="landing-section__title">{t("landing.why.title")}</h2>
            <ul className="landing-why">
              {(["onePlace", "mobileFirst", "private"] as const).map((key) => (
                <li key={key}>
                  <h3>{t(`landing.why.items.${key}.title`)}</h3>
                  <p>{t(`landing.why.items.${key}.body`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-cta">
          <div className="landing-cta__inner">
            <h2 className="landing-cta__title">{t("landing.final.title")}</h2>
            <p className="landing-cta__text">{t("landing.final.body")}</p>
            {authHydrated ? (
              <Link href={primaryHref} className="ui-btn ui-btn--primary">
                {signedIn ? t("landing.nav.openApp") : t("landing.final.cta")}
              </Link>
            ) : (
              <span className="landing-hero__cta-slot" aria-hidden />
            )}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__inner">
          <p className="landing-footer__brand">{t("hub.appName")}</p>
          <p className="landing-footer__copy">{t("landing.footer.tagline")}</p>
          <div className="landing-footer__links">
            {!authHydrated ? null : signedIn ? (
              <Link href="/home">{t("landing.nav.openApp")}</Link>
            ) : (
              <>
                <Link href="/login">{t("landing.nav.signIn")}</Link>
                <Link href="/register">{t("landing.nav.getStarted")}</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
