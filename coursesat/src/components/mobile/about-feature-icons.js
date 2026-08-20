const iconProps = {
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
  "aria-hidden": true,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export function MissionTargetIcon({ className = "h-14 w-14" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...iconProps}>
      {/* Tabler target — three concentric rings */}
      <path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
      <path d="M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0" />
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
      {/* Diagonal arrow — top-right into center */}
      <path d="M20.5 3.5L12 12" />
      <path d="M12 12L14.4 9.6" />
      <path d="M12 12L9.6 9.6" />
      <path d="M20.5 3.5L23 1" />
      <path d="M20.5 3.5L23 6" />
    </svg>
  );
}

export function VisionLightbulbIcon({ className = "h-14 w-14" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...iconProps}>
      {/* Tabler bulb — rays + outline bulb + base */}
      <path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7" />
      <path d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3" />
      <path d="M9.7 17h4.6" />
    </svg>
  );
}
