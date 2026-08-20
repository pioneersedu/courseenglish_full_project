import AuthGate from "@/components/shared/auth-gate";
import CounselorEnglishLocale from "@/components/counselor/counselor-english-locale";
import CounselorShell from "@/components/counselor/counselor-shell";

export const metadata = {
  title: "Counselor Dashboard",
};

export default function CounselorLayout({ children }) {
  return (
    <AuthGate allowedRoles={["counsellor"]}>
      <CounselorEnglishLocale>
        <CounselorShell>{children}</CounselorShell>
      </CounselorEnglishLocale>
    </AuthGate>
  );
}
