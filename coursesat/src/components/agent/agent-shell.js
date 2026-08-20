"use client";

import AgentDesktopShell from "@/components/agent/desktop/agent-desktop-shell";
import MobileAgentShell from "@/components/agent/mobile/mobile-agent-shell";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function AgentShell({ children }) {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <AgentDesktopShell>{children}</AgentDesktopShell>;
  }

  return <MobileAgentShell>{children}</MobileAgentShell>;
}
