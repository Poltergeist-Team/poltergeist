import { useAnalysis } from "@/hooks/useAnalysis";
import { EmptyState } from "@/parts/shared/EmptyState";
import { LabelMono } from "@/parts/shared/LabelMono";
import { ProvenanceStrip } from "@/parts/shared/ProvenanceStrip";

export function Report() {
  const { result } = useAnalysis();

  if (!result) {
    return <EmptyState />;
  }

  const isStellar = result.source?.kind === "stellar";

  return (
    <div className="px-6 py-12 bg-paper text-ink">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <LabelMono number={4} text="REPORT" />
          <p className="mt-4 text-sm text-paper-dim">
            {result.scenario} • {result.fileName || "Demo"}
          </p>
        </div>

        {/* Provenance strip for Stellar */}
        {isStellar && (
          <div className="space-y-4">
            <ProvenanceStrip result={result} />
            <p className="text-sm text-paper-dim italic">
              On-chain activity is public data; patterns are indicators, not
              proof of wrongdoing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
