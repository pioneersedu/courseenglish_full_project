import AgentStudentDetail from "@/components/agent/agent-student-detail";

export default async function AgentStudentDetailPage({ params }) {
  const { id } = await params;

  return <AgentStudentDetail studentId={id} />;
}
