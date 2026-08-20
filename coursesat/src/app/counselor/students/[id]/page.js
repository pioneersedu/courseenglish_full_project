import CounselorStudentDetail from "@/components/counselor/counselor-student-detail";

export default async function CounselorStudentDetailPage({ params }) {
  const { id } = await params;

  return <CounselorStudentDetail studentId={id} />;
}
