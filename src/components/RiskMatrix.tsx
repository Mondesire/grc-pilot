import { Fragment } from "react";

import { matrixCellClass } from "@/lib/constants";
import { cn } from "@/lib/utils";

type MatrixRisk = {
  id: string;
  reference: string;
  title: string;
  probability: number;
  impact: number;
  score: number;
};

const PROBABILITIES = [1, 2, 3, 4, 5];
const IMPACTS = [5, 4, 3, 2, 1];

export function RiskMatrix({ risks }: { risks: MatrixRisk[] }) {
  return (
    <div>
      <div className="grid grid-cols-[1.75rem_repeat(5,minmax(0,1fr))] gap-1.5">
        <div />
        {PROBABILITIES.map((probability) => (
          <div key={probability} className="pb-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400">
            P{probability}
          </div>
        ))}

        {IMPACTS.map((impact) => (
          <Fragment key={impact}>
            <div className="flex items-center justify-center text-[10px] font-bold uppercase text-slate-400">
              I{impact}
            </div>
            {PROBABILITIES.map((probability) => {
              const score = probability * impact;
              const cellRisks = risks.filter(
                (risk) => risk.probability === probability && risk.impact === impact,
              );
              const empty = cellRisks.length === 0;
              return (
                <div
                  key={`${probability}-${impact}`}
                  title={
                    empty
                      ? `P${probability} × I${impact} — Aucun risque`
                      : `P${probability} × I${impact} — ${cellRisks.length} risque(s) : ${cellRisks
                          .map((risk) => risk.reference)
                          .join(", ")}`
                  }
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-md text-sm font-bold",
                    matrixCellClass(score, empty),
                  )}
                >
                  {empty ? "·" : cellRisks.length}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-500">
        <span className="font-medium text-slate-400">Impact ↑ / Probabilité →</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-300" /> Faible
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-300" /> Modéré
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-400" /> Élevé
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Critique
        </span>
      </div>
    </div>
  );
}
