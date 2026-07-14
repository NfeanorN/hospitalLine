type Props = {
  code: string;
  size?: "md" | "lg" | "xl" | "hero";
  color?: string;
  label?: string;
  dark?: boolean;
};

const sizeClasses = {
  md: "text-4xl",
  lg: "text-6xl",
  xl: "text-8xl",
  hero: "text-[5rem] sm:text-[7rem] lg:text-[9rem]",
};

export function TicketNumber({
  code,
  size = "lg",
  color,
  label,
  dark = false,
}: Props) {
  const display = code ? code.toUpperCase() : "—";

  return (
    <div className="text-center">
      {label && (
        <p
          className={`mb-2 text-xs font-bold uppercase tracking-[0.2em] ${
            dark ? "text-white/40" : "text-[var(--fg-subtle)]"
          }`}
        >
          {label}
        </p>
      )}
      <p
        className={`ticket-number font-extrabold leading-none ${sizeClasses[size]} ${
          dark ? "display-glow text-white" : ""
        }`}
        style={color ? { color } : undefined}
      >
        {display}
      </p>
    </div>
  );
}
