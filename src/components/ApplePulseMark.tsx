"use client";

type Props = {
  size?: number;
  className?: string;
};

export function ApplePulseMark({ size = 64, className = "" }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M60 28 V14"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M60 18 C72 10, 86 16, 88 28 C74 26, 64 24, 60 18 Z"
        fill="currentColor"
      />
      <path
        d="M54 36
           C38 38, 22 52, 22 74
           C22 96, 38 110, 54 110
           C56 110, 58 109, 60 107"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M66 36
           C82 38, 98 52, 98 74
           C98 96, 82 110, 66 110
           C64 110, 62 109, 60 107"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 72 H38 L48 48 L60 96 L70 60 H104"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
