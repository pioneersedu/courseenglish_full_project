export const PLATFORM_AGENT_SOURCE_CODE = "platform_agents";

const GENERIC_AGENT_SOURCE_NAMES = new Set([
  "Test Agent",
  "Agent",
  "وكيل تجريبي",
  "وكيل",
]);

/** True when the API still returns the shared platform_agents catalog label. */
export function isGenericAgentSource(source) {
  if (!source) return false;
  if (source.code === PLATFORM_AGENT_SOURCE_CODE) return true;

  const name = (source.name || source.name_en || "").trim();
  if (!name) return false;
  if (GENERIC_AGENT_SOURCE_NAMES.has(name)) return true;

  return name.toLowerCase() === "test agent";
}

/** Agent-facing display name: company name first, then user name. */
export function getAgentDisplayName(profile) {
  if (!profile) return "";

  const company = (profile.company_name || "").trim();
  if (company) return company;

  return (profile.name || "").trim();
}

/**
 * Display label for a student source payload.
 * When the API returns the generic platform_agents label, pass agentDisplayName
 * from /agent/me so the logged-in agent sees their own name.
 */
export function getStudentSourceLabel(source, fallback = "", agentDisplayName = "") {
  if (!source) {
    return agentDisplayName || fallback || "";
  }

  if (source.agent_display_name) {
    return source.agent_display_name;
  }

  if (isGenericAgentSource(source) && agentDisplayName) {
    return agentDisplayName;
  }

  return source.name || source.name_en || agentDisplayName || fallback || "";
}
