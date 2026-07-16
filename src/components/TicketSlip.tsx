"use client";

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

/** Vector mark — prints cleanly on thermal (no PNG/filter blob). */
function ApplePulseMark() {
  return (
    <svg
      className="ticket-slip-mark"
      viewBox="0 0 64 64"
      width="52"
      height="52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M33.2 8.5c.9-2.6 3.2-4.4 5.6-4.2-.5 2.8-2.4 5.1-5.1 5.9-1.8 1.1-2.6-.7-.5-1.7Z"
        fill="currentColor"
      />
      <path
        d="M41.2 17.8c-2.2-1.5-4.4-1.5-6-.7-.7.4-1.4.5-2.2.5-.8 0-1.5-.1-2.2-.5-1.6-.8-3.8-.8-6 .7-3.2 2.1-5.5 6.2-5.5 11.2 0 7.4 5 14.8 9.8 18.8 1.3 1.1 2.8 2 3.9 2s2.6-.9 3.9-2c4.8-4 9.8-11.4 9.8-18.8 0-5-2.3-9.1-5.5-11.2Z"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 33.5h11.2l3.5-8.2 4.6 16.2 3.8-10.8H52"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
      <ApplePulseMark />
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
