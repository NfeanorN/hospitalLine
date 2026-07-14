type Props = {
  children: React.ReactNode;
  className?: string;
  padding?: "sm" | "md" | "lg";
  dark?: boolean;
  style?: React.CSSProperties;
};

export function Card({
  children,
  className = "",
  padding = "md",
  dark = false,
  style,
}: Props) {
  const paddings = {
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <div
      className={`rounded-[var(--radius-lg)] ${
        dark
          ? "border border-white/10 bg-[var(--display-card)] shadow-none"
          : "glass-card"
      } ${paddings[padding]} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
