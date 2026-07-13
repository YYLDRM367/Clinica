"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, CalendarPlus } from "lucide-react";
import { useLang } from "@/components/i18n/language-provider";
import { createClient, supabaseEnabled } from "@/lib/supabase/client";
import { TYPE_LABEL, providers, type ApptType } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

const APPT_TYPES = Object.keys(TYPE_LABEL) as ApptType[];

interface PatientOption {
  id: string;
  full_name: string;
}

/**
 * The one "New appointment" trigger + dialog, dropped into the topbar, the
 * dashboard header and the appointments page header. Writes a real row into
 * Supabase's `appointments` table (see supabase/appointments.sql).
 */
export function NewAppointmentButton({ className, children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <NewAppointmentDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function NewAppointmentDialog({ onClose }: { onClose: () => void }) {
  const { lang } = useLang();
  const router = useRouter();

  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientId, setPatientId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("09:00");
  const [durationMin, setDurationMin] = useState(30);
  const [type, setType] = useState<ApptType>("checkup");
  const [provider, setProvider] = useState(providers[0]);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!supabaseEnabled) {
      setLoadingPatients(false);
      return;
    }
    const supabase = createClient();
    supabase
      .from("patients")
      .select("id, full_name")
      .order("full_name")
      .then(({ data }) => {
        setPatients(data ?? []);
        setPatientId((data ?? [])[0]?.id ?? "");
        setLoadingPatients(false);
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId) return setError(lang === "tr" ? "Hasta seç." : "Choose a patient.");

    setSubmitting(true);
    setError(null);
    const supabase = createClient();
    // Stored/displayed at face value (like the rest of this kit's demo data) —
    // not converted through the browser's local timezone.
    const apptAt = `${date}T${time}:00.000Z`;

    const { error } = await supabase.from("appointments").insert({
      patient_id: patientId,
      appt_at: apptAt,
      duration_min: durationMin,
      type,
      provider,
      notes: notes || null,
    });

    setSubmitting(false);
    if (error) return setError(error.message);

    setSuccess(true);
    router.refresh();
    window.dispatchEvent(new Event("clinica:appointment-created"));
    setTimeout(onClose, 900);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[16px] font-semibold tracking-tight">
            {lang === "tr" ? "Yeni randevu" : "New appointment"}
          </h2>
          <button onClick={onClose} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!supabaseEnabled ? (
          <p className="mt-4 rounded-lg bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">
            {lang === "tr"
              ? "Randevu oluşturmak için önce Supabase bağlanmalı — demo modunda bu form devre dışı."
              : "Connect Supabase to create real appointments — this form is disabled in demo mode."}
          </p>
        ) : success ? (
          <p className="mt-4 rounded-lg bg-success/10 px-3 py-2.5 text-[13px] font-medium text-success">
            {lang === "tr" ? "Randevu oluşturuldu." : "Appointment created."}
          </p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3.5">
            <Field label={lang === "tr" ? "Hasta" : "Patient"}>
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={loadingPatients}
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {loadingPatients && <option>{lang === "tr" ? "Yükleniyor…" : "Loading…"}</option>}
                {!loadingPatients && patients.length === 0 && (
                  <option value="">{lang === "tr" ? "Hasta bulunamadı" : "No patients found"}</option>
                )}
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={lang === "tr" ? "Tarih" : "Date"}>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </Field>
              <Field label={lang === "tr" ? "Saat" : "Time"}>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={lang === "tr" ? "Tür" : "Type"}>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ApptType)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {APPT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t][lang]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={lang === "tr" ? "Süre (dk)" : "Duration (min)"}>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </Field>
            </div>

            <Field label={lang === "tr" ? "Sağlayıcı" : "Provider"}>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {providers.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={lang === "tr" ? "Not (opsiyonel)" : "Note (optional)"}>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full resize-none rounded-lg border border-border bg-background px-2.5 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </Field>

            {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

            <button
              type="submit"
              disabled={submitting || loadingPatients || !patientId}
              className={cn(
                "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50",
              )}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
              {lang === "tr" ? "Randevuyu oluştur" : "Create appointment"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="label-mono block text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
