import { createClient } from "@/lib/supabase/client";
import { dayKeyOf, type LiveEvent } from "@/lib/calendar";

interface WeekRow {
  id: string;
  appt_at: string;
  duration_min: number;
  type: LiveEvent["type"];
  status: LiveEvent["status"];
  provider: string;
  patients: { full_name: string } | null;
}

/** Browser-side fetch (respects the signed-in user's session/RLS) for one week's appointments. */
export async function fetchWeekAppointments(startIso: string, endIsoExclusive: string): Promise<LiveEvent[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, appt_at, duration_min, type, status, provider, patients(full_name)")
    .gte("appt_at", startIso)
    .lt("appt_at", endIsoExclusive)
    .order("appt_at", { ascending: true });

  if (error || !data) return [];

  return (data as unknown as WeekRow[]).map((row) => ({
    id: row.id,
    day: dayKeyOf(row.appt_at),
    start: row.appt_at.slice(11, 16),
    durationMin: row.duration_min,
    patient: row.patients?.full_name ?? "—",
    type: row.type,
    status: row.status,
    provider: row.provider,
  }));
}
