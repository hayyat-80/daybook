"use client";

import { useTranslation } from "react-i18next";

import { GermanNav } from "@/components/german/GermanNav";
import { Shell } from "@/components/ui/Shell";

export default function GermanLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <Shell title={t("german.title")} subtitle={t("german.subtitle")} backHref="/home" nav={<GermanNav />}>
      {children}
    </Shell>
  );
}
