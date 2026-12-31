export const chartAxisProps = {
  tick: { fontSize: 11, fill: "var(--muted-foreground)" },
  axisLine: false,
  tickLine: false,
  stroke: "var(--color-muted-foreground)",
};

export const chartGridProps = {
  stroke: "var(--border)",
};

export const chartTooltipProps = {
  wrapperStyle: { outline: "none" },
  contentStyle: {
    backgroundColor: "var(--color-popover)",
    border: "1px solid var(--color-border)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "var(--color-popover-foreground)",
  },
  cursor: { stroke: "var(--color-border)", strokeWidth: 1 },
};
