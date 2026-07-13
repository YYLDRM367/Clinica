import { AppointmentsClient } from "@/components/app/appointments-client";
import { getUpcomingAppointments } from "@/lib/supabase/appointments";

export default async function AppointmentsPage() {
  const upcoming = await getUpcomingAppointments();
  return <AppointmentsClient upcoming={upcoming} />;
}
