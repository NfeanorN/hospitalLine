"use client";

type Props = {
  branch: string;
  welcome: string;
  department: string;
  code: string;
  time: string;
  footer: string;
  yourNumberLabel: string;
  patientsLabel: string;
  timeLabel: string;
  partySize?: number;
  roomLine?: string;
  rootId?: string;
  showBranch?: boolean;
};

export function TicketSlip({
  branch,
  welcome,
  department,
  code,
  time,
  footer,
  yourNumberLabel,
  patientsLabel,
  timeLabel,
  partySize,
  roomLine,
  rootId,
  showBranch = false,
}: Props) {
  return (
    <div id={rootId} className="ticket-slip">
      {showBranch && <p className="ticket-slip-branch">{branch}</p>}

      <p className="ticket-slip-welcome">{welcome}</p>

      <div className="ticket-slip-dept-badge">{department}</div>
      {roomLine && <p className="ticket-slip-room">{roomLine}</p>}

      <div className="ticket-slip-number-box">
        <p className="ticket-slip-number-label">{yourNumberLabel}</p>
        <p className="ticket-slip-code ticket-number">{code.toUpperCase()}</p>
      </div>

      <div className="ticket-slip-meta">
        {partySize != null && partySize > 0 && (
          <div className="ticket-slip-meta-item">
            <span className="ticket-slip-meta-label">{patientsLabel}</span>
            <span className="ticket-slip-meta-value">{partySize}</span>
          </div>
        )}
        <div className="ticket-slip-meta-item">
          <span className="ticket-slip-meta-label">{timeLabel}</span>
          <span className="ticket-slip-meta-value">{time}</span>
        </div>
      </div>

      <p className="ticket-slip-footer">{footer}</p>
    </div>
  );
}
