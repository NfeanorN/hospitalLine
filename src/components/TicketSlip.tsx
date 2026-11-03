"use client";

import { ApplePulseMark } from "@/components/ApplePulseMark";

type Props = {
  branch: string;
  department: string;
  code: string;
  issuedAt: string;
  aheadLabel: string;
  aheadValue: string | number;
  issuedLabel: string;
  thanks: string;
  roomLine?: string;
  footer?: string;
  logoVariant?: "screen" | "print";
};

export function TicketSlip({
  branch,
  department,
  code,
  issuedAt,
  aheadLabel,
  aheadValue,
  issuedLabel,
  thanks,
  roomLine,
  footer,
  logoVariant = "screen",
}: Props) {
  return (
    <div className="ticket-slip text-center">
      <ApplePulseMark size={72} className="ticket-slip-mark mx-auto" variant={logoVariant} />
      <p className="ticket-slip-branch font-black">{branch}</p>
      <p className="ticket-slip-code ticket-number text-5xl font-black my-2">{code.toUpperCase()}</p>
      <p className="ticket-slip-dept font-bold text-lg">{department}</p>
      {roomLine && <p className="ticket-slip-room font-semibold text-sm">{roomLine}</p>}

      <div className="ticket-slip-rows my-3 text-sm">
        <div className="ticket-slip-row flex justify-between">
          <span>{aheadLabel}</span>
          <strong>{aheadValue}</strong>
        </div>
        <div className="ticket-slip-row flex justify-between">
          <span>{issuedLabel}</span>
          <strong>{issuedAt}</strong>
        </div>
      </div>

      <p className="ticket-slip-thanks font-bold text-sm">{thanks}</p>
      {footer && (
        <p className="ticket-slip-footer text-[11px] text-gray-500 mt-3 pt-2 border-t border-dashed border-gray-300">
          {footer}
        </p>
      )}
    </div>
  );
}
