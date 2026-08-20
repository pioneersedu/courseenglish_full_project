import StudentBookingDetails from "@/components/student/student-booking-details";

export default async function StudentBookingDetailsPage({ params }) {
  const { reference } = await params;
  return <StudentBookingDetails reference={reference} />;
}
