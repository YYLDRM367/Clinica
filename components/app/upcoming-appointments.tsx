"use client";

import { CalendarClock } from "lucide-react";
import { StatusPill, TypeChip } from "@/components/app/clinic";
import { useLang } from "@/components/i18n/language-provider";
import { formatDate, formatTime } from "@/lib/utils";
import { TYPE_LABEL } from "@/lib/demo/data";
import type { UpcomingAppointment } from "@/lib/supabase/appointments";

/** Real appointments created via the "New appointment" dialog — Supabase-backed. */
export function UpcomingAppointments({ items }: { items: UpcomingAppointment[] }) {
  const { lang } = useLang();
  if (items.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <CalendarClock className="h-4 w-4 text-primary" />
        <h2 className="font-display text-[14px] font-semibold tracking-tight">
          {lang === "tr" ? "Yaklaşan randevular" : "Upcoming appointments"}
        </h2>
        <span className="tnum ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {items.length}
        </span>
      </div>
      <div className="divide-y divide-border/60">
        {items.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight">{a.patientName}</p>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                {formatDate(a.apptAt, { day: "numeric", month: "short", timeZone: "UTC" })} · {formatTime(a.apptAt.slice(11, 16))} · {a.provider}
              </p>
            </div>
            <TypeChip type={a.type} lang={lang} />
            <StatusPill status={a.status} lang={lang} />
          </div>
        ))}
      </div>
    </div>
  );
}
