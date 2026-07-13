"use client";

import { Plus, CalendarDays, LayoutGrid } from "lucide-react";
import { useLang } from "@/components/i18n/language-provider";
import { NewAppointmentButton } from "@/components/app/new-appointment-button";
import { UpcomingAppointments } from "@/components/app/upcoming-appointments";
import { AppointmentsCalendar } from "@/components/app/appointments-calendar";
import { cn } from "@/lib/utils";
import { supabaseEnabled } from "@/lib/supabase/client";
import type { UpcomingAppointment } from "@/lib/supabase/appointments";
import { useState } from "react";

export function AppointmentsClient({ upcoming }: { upcoming: UpcomingAppointment[] }) {
  const { lang } = useLang();
  const [view, setView] = useState<"week" | "day">("week");

  return (
    <div className="mx-auto max-w-[1500px] animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{lang === "tr" ? "Randevular" : "Appointments"}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {supabaseEnabled
              ? lang === "tr"
                ? "Klinik takvimi — Supabase'e bağlı."
                : "Clinic calendar — connected to Supabase."
              : lang === "tr"
                ? "9–14 Haziran · 3 sağlayıcı · örnek takvim."
                : "Jun 9–14 · 3 providers · sample calendar."}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {/* View switch */}
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5 shadow-pill">
            <button
              onClick={() => setView("week")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                view === "week" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {lang === "tr" ? "Hafta" : "Week"}
            </button>
            <button
              onClick={() => setView("day")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                view === "day" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              {lang === "tr" ? "Gün" : "Day"}
            </button>
          </div>
          <NewAppointmentButton className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90">
            <Plus className="h-4 w-4" />
            {lang === "tr" ? "Randevu" : "New appointment"}
          </NewAppointmentButton>
        </div>
      </div>

      {/* Real, Supabase-backed appointments created via the button above */}
      <UpcomingAppointments items={upcoming} />

      <AppointmentsCalendar view={view} />
    </div>
  );
}
