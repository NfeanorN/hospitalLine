"use client";

type Props = {
  size?: number;
  className?: string;
  variant?: "screen" | "print";
};

export function ClinicLogoMark({
  size = 48,
  className = "",
  variant = "screen",
}: Props) {
  const isPrint = variant === "print";

  if (isPrint) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden
      >
        {/* Crisp black outline for thermal printing */}
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="12"
          stroke="#000000"
          strokeWidth="3"
          fill="#ffffff"
        />
        {/* Medical Cross */}
        <path
          d="M24 11v26M11 24h26"
          stroke="#000000"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Emblem 7 in center/corner */}
        <circle cx="34" cy="14" r="8" fill="#000000" />
        <text
          x="34"
          y="18"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11"
          fontWeight="900"
          fontFamily="system-ui, sans-serif"
        >
          7
        </text>
      </svg>
    );
  }

  return (
    <img
      src="/clinic-logo.png"
      alt="№7 Қалалық клиникалық аурухана (ГКБ №7)"
      width={size}
      height={size}
      className={`object-contain shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      loading="eager"
    />
  );
}
