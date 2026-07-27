import { mb } from '../../theme/customer';
import { formatCurrency } from '../transactionHelpers';

export interface CashFlowDay {
  /** ISO day key, e.g. "2026-07-24". */
  key: string;
  /** Single-letter weekday shown under the column. */
  label: string;
  credit: number;
  debit: number;
}

const CREDIT_FILL = `linear-gradient(180deg, #8ea0f0, ${mb.brand})`;
const DEBIT_FILL = '#f0d0d6';

const TRACK = 96;
/** Keeps a non-zero day from collapsing into an invisible sliver. */
const MIN_BAR = 4;

const barHeight = (value: number, max: number): number => {
  if (value <= 0) {
    return 0;
  }
  return Math.max(MIN_BAR, Math.round((value / max) * TRACK));
};

const Swatch: React.FC<{ fill: string; label: string }> = ({ fill, label }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
    <span style={{ width: 8, height: 8, borderRadius: 2, background: fill }} />
    {label}
  </span>
);

/**
 * Stacked in/out columns for the home bento (design 3b). Deliberately
 * hand-rolled rather than pulled from @ant-design/plots — the mockup's
 * proportions are the point, and it keeps the customer home light.
 */
export const CashFlowChart: React.FC<{ days: CashFlowDay[]; title?: string }> = ({
  days,
  title = 'Cash flow · last 7 days',
}) => {
  const max = Math.max(...days.map((day) => day.credit + day.debit), 1);
  const empty = days.every((day) => day.credit === 0 && day.debit === 0);

  return (
    <div className="mb-card" style={{ padding: '18px 20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <span className="mb-card-title">{title}</span>
        <span style={{ display: 'flex', gap: 12, fontSize: 12, color: mb.muted }}>
          <Swatch fill={mb.brand} label="Money in" />
          <Swatch fill={DEBIT_FILL} label="Money out" />
        </span>
      </div>

      {empty ? (
        <div
          style={{
            height: TRACK,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            color: mb.muted,
          }}
        >
          No activity in the last 7 days
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: TRACK }}>
          {days.map((day) => (
            <div
              key={day.key}
              title={`${day.key} · in ${formatCurrency(day.credit)} · out ${formatCurrency(day.debit)}`}
              style={{
                flex: 1,
                // Keeps the columns chunky like the mockup without letting them
                // sprawl on a wide card.
                maxWidth: 72,
                margin: '0 auto',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                gap: 3,
                height: '100%',
              }}
            >
              <div
                style={{
                  height: barHeight(day.credit, max),
                  background: CREDIT_FILL,
                  borderRadius: 5,
                }}
              />
              <div
                style={{
                  height: barHeight(day.debit, max),
                  background: DEBIT_FILL,
                  borderRadius: 5,
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        {days.map((day) => (
          <div
            key={day.key}
            style={{ flex: 1, textAlign: 'center', fontSize: 11, color: mb.muted }}
          >
            {day.label}
          </div>
        ))}
      </div>
    </div>
  );
};
