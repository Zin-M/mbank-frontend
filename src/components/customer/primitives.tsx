import { mb, tone } from '../../theme/customer';
import type { Tone } from '../../theme/customer';

/**
 * Small building blocks shared by the customer screens in the "3b" design
 * language (see `MBank Customer.dc.html`). Layout-level classes live in
 * `src/styles/customer.css`; these cover the pieces that need props.
 */

/** Status / category chip — the rounded label used all over the 3b screens. */
export const Pill: React.FC<{
  children: React.ReactNode;
  variant?: Tone;
  style?: React.CSSProperties;
}> = ({ children, variant = 'neutral', style }) => {
  const { fg, bg } = tone(variant);
  return (
    <span className="mb-pill" style={{ background: bg, color: fg, ...style }}>
      {children}
    </span>
  );
};

/** Rounded square holding an icon, tinted to match the row it belongs to. */
export const IconTile: React.FC<{
  children: React.ReactNode;
  variant?: Tone;
  size?: number;
  radius?: number;
}> = ({ children, variant = 'brand', size = 38, radius = 11 }) => {
  const { fg, bg } = tone(variant);
  return (
    <span
      className="mb-tile"
      style={{ width: size, height: size, borderRadius: radius, background: bg, color: fg }}
    >
      {children}
    </span>
  );
};

/** Action button that sits inside a gradient hero card. */
export const HeroButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  /** `solid` is the white pill, `ghost` the translucent one. */
  variant?: 'solid' | 'ghost';
  /** Text colour for the solid variant (green for Deposit, brand for Send). */
  solidColor?: string;
  disabled?: boolean;
}> = ({ children, onClick, variant = 'solid', solidColor = mb.brand, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    style={{
      flex: 1,
      border: 'none',
      borderRadius: 12,
      padding: '12px 0',
      fontWeight: 700,
      fontSize: 14,
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      background: variant === 'solid' ? '#fff' : 'rgba(255,255,255,0.18)',
      color: variant === 'solid' ? solidColor : '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    }}
  >
    {children}
  </button>
);

/** White bento tile: caption (with optional icon) over a single big figure. */
export const StatTile: React.FC<{
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  iconVariant?: Tone;
  valueColor?: string;
  compact?: boolean;
}> = ({ label, value, icon, iconVariant = 'brand', valueColor = mb.ink, compact }) => (
  <div className="mb-card" style={{ padding: compact ? 16 : '18px 20px', flex: 1, minWidth: 0 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: mb.muted, fontSize: 13 }}>
      {icon && (
        <IconTile variant={iconVariant} size={26} radius={8}>
          {icon}
        </IconTile>
      )}
      <span>{label}</span>
    </div>
    <div style={{ fontSize: compact ? 19 : 22, fontWeight: 700, color: valueColor, marginTop: 8 }}>
      {value}
    </div>
  </div>
);

/** Quick-pick amount chips ($50 / $100 / $200 / $500). */
export const AmountChips: React.FC<{
  presets?: number[];
  value?: number;
  onSelect: (amount: number) => void;
}> = ({ presets = [50, 100, 200, 500], value, onSelect }) => (
  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
    {presets.map((amount) => (
      <button
        key={amount}
        type="button"
        className={`mb-chip${value === amount ? ' is-active' : ''}`}
        onClick={() => onSelect(amount)}
      >
        ${amount}
      </button>
    ))}
  </div>
);

/** Labelled progress bar with the brand gradient fill. */
export const MeterRow: React.FC<{
  label: string;
  right: React.ReactNode;
  percent: number;
  /** Overrides the gradient when the user is close to the cap. */
  color?: string;
  hint?: React.ReactNode;
}> = ({ label, right, percent, color, hint }) => (
  <div>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 12,
        marginBottom: 6,
      }}
    >
      <span style={{ color: mb.inkSoft }}>{label}</span>
      <span style={{ color: mb.muted }}>{right}</span>
    </div>
    <div style={{ height: 8, borderRadius: 4, background: '#f0f1f6', overflow: 'hidden' }}>
      <div
        style={{
          width: `${Math.min(100, Math.max(0, percent))}%`,
          height: '100%',
          borderRadius: 4,
          background: color ?? `linear-gradient(90deg, ${mb.brand}, ${mb.brandDeep})`,
          transition: 'width 0.3s ease',
        }}
      />
    </div>
    {hint && <div style={{ fontSize: 12, color: mb.muted, marginTop: 8 }}>{hint}</div>}
  </div>
);

/** Label / value line used by the receipt card. */
export const DetailRow: React.FC<{
  label: string;
  children: React.ReactNode;
  last?: boolean;
}> = ({ label, children, last }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 16,
      padding: '7px 0',
      borderBottom: last ? undefined : `1px solid ${mb.canvas}`,
      fontSize: 13,
    }}
  >
    <span style={{ color: mb.muted, flexShrink: 0 }}>{label}</span>
    <span style={{ color: mb.ink, textAlign: 'right', minWidth: 0 }}>{children}</span>
  </div>
);
