"use client";

import BodyModel from "react-body-highlighter";
import { Loader2, XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExerciseVideo } from "@/components/exercises/exercise-video";
import { useExerciseDetail } from "@/lib/hooks/use-exercise-library";
import { pickLocalized, pickLocalizedList } from "@/lib/exercises/locale";
import {
  BODY_PART_LABELS,
  LATERALITY_LABELS,
  MUSCLE_LABELS,
  labelFor,
} from "@/lib/exercises/labels";
import {
  toHighlighterData,
  topMuscles,
} from "@/lib/exercises/muscle-map";
import { exerciseUi } from "@/lib/exercises/ui";
import { useT } from "@/lib/i18n/use-t";
import { useLocale } from "@/lib/i18n/locale-context";

interface ExerciseDetailSheetProps {
  exerciseId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExerciseDetailSheet({
  exerciseId,
  open,
  onOpenChange,
}: ExerciseDetailSheetProps) {
  const locale = useLocale();
  const t = useT();
  const ui = exerciseUi[locale];
  const { detail, manifestItem, loading, error } = useExerciseDetail(
    open ? exerciseId : null
  );

  const name = detail
    ? pickLocalized(detail.name, locale)
    : manifestItem
      ? pickLocalized(manifestItem.name, locale)
      : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-0 flex h-dvh max-h-dvh w-full max-w-lg translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0"
      >
        <DialogHeader className="flex shrink-0 flex-row items-center gap-2 border-b px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
          <DialogTitle className="min-w-0 flex-1 text-left text-lg leading-snug">
            {name}
          </DialogTitle>
          <DialogClose
            render={
              <Button variant="ghost" size="icon" className="shrink-0" />
            }
          >
            <XIcon />
            <span className="sr-only">{t.common.close}</span>
          </DialogClose>
        </DialogHeader>

        {loading && (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}

        {error && (
          <p className="flex flex-1 items-center justify-center px-4 text-center text-sm text-muted-foreground">
            {ui.unavailable}
          </p>
        )}

        {detail && !loading && (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="space-y-3 px-4 pt-3">
              <ExerciseVideo
                videoDarkUrl={detail.videoDarkUrl}
                videoLightUrl={detail.videoLightUrl}
                poster={detail.imageUri ?? detail.thumbnail1Uri ?? manifestItem?.thumbnailUri}
                alt={name}
              />

              <div className="flex flex-wrap gap-1.5">
                <Badge className="h-7 rounded-lg bg-action">{labelFor(BODY_PART_LABELS, detail.bodyPart, locale)}</Badge>
                <Badge variant="secondary" className="h-7 rounded-lg bg-muted text-foreground">
                  {labelFor(LATERALITY_LABELS, detail.laterality, locale)}
                </Badge>
              </div>
            </div>

            <Tabs
              defaultValue="overview"
              className="mt-2 px-4"
            >
              <TabsList className="sticky top-0 z-10 grid w-full grid-cols-[auto_auto_auto_auto_auto] justify-stretch gap-0.5 p-1 group-data-horizontal/tabs:h-9">
                {[
                  ["overview", ui.overview],
                  ["instructions", ui.instructions],
                  ["tips", ui.tips],
                  ["mistakes", ui.commonMistakes],
                  ["muscles", ui.muscles],
                ].map(([value, label]) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className="px-0.5 text-xs text-muted-foreground data-active:bg-card data-active:text-brand max-[380px]:text-[11px] max-[340px]:text-[10px] dark:data-active:text-brand"
                  >
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
                <TabsContent value="overview" className="mt-0">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pickLocalized(detail.description, locale)}
                  </p>
                </TabsContent>

                <TabsContent value="instructions" className="mt-0">
                  <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground marker:font-semibold marker:text-brand">
                    {pickLocalizedList(detail.instructions, locale).map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </TabsContent>

                <TabsContent value="tips" className="mt-0">
                  <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground marker:text-brand">
                    {pickLocalizedList(detail.tips, locale).map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </TabsContent>

                <TabsContent value="mistakes" className="mt-0">
                  <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground marker:text-brand">
                    {pickLocalizedList(detail.commonMistakes, locale).map(
                      (mistake, i) => (
                        <li key={i}>{mistake}</li>
                      )
                    )}
                  </ul>
                </TabsContent>

                <TabsContent value="muscles" className="mt-0 space-y-4">
                  <div className="flex justify-center gap-2 rounded-xl border bg-muted/30 p-2">
                    {(["anterior", "posterior"] as const).map((side) => (
                      <BodyModel
                        key={side}
                        type={side}
                        data={toHighlighterData(detail.exerciseMuscles).map(
                          (m) => ({
                            name: m.slug,
                            muscles: [m.slug],
                            frequency: m.intensity,
                          })
                        )}
                        bodyColor="var(--border)"
                        highlightedColors={["#fde68a", "#fb923c", "#f97316", "#ea580c"]}
                        svgStyle={{ width: "110px", height: "auto" }}
                      />
                    ))}
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium">{ui.relativeLoad}</h3>
                    {topMuscles(detail.exerciseMuscles).map((muscle) => (
                      <div key={muscle.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{labelFor(MUSCLE_LABELS, muscle.name, locale)}</span>
                          <span className="text-muted-foreground">
                            {muscle.percent}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${muscle.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
