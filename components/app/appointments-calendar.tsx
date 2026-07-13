"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useLang } from "@/components/i18n/language-provider";
import { StatusPill, TypeChip } from "@/components/app/clinic";
import { cn, formatTime, minutesOf } from "@/lib/utils";
import { supabaseEnabled } from "@/lib/supabase/client";
import { fetchWeekAppointments } from "@/lib/supabase/appointments-client";
import { getWeekDays, weekEndIso, weekRangeLabel, todayKey, type WeekDayInfo, type LiveEvent } from "@/lib/calendar";
import {
  calendarEvents,
  weekDays as demoWeekDays,
  calendarHours,
  schedule,
  STATUS_LABEL,
  TYPE_LABEL,
  providers,
  type CalEvent,
} from "@/lib/demo/data";

const GRID_START = minutesOf("08:00");
const GRID_END = minutesOf("18:00");
const GRID_SPAN = GRID_END - GRID_START;

export function AppointmentsCalendar({ view }: { view: "week" | "day" }) {
  return supabaseEnabled ? <LiveCalendar view={view} /> : <DemoCalendar view={view} />;
}

/* ── Live: real dates, real Supabase appointments ─────────────────────────── */
function LiveCalendar({ view }: { view: "week" | "day" }) {
  const { lang } = useLang();
  const [weekOffset, setWeekOffset] = useState(0);
  const [activeDay, setActiveDay] = useState(todayKey());
  const [selected, setSelected] = useState<LiveEvent | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const days = getWeekDays(weekOffset);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchWeekAppointments(days[0].iso, weekEndIso(days)).then((rows) => {
      if (!cancelled) {
        setEvents(rows);
        setLoading(false);
      }
    });
    function onCreated() {
      fetchWeekAppointments(days[0].iso, weekEndIso(days)).then((rows) => !cancelled && setEvents(rows));
    }
    window.addEventListener("clinica:appointment-created", onCreated);
    return () => {
      cancelled = true;
      window.removeEventListener("clinica:appointment-created", onCreated);
    };
    // days is derived from weekOffset each render; re-fetch only when the week actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekOffset]);

  const dayEvents = (key: string) => events.filter((e) => e.day === key);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-0.5 shadow-pill">
          <button onClick={() => setWeekOffset((w) => w - 1)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-[13px] font-semibold">
            {weekOffset === 0 ? (lang === "tr" ? "Bu hafta" : "This week") : weekRangeLabel(days, lang)}
          </span>
          <button onClick={() => setWeekOffset((w) => w + 1)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted">
            <ChevronRight className="h-4 w-4" />
          </button>
          {weekOffset !== 0 && (
            <button onClick={() => setWeekOffset(0)} className="ml-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-primary hover:bg-primary/10">
              {lang === "tr" ? "Bugün" : "Today"}
            </button>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {providers.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: ["var(--seg-1)", "var(--seg-2)", "var(--seg-4)"][i] }} />
              {p}
            </span>
          ))}
        </div>
      </div>

      {view === "week" ? (
        <LiveWeekGrid days={days} dayEvents={dayEvents} onSelect={setSelected} />
      ) : (
        <LiveDayView days={days} day={activeDay} setDay={setActiveDay} events={dayEvents(activeDay)} onSelect={setSelected} />
      )}

      {selected && <EventDetail event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function LiveWeekGrid({
  days,
  dayEvents,
  onSelect,
}: {
  days: WeekDayInfo[];
  dayEvents: (key: string) => LiveEvent[];
  onSelect: (e: LiveEvent) => void;
}) {
  const { lang } = useLang();
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="overflow-x-auto">
        <div className="min-w-[920px]">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border">
            <div className="border-r border-border" />
            {days.map((d) => (
              <div key={d.key} className={cn("border-r border-border px-3 py-3 text-center last:border-r-0", d.today && "bg-primary/[0.03]")}>
                <p className="text-[11px] font-medium uppercase text-muted-foreground">{d.label[lang]}</p>
                <p className={cn("tnum mt-0.5 text-[17px] font-bold", d.today ? "text-primary" : "text-foreground")}>{d.dateNum}</p>
              </div>
            ))}
          </div>

          <div className="relative grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: 560 }}>
            <div className="relative border-r border-border">
              {calendarHours.map((hh) => {
                const top = ((minutesOf(hh) - GRID_START) / GRID_SPAN) * 100;
                return (
                  <span key={hh} className="tnum absolute right-2 -translate-y-1/2 text-[10px] text-muted-foreground" style={{ top: `${top}%` }}>
                    {hh}
                  </span>
                );
              })}
            </div>
            {days.map((d) => (
              <div key={d.key} className={cn("relative border-r border-border last:border-r-0", d.today && "bg-primary/[0.02]")}>
                {calendarHours.map((hh) => {
                  const top = ((minutesOf(hh) - GRID_START) / GRID_SPAN) * 100;
                  return <span key={hh} className="absolute inset-x-0 h-px bg-border/60" style={{ top: `${top}%` }} />;
                })}
                {dayEvents(d.key).map((ev) => {
                  const top = clampPct(((minutesOf(ev.start) - GRID_START) / GRID_SPAN) * 100);
                  const height = Math.max((ev.durationMin / GRID_SPAN) * 100, 8);
                  const color = STATUS_LABEL[ev.status].var;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => onSelect(ev)}
                      className="absolute inset-x-1 overflow-hidden rounded-lg px-2 py-1 text-left text-[10.5px] font-medium transition-shadow hover:shadow-pop"
                      style={{
                        top: `${top}%`,
                        height: `${Math.min(height, 100 - top)}%`,
                        background: `color-mix(in oklch, ${color} 13%, var(--color-card))`,
                        borderLeft: `2.5px solid ${color}`,
                      }}
                    >
                      <span className="block truncate font-semibold leading-tight">{ev.patient}</span>
                      <span className="block truncate text-muted-foreground">{TYPE_LABEL[ev.type][lang]}</span>
                    </button>
                  );
                })}
                {dayEvents(d.key).length === 0 && (
                  <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[10.5px] text-muted-foreground/50">—</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveDayView({
  days,
  day,
  setDay,
  events,
  onSelect,
}: {
  days: WeekDayInfo[];
  day: string;
  setDay: (d: string) => void;
  events: LiveEvent[];
  onSelect: (e: LiveEvent) => void;
}) {
  const { lang } = useLang();
  const activeDayInfo = days.find((d) => d.key === day) ?? days[0];
  const sorted = [...events].sort((a, b) => minutesOf(a.start) - minutesOf(b.start));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        <div className="flex gap-1.5">
          {days.map((d) => (
            <button
              key={d.key}
              onClick={() => setDay(d.key)}
              className={cn(
                "flex flex-1 flex-col items-center rounded-xl border py-2.5 transition-colors",
                day === d.key ? "border-primary bg-primary/[0.05]" : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <span className="text-[10px] font-medium uppercase text-muted-foreground">{d.label[lang]}</span>
              <span className={cn("tnum mt-0.5 text-[16px] font-bold", day === d.key ? "text-primary" : "text-foreground")}>{d.dateNum}</span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className="border-b border-border p-4">
            <h2 className="font-display text-[15px] font-semibold tracking-tight">{lang === "tr" ? "Gün listesi" : "Agenda"}</h2>
          </div>
          <div className="divide-y divide-border/60">
            {sorted.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                <span className="tnum w-12 shrink-0 text-[12px] font-semibold text-muted-foreground">{formatTime(s.start)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold leading-tight">{s.patient}</p>
                  <p className="text-[11px] text-muted-foreground">{TYPE_LABEL[s.type][lang]}</p>
                </div>
                <StatusPill status={s.status} lang={lang} />
              </div>
            ))}
            {sorted.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">{lang === "tr" ? "Bu gün için randevu yok." : "No appointments this day."}</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-display text-[15px] font-semibold tracking-tight">
          {activeDayInfo.label[lang]} · {activeDayInfo.dateNum}
        </h2>
        <div className="relative mt-4" style={{ height: 480 }}>
          {calendarHours.map((hh) => {
            const top = ((minutesOf(hh) - GRID_START) / GRID_SPAN) * 100;
            return (
              <div key={hh} className="absolute inset-x-0 flex items-center gap-3" style={{ top: `${top}%` }}>
                <span className="tnum w-10 shrink-0 text-[10px] text-muted-foreground">{hh}</span>
                <span className="h-px flex-1 bg-border/60" />
              </div>
            );
          })}
          {events.map((ev) => {
            const top = clampPct(((minutesOf(ev.start) - GRID_START) / GRID_SPAN) * 100);
            const height = Math.max((ev.durationMin / GRID_SPAN) * 100, 8);
            const color = STATUS_LABEL[ev.status].var;
            return (
              <button
                key={ev.id}
                onClick={() => onSelect(ev)}
                className="absolute left-14 right-2 overflow-hidden rounded-lg px-3 py-1.5 text-left transition-shadow hover:shadow-pop"
                style={{
                  top: `${top}%`,
                  height: `${Math.min(height, 100 - top)}%`,
                  background: `color-mix(in oklch, ${color} 13%, var(--color-card))`,
                  borderLeft: `3px solid ${color}`,
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-semibold leading-tight">{ev.patient}</span>
                  <TypeChip type={ev.type} lang={lang} />
                </div>
                <span className="tnum text-[10.5px] text-muted-foreground">{formatTime(ev.start)} · {ev.durationMin}m</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EventDetail({ event, onClose }: { event: LiveEvent; onClose: () => void }) {
  const { lang } = useLang();
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft animate-float-up">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-[15px] font-semibold tracking-tight">{lang === "tr" ? "Randevu detayı" : "Appointment details"}</h3>
        <button onClick={onClose} className="text-[12px] text-muted-foreground hover:text-foreground">
          {lang === "tr" ? "Kapat" : "Close"}
        </button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-5">
        <Detail label={lang === "tr" ? "Hasta" : "Patient"} value={event.patient} />
        <Detail label={lang === "tr" ? "Tür" : "Type"} value={TYPE_LABEL[event.type][lang]} />
        <Detail label={lang === "tr" ? "Saat" : "Time"} value={`${formatTime(event.start)} · ${event.durationMin}m`} />
        <Detail label={lang === "tr" ? "Sağlayıcı" : "Provider"} value={event.provider} />
        <div>
          <p className="label-mono text-muted-foreground">{lang === "tr" ? "Durum" : "Status"}</p>
          <div className="mt-1.5"><StatusPill status={event.status} lang={lang} /></div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-mono text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-[14px] font-semibold">{value}</p>
    </div>
  );
}

function clampPct(n: number) {
  return Math.min(Math.max(n, 0), 100);
}

/* ── Demo: fixed sample week, unchanged (no Supabase keys) ───────────────────── */
function DemoCalendar({ view }: { view: "week" | "day" }) {
  const { lang } = useLang();
  const [activeDay, setActiveDay] = useState("sat");
  const [selected, setSelected] = useState<CalEvent | null>(null);

  const dayEvents = (key: string) => calendarEvents.filter((e) => e.day === key);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-0.5 shadow-pill">
          <button className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-[13px] font-semibold">{lang === "tr" ? "Bu hafta" : "This week"}</span>
          <button className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {providers.map((p, i) => (
            <span key={p} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: ["var(--seg-1)", "var(--seg-2)", "var(--seg-4)"][i] }} />
              {p}
            </span>
          ))}
        </div>
      </div>

      {view === "week" ? (
        <DemoWeekGrid dayEvents={dayEvents} onSelect={setSelected} />
      ) : (
        <DemoDayView day={activeDay} setDay={setActiveDay} events={dayEvents(activeDay)} onSelect={setSelected} />
      )}

      {selected && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft animate-float-up">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[15px] font-semibold tracking-tight">{lang === "tr" ? "Randevu detayı" : "Appointment details"}</h3>
            <button onClick={() => setSelected(null)} className="text-[12px] text-muted-foreground hover:text-foreground">
              {lang === "tr" ? "Kapat" : "Close"}
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <Detail label={lang === "tr" ? "Hasta" : "Patient"} value={selected.patient} />
            <Detail label={lang === "tr" ? "Tür" : "Type"} value={TYPE_LABEL[selected.type][lang]} />
            <Detail label={lang === "tr" ? "Saat" : "Time"} value={`${formatTime(selected.start)} · ${selected.durationMin}m`} />
            <div>
              <p className="label-mono text-muted-foreground">{lang === "tr" ? "Durum" : "Status"}</p>
              <div className="mt-1.5"><StatusPill status={selected.status} lang={lang} /></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const DEMO_GRID_START = minutesOf("08:00");
const DEMO_GRID_END = minutesOf("16:00");
const DEMO_GRID_SPAN = DEMO_GRID_END - DEMO_GRID_START;

function DemoWeekGrid({
  dayEvents,
  onSelect,
}: {
  dayEvents: (key: string) => CalEvent[];
  onSelect: (e: CalEvent) => void;
}) {
  const { lang } = useLang();
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="overflow-x-auto">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[56px_repeat(6,1fr)] border-b border-border">
            <div className="border-r border-border" />
            {demoWeekDays.map((d) => (
              <div key={d.key} className={cn("border-r border-border px-3 py-3 text-center last:border-r-0", d.today && "bg-primary/[0.03]")}>
                <p className="text-[11px] font-medium uppercase text-muted-foreground">{d.label[lang]}</p>
                <p className={cn("tnum mt-0.5 text-[17px] font-bold", d.today ? "text-primary" : "text-foreground")}>{d.date}</p>
              </div>
            ))}
          </div>

          <div className="relative grid grid-cols-[56px_repeat(6,1fr)]" style={{ height: 520 }}>
            <div className="relative border-r border-border">
              {calendarHours.map((hh) => {
                const top = ((minutesOf(hh) - DEMO_GRID_START) / DEMO_GRID_SPAN) * 100;
                return (
                  <span key={hh} className="tnum absolute right-2 -translate-y-1/2 text-[10px] text-muted-foreground" style={{ top: `${top}%` }}>
                    {hh}
                  </span>
                );
              })}
            </div>
            {demoWeekDays.map((d) => (
              <div key={d.key} className={cn("relative border-r border-border last:border-r-0", d.today && "bg-primary/[0.02]")}>
                {calendarHours.map((hh) => {
                  const top = ((minutesOf(hh) - DEMO_GRID_START) / DEMO_GRID_SPAN) * 100;
                  return <span key={hh} className="absolute inset-x-0 h-px bg-border/60" style={{ top: `${top}%` }} />;
                })}
                {dayEvents(d.key).map((ev) => {
                  const top = ((minutesOf(ev.start) - DEMO_GRID_START) / DEMO_GRID_SPAN) * 100;
                  const height = (ev.durationMin / DEMO_GRID_SPAN) * 100;
                  const color = STATUS_LABEL[ev.status].var;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => onSelect(ev)}
                      className="absolute inset-x-1 overflow-hidden rounded-lg px-2 py-1 text-left text-[10.5px] font-medium transition-shadow hover:shadow-pop"
                      style={{
                        top: `${top}%`,
                        height: `${Math.max(height, 8)}%`,
                        background: `color-mix(in oklch, ${color} 13%, var(--color-card))`,
                        borderLeft: `2.5px solid ${color}`,
                      }}
                    >
                      <span className="block truncate font-semibold leading-tight">{ev.patient}</span>
                      <span className="block truncate text-muted-foreground">{TYPE_LABEL[ev.type][lang]}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoDayView({
  day,
  setDay,
  events,
  onSelect,
}: {
  day: string;
  setDay: (d: string) => void;
  events: CalEvent[];
  onSelect: (e: CalEvent) => void;
}) {
  const { lang } = useLang();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        <div className="flex gap-1.5">
          {demoWeekDays.map((d) => (
            <button
              key={d.key}
              onClick={() => setDay(d.key)}
              className={cn(
                "flex flex-1 flex-col items-center rounded-xl border py-2.5 transition-colors",
                day === d.key ? "border-primary bg-primary/[0.05]" : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <span className="text-[10px] font-medium uppercase text-muted-foreground">{d.label[lang]}</span>
              <span className={cn("tnum mt-0.5 text-[16px] font-bold", day === d.key ? "text-primary" : "text-foreground")}>{d.date}</span>
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className="border-b border-border p-4">
            <h2 className="font-display text-[15px] font-semibold tracking-tight">{lang === "tr" ? "Gün listesi" : "Agenda"}</h2>
          </div>
          <div className="divide-y divide-border/60">
            {(day === "sat" ? schedule : events.map((e) => ({ id: e.id, time: e.start, patient: e.patient, type: e.type, status: e.status, provider: "", initials: "" }))).map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3">
                <span className="tnum w-12 shrink-0 text-[12px] font-semibold text-muted-foreground">{formatTime(s.time)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold leading-tight">{s.patient}</p>
                  <p className="text-[11px] text-muted-foreground">{TYPE_LABEL[s.type][lang]}</p>
                </div>
                <StatusPill status={s.status} lang={lang} />
              </div>
            ))}
            {day !== "sat" && events.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">{lang === "tr" ? "Bu gün için randevu yok." : "No appointments this day."}</p>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-display text-[15px] font-semibold tracking-tight">
          {demoWeekDays.find((d) => d.key === day)?.label[lang]} · {demoWeekDays.find((d) => d.key === day)?.date}
        </h2>
        <div className="relative mt-4" style={{ height: 480 }}>
          {calendarHours.map((hh) => {
            const top = ((minutesOf(hh) - DEMO_GRID_START) / DEMO_GRID_SPAN) * 100;
            return (
              <div key={hh} className="absolute inset-x-0 flex items-center gap-3" style={{ top: `${top}%` }}>
                <span className="tnum w-10 shrink-0 text-[10px] text-muted-foreground">{hh}</span>
                <span className="h-px flex-1 bg-border/60" />
              </div>
            );
          })}
          {events.map((ev) => {
            const top = ((minutesOf(ev.start) - DEMO_GRID_START) / DEMO_GRID_SPAN) * 100;
            const height = (ev.durationMin / DEMO_GRID_SPAN) * 100;
            const color = STATUS_LABEL[ev.status].var;
            return (
              <button
                key={ev.id}
                onClick={() => onSelect(ev)}
                className="absolute left-14 right-2 overflow-hidden rounded-lg px-3 py-1.5 text-left transition-shadow hover:shadow-pop"
                style={{
                  top: `${top}%`,
                  height: `${Math.max(height, 8)}%`,
                  background: `color-mix(in oklch, ${color} 13%, var(--color-card))`,
                  borderLeft: `3px solid ${color}`,
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-semibold leading-tight">{ev.patient}</span>
                  <TypeChip type={ev.type} lang={lang} />
                </div>
                <span className="tnum text-[10.5px] text-muted-foreground">{formatTime(ev.start)} · {ev.durationMin}m</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
