"use client";

import { assetPath } from "@/lib/assetPath";

type Props = {
  size?: number;
  className?: string;
  /** Black line-art for thermal print / B&W slip */
  variant?: "screen" | "print";
};

export function ApplePulseMark({
  size = 64,
  className = "",
  variant = "screen",
}: Props) {
  const src =
    variant === "print"
      ? assetPath("/brand/logo-apple-print.png")
      : assetPath("/brand/logo-apple.png");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={className}
      aria-hidden
      draggable={false}
    />
  );
}
