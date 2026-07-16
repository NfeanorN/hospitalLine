"use client";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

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
}: Props) {
  return (
    <div className="ticket-slip">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="ticket-slip-mark"
        src={`${basePath}/brand/logo-apple.png`}
        alt=""
        width={56}
        height={56}
      />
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
