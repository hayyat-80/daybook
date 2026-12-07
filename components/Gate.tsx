"use client";

import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";

import { AppNav } from "@/components/nav/AppNav";
import { PageLoader } from "@/components/ui/Loader";
import { useAppStore } from "@/stores/appStore";
import { useAuthStore } from "@/stores/authStore";
import { useCareerStore } from "@/stores/careerStore";
import { useDeadlinesStore } from "@/stores/deadlinesStore";
import { usePlannerStore } from "@/stores/plannerStore";
import { useTimetableStore } from "@/stores/timetableStore";

export function Gate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const hydrated = useAppStore((s) => s.hydrated);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const timetableHydrated = useTimetableStore((s) => s.hydrated);
  const deadlinesHydrated = useDeadlinesStore((s) => s.hydrated);
  const plannerHydrated = usePlannerStore((s) => s.hydrated);
  const careerHydrated = useCareerStore((s) => s.hydrated);
  const ready =
    hydrated &&
    authHydrated &&
    timetableHydrated &&
    deadlinesHydrated &&
    plannerHydrated &&
    careerHydrated;

  if (pathname === "/login" || pathname === "/register" || pathname === "/") {
    return <>{children}</>;
  }

  if (!ready) {
    return <PageLoader brand label={t("common.loading")} />;
  }

  return (
    <div className="app-chrome">
      <AppNav />
      <div className="app-chrome__main">{children}</div>
    </div>
  );
}
