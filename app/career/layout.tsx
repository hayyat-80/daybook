"use client";

import { useTranslation } from "react-i18next";

import { CareerNav } from "@/components/career/CareerNav";
import { Shell } from "@/components/ui/Shell";

export default function CareerLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <Shell title={t("career.title")} subtitle={t("career.subtitle")} backHref="/home" nav={<CareerNav />}>
      {children}
    </Shell>
  );
}
