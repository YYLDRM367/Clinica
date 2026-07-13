import { PatientsClient } from "@/components/app/patients-client";
import { getPatients } from "@/lib/supabase/patients";

export default async function PatientsPage() {
  const patients = await getPatients();
  return <PatientsClient patients={patients} />;
}
