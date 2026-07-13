export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size * 0.7 }} aria-hidden="true">
      <i /><i />
    </span>
  );
}

export function Avatar({ initials, active = false, size = "md" }: { initials: string; active?: boolean; size?: "sm" | "md" | "lg" }) {
  return <span className={`avatar avatar-${size}`}>{initials}{active && <i className="presence" />}</span>;
}
