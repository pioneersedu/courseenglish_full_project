import AgentBookingDetail from "@/components/agent/agent-booking-detail";

export default async function AgentBookingDetailPage({ params, searchParams }) {
  const { type, id } = await params;
  const query = await searchParams;
  const studentId = query?.student_id || null;

  return <AgentBookingDetail type={type} bookingId={id} studentId={studentId} />;
}
