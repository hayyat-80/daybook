"use client";

import { useTranslation } from "react-i18next";

import { PlannerNav } from "@/components/planner/PlannerNav";
import { QuickAddFab } from "@/components/planner/QuickAdd";
import { Shell } from "@/components/ui/Shell";

export default function PlannerLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();

  return (
    <Shell title={t("planner.title")} subtitle={t("planner.subtitle")} backHref="/home" nav={<PlannerNav />}>
      {children}
      <QuickAddFab />
    </Shell>
  );
}
