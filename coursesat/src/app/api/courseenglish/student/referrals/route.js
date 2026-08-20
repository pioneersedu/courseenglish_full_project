import { proxyToBackend } from "@/lib/backend-proxy";

export async function GET(request) {
  return proxyToBackend(request, "courseenglish/student/referrals", "GET");
}

export async function POST(request) {
  return proxyToBackend(request, "courseenglish/student/referrals", "POST");
}
