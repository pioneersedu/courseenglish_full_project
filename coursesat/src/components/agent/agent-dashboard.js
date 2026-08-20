"use client";

import AgentDesktopDashboard from "@/components/agent/desktop/agent-desktop-dashboard";
import MobileAgentDashboard from "@/components/agent/mobile/mobile-agent-dashboard";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function AgentDashboard() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <AgentDesktopDashboard />;
  }

  return <MobileAgentDashboard />;
}
