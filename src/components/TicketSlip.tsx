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
  logoVariant = "screen",
}: Props) {
  return (
    <div className="ticket-slip">
      <ApplePulseMark size={72} className="ticket-slip-mark" variant={logoVariant} />
      <p className="ticket-slip-branch">{branch}</p>
      <p className="ticket-slip-code ticket-number">{code.toUpperCase()}</p>
      <p className="ticket-slip-dept">{department}</p>
      {roomLine && <p className="ticket-slip-room">{roomLine}</p>}

      <div className="ticket-slip-rows">
        <div className="ticket-slip-row">
          <span>{aheadLabel}</span>
          <strong>{aheadValue}</strong>
        </div>
        <div className="ticket-slip-row">
          <span>{issuedLabel}</span>
          <strong>{issuedAt}</strong>
        </div>
      </div>

      <p className="ticket-slip-thanks">{thanks}</p>
    </div>
  );
}
