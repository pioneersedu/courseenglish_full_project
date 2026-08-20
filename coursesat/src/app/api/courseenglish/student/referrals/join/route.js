import { proxyJoinReferralProgram } from "@/lib/backend-proxy";

export async function POST(request) {
  return proxyJoinReferralProgram(request);
}
