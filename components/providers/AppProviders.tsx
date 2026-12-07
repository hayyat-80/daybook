"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { I18nextProvider } from "react-i18next";

import { ThemeProvider } from "@/design-system/theme";
import i18n, { applyLanguage, type AppLanguage } from "@/i18n";
import { Toast } from "@/components/ui/Toast";
import { usePlannerReminders } from "@/hooks/usePlannerReminders";
import { useAppStore } from "@/stores/appStore";
import { useAuthStore } from "@/stores/authStore";
import { useCareerStore } from "@/stores/careerStore";
import { useDeadlinesStore } from "@/stores/deadlinesStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { useTimetableStore } from "@/stores/timetableStore";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrateApp = useAppStore((s) => s.hydrate);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateTimetable = useTimetableStore((s) => s.hydrate);
  const hydrateDeadlines = useDeadlinesStore((s) => s.hydrate);
  const hydratePlanner = usePlannerStore((s) => s.hydrate);
  const hydrateCareer = useCareerStore((s) => s.hydrate);
  const language = useAppStore((s) => s.settings.language);
  const hydrated = useAppStore((s) => s.hydrated);
  const isPublicMarketing =
    pathname === "/" || pathname === "/login" || pathname === "/register";

  usePlannerReminders(!isPublicMarketing);

  useEffect(() => {
    // Auth is needed on `/` for CTA state; skip domain stores on public screens.
    void hydrateAuth();
    if (isPublicMarketing) return;
    void hydrateApp();
    void hydrateTimetable();
    void hydrateDeadlines();
    void hydratePlanner();
    void hydrateCareer();
  }, [
    isPublicMarketing,
    hydrateAuth,
    hydrateApp,
    hydrateTimetable,
    hydrateDeadlines,
    hydratePlanner,
    hydrateCareer,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    applyLanguage(language as AppLanguage);
  }, [hydrated, language]);

  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        {children}
        {!isPublicMarketing ? <Toast /> : null}
      </ThemeProvider>
    </I18nextProvider>
  );
}
