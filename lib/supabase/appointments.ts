import type { ApptStatus, ApptType } from "@/lib/demo/data";
import { supabaseEnabled } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export interface UpcomingAppointment {
  id: string;
  patientId: string;
  patientName: string;
  apptAt: string; // ISO
  durationMin: number;
  type: ApptType;
  status: ApptStatus;
  provider: string;
  notes: string | null;
}

interface AppointmentRow {
  id: string;
  patient_id: string;
  appt_at: string;
  duration_min: number;
  type: ApptType;
  status: ApptStatus;
  provider: string;
  notes: string | null;
  patients: { full_name: string } | null;
}

/** Real, upcoming appointments once Supabase's `appointments` table has rows; empty otherwise. */
export async function getUpcomingAppointments(limit = 20): Promise<UpcomingAppointment[]> {
  if (!supabaseEnabled) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, patient_id, appt_at, duration_min, type, status, provider, notes, patients(full_name)")
    .gte("appt_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .order("appt_at", { ascending: true })
    .limit(limit);

  if (error || !data) return [];

  return (data as unknown as AppointmentRow[]).map((row) => ({
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patients?.full_name ?? "—",
    apptAt: row.appt_at,
    durationMin: row.duration_min,
    type: row.type,
    status: row.status,
    provider: row.provider,
    notes: row.notes,
  }));
}
