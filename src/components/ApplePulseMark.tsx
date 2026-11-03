"use client";

import { ClinicLogoMark } from "./ClinicLogoMark";

type Props = {
  size?: number;
  className?: string;
  variant?: "screen" | "print";
};

export function ApplePulseMark(props: Props) {
  return <ClinicLogoMark {...props} />;
}
