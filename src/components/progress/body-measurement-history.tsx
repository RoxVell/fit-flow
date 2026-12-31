"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/lib/i18n/use-t";
import { useFormat } from "@/lib/i18n/use-format";
import { useBodyMeasurements } from "@/lib/hooks/use-data";
import { BODY_BILATERAL_METRIC_GROUPS, BODY_METRIC_FIELDS } from "@/lib/body-measurements/metrics";
import { formatSnapshotSummary } from "@/lib/body-measurements/snapshot-summary";
import type { BodyMeasurement } from "@/lib/db/types";
import { deleteBodyMeasurement } from "@/lib/repositories/measurements";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SwipeDeleteRow } from "@/components/shared/swipe-delete-row";
import { buildMeasurementHistory } from "@/lib/body-measurements/daily-view";
import { parseLocalDate } from "@/lib/utils/date";

export function BodyMeasurementHistory() {
  const t = useT();
  const { locale, formatShortDate, formatNumber } = useFormat();
  const measurements = useBodyMeasurements();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);

  const history = useMemo(() => measurements && buildMeasurementHistory(measurements), [measurements]);

  if (!history?.length) return null;
  const target = history.find(({ entry }) => entry.id === deleteId)?.entry;
  const targetDate = target && parseLocalDate(target.date);
  const date = targetDate ? targetDate.toLocaleDateString(locale, {
    day: "numeric", month: "long",
    year: targetDate.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  }) : "";

  return (
    <>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          {t.progress.measurementHistory}
        </h2>
        <div className="panel divide-y overflow-hidden">
          {history.map(({ entry, delta }) => (
            <HistoryRow
              key={entry.id}
              entry={entry}
              delta={delta}
              dateLabel={formatShortDate(entry.date)}
              onDelete={() => {
                setError(false);
                setDeleteId(entry.id);
              }}
            />
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteId(null);
        }}
        title={t.progress.deleteSnapshotTitle(date)}
        description={t.progress.deleteSnapshotDesc}
        confirmLabel={t.progress.deleteSnapshot}
        cancelLabel={t.workout.cancel}
        destructive
        pending={deleting}
        onConfirm={() => {
          if (!target || deleting) return;
          setDeleting(true);
          void deleteBodyMeasurement(target.id)
            .then(() => setDeleteId(null))
            .catch(() => setError(true))
            .finally(() => setDeleting(false));
        }}
      >
        {target && (
          <div className="flex items-start justify-between gap-2 rounded-xl bg-brand-soft p-3 text-sm">
            <span>{date}</span>
            <span className="text-right font-semibold tabular-nums">
              {target.weight != null
                ? `${formatNumber(target.weight)} ${t.dashboard.kg}`
                : formatSnapshotSummary(target, t.progress.snapshotSummary)}
            </span>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{t.progress.deleteFailed}</p>}
      </ConfirmDialog>
    </>
  );
}

function HistoryRow({ entry, dateLabel, delta, onDelete }: {
  entry: BodyMeasurement;
  dateLabel: string;
  delta: number | null;
  onDelete: () => void;
}) {
  const t = useT();
  const { formatNumber } = useFormat();
  const [expanded, setExpanded] = useState(false);
  const count = BODY_METRIC_FIELDS.filter((field) => field !== "weight" && entry[field] != null).length;
  const labels = t.progress.bodyMeasurements;
  const cm = (n: number) => `${formatNumber(n)} ${t.progress.cm}`;
  const content = (
    <>
      <span>{dateLabel}</span>
      <span className="text-right font-semibold">
        {entry.weight != null
          ? `${formatNumber(entry.weight)} ${t.dashboard.kg}`
          : t.progress.metricCount(count)}
      </span>
      <span className="text-right text-xs text-muted-foreground group-data-[revealed=true]/swipe:invisible">
        {delta !== null ? `${delta > 0 ? "+" : ""}${formatNumber(delta)} ${t.dashboard.kg}` : "—"}
      </span>
      {count > 0 && (
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-aria-expanded:rotate-180" />
      )}
    </>
  );
  const row = "grid w-full grid-cols-[1fr_auto_28%_1rem] items-center gap-2 px-4 py-3 text-left text-sm tabular-nums max-[380px]:px-3 max-[380px]:text-xs";

  return (
    <SwipeDeleteRow keepStartVisible onDelete={onDelete}>
      {count > 0 ? (
        <button type="button" className={`group ${row}`} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {content}
        </button>
      ) : <div className={row}>{content}</div>}
      {expanded && (
        <dl className="space-y-2 px-4 pb-4 text-xs tabular-nums group-data-[revealed=true]/swipe:hidden">
          {(["chest", "waist"] as const).map((field) => entry[field] != null && (
            <div key={field} className="grid grid-cols-3">
              <dt className="text-muted-foreground">{labels[field].replace(/\s*\(.*\)$/, "")}</dt>
              <dd className="text-right">{cm(entry[field])}</dd>
            </div>
          ))}
          {BODY_BILATERAL_METRIC_GROUPS.map(({ labelKey, left, right }) => (
            (entry[left] != null || entry[right] != null) && (
              <div key={labelKey} className="grid grid-cols-3 gap-1">
                <dt className="text-muted-foreground">{labels[labelKey]}</dt>
                <dd className="text-right">{entry[left] != null && `${t.progress.left} ${cm(entry[left])}`}</dd>
                <dd className="text-right">{entry[right] != null && `${t.progress.right} ${cm(entry[right])}`}</dd>
              </div>
            )
          ))}
        </dl>
      )}
    </SwipeDeleteRow>
  );
}
