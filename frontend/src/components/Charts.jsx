import React from "react";

const PALETTE = ["#7c3aed", "#2563eb", "#38bdf8", "#10b981", "#f59e0b", "#ec4899"];

export function AllocationDonutChart({ items = [] }) {
  const positive = items.filter((item) => item.value > 0);
  const total = positive.reduce((sum, item) => sum + item.value, 0);

  if (total <= 0) {
    return (
      <div
        style={{
          height: 200,
          display: "grid",
          placeItems: "center",
          color: "var(--text-muted)",
          fontSize: "0.88rem",
          border: "1px dashed var(--border-subtle)",
          borderRadius: 12,
        }}
      >
        No positive on-chain token balances to chart yet.
      </div>
    );
  }

  const size = 176;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth={strokeWidth}
        />
        {positive.map((item, idx) => {
          const fraction = item.value / total;
          const dashLength = fraction * circumference;
          const strokeDashoffset = -cumulativeOffset;
          cumulativeOffset += dashLength;
          return (
            <circle
              key={item.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={PALETTE[idx % PALETTE.length]}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLength} ${circumference - dashLength}`}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
        })}
        <text
          x="50%"
          y="48%"
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize="16"
          fontWeight="700"
          fontFamily="Space Grotesk, sans-serif"
        >
          {positive.length}
        </text>
        <text
          x="50%"
          y="61%"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="11"
        >
          Active Assets
        </text>
      </svg>

      <div style={{ flex: 1, minWidth: 180, display: "flex", flexDirection: "column", gap: 10 }}>
        {positive.map((item, idx) => {
          const pct = ((item.value / total) * 100).toFixed(1);
          return (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                fontSize: "0.85rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: PALETTE[idx % PALETTE.length],
                    display: "inline-block",
                  }}
                />
                <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{item.label}</span>
              </div>
              <span className="mono" style={{ color: "var(--text-secondary)" }}>
                {item.display} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ActivityBarChart({ buckets = [] }) {
  if (!buckets.length || buckets.every((b) => b.count === 0)) {
    return (
      <div
        style={{
          height: 180,
          display: "grid",
          placeItems: "center",
          color: "var(--text-muted)",
          fontSize: "0.88rem",
          border: "1px dashed var(--border-subtle)",
          borderRadius: 12,
        }}
      >
        On-chain transaction activity will visualize here once transactions occur.
      </div>
    );
  }

  const maxCount = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 180, paddingTop: 18 }}>
      {buckets.map((bucket) => {
        const heightPct = Math.max(8, Math.round((bucket.count / maxCount) * 100));
        return (
          <div
            key={bucket.label}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              height: "100%",
              justifyContent: "flex-end",
              gap: 8,
            }}
          >
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              {bucket.count}
            </span>
            <div
              style={{
                width: "100%",
                maxWidth: 44,
                height: `${heightPct}%`,
                borderRadius: "8px 8px 4px 4px",
                background: "linear-gradient(180deg, #7c3aed, #2563eb)",
              }}
              title={`${bucket.label}: ${bucket.count} txs`}
            />
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", textAlign: "center" }}>
              {bucket.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
