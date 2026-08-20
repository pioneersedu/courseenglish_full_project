import CounselorBookingDetail from "@/components/counselor/counselor-booking-detail";

export default async function CounselorBookingDetailPage({ params }) {
  const { type, id } = await params;

  return <CounselorBookingDetail type={type} bookingId={id} />;
}
