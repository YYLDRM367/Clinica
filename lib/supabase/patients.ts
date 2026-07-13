import { patients as demoPatients, type Patient, type PatientStatus } from "@/lib/demo/data";
import { supabaseEnabled } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

interface PatientRow {
  id: string;
  mrn: string;
  full_name: string;
  birth_date: string;
  sex: "kadin" | "erkek";
  phone: string | null;
  email: string | null;
  status: PatientStatus;
  conditions: string[];
  allergies: string[];
  vitals: { bp: string; hr: string; bmi: string; temp: string };
  last_visit: string | null;
  next_appt: string | null;
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

function ageOf(birthDate: string) {
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const hasHadBirthdayThisYear = now.getMonth() > b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() >= b.getDate());
  if (!hasHadBirthdayThisYear) age--;
  return age;
}

function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.full_name,
    initials: initialsOf(row.full_name),
    age: ageOf(row.birth_date),
    sex: row.sex === "kadin" ? { tr: "Kadın", en: "Female" } : { tr: "Erkek", en: "Male" },
    mrn: row.mrn,
    phone: row.phone ?? "",
    email: row.email ?? "",
    lastVisit: row.last_visit ?? row.birth_date,
    nextAppt: row.next_appt ?? undefined,
    status: row.status,
    conditions: row.conditions.map((c) => ({ tr: c, en: c })),
    allergies: row.allergies.map((a) => ({ tr: a, en: a })),
    vitals: row.vitals,
    visits: [],
    rx: [],
    docs: [],
  };
}

/** Real patients once Supabase's `patients` table has rows; the fictional roster otherwise. */
export async function getPatients(): Promise<Patient[]> {
  if (!supabaseEnabled) return demoPatients;

  const supabase = await createClient();
  const { data, error } = await supabase.from("patients").select("*").order("full_name");

  if (error || !data || data.length === 0) return demoPatients;
  return (data as PatientRow[]).map(toPatient);
}
