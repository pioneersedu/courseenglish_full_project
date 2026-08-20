import CounselorFollowupDetail from "@/components/counselor/counselor-followup-detail";

export default async function CounselorFollowupDetailPage({ params }) {
  const resolved = await params;
  return <CounselorFollowupDetail followupId={resolved.id} />;
}
