import { useEffect } from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { EmptyState } from "@/parts/shared/EmptyState";
import { LabelMono } from "@/parts/shared/LabelMono";
import { ScenarioStrip } from "@/parts/dashboard/ScenarioStrip";
import { ProvenanceStrip } from "@/parts/shared/ProvenanceStrip";
import { KpiRow } from "@/parts/dashboard/KpiRow";
import { SeverityRing } from "@/parts/dashboard/SeverityRing";
import { ActivityChart } from "@/parts/dashboard/ActivityChart";
import { FindingsList } from "@/parts/dashboard/FindingsList";
import { StippleEdge } from "@/parts/dashboard/StippleEdge";

export function Dashboard() {
  const {
    status,
    result,
    selectedFindingId,
    selectFinding,
    findingsBySeverity,
  } = useAnalysis();

  // On mount, ensure default finding is selected
  useEffect(() => {
    if (result && !selectedFindingId && result.findings.length > 0) {
      selectFinding(result.findings[0].id);
    }
  }, [result, selectedFindingId, selectFinding]);

  if (status !== "ready" || !result) {
    return <EmptyState />;
  }

  const { summary } = result;
  const highSeverityCount = summary.severity.high || 0;

  return (
    <div className="relative">
      {/* StippleEdge background */}
      <StippleEdge />

      {/* Main content */}
      <div className="relative z-10">
        {/* Scenario strip */}
        <ScenarioStrip
          scenario={result.scenario}
          fileName={result.fileName}
          totalEvents={summary.totalEvents}
          startTime={summary.startTime}
          endTime={summary.endTime}
          result={result}
        />

        {/* Provenance strip for Stellar */}
        {result.source?.kind === "stellar" && (
          <div className="mx-auto max-w-7xl px-6 mt-4">
            <ProvenanceStrip result={result} />
          </div>
        )}

        {/* KPI Row */}
        <div className="border-b border-hairline animate-fade-up delay-100">
          <div className="mx-auto max-w-7xl px-6">
            <KpiRow
              events={summary.totalEvents}
              flaggedEvents={summary.flaggedEvents}
              highSeverity={highSeverityCount}
              uniqueIps={summary.uniqueIps}
              isStellar={result.source?.kind === "stellar"}
            />
          </div>
        </div>

        {/* Two-column section: Severity Ring + Activity Chart */}
        <div className="mx-auto max-w-7xl px-6 py-10 border-b border-hairline animate-fade-up delay-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Severity Ring (4 cols) */}
            <div className="lg:col-span-4">
              <div className="sticky top-0">
                <LabelMono number={1} text="SEVERITY" />
                <div className="mt-6">
                  <SeverityRing
                    high={summary.severity.high || 0}
                    medium={summary.severity.medium || 0}
                    low={summary.severity.low || 0}
                    total={result.findings.length}
                  />
                </div>
              </div>
            </div>

            {/* Activity Chart (8 cols) */}
            <div className="lg:col-span-8">
              <LabelMono number={2} text="ACTIVITY OVER TIME" />
              <div className="mt-6 min-h-[320px]">
                <ActivityChart data={result.activity} />
              </div>
            </div>
          </div>
        </div>

        {/* Findings List */}
        <FindingsList
          findings={findingsBySeverity}
          selectedFindingId={selectedFindingId}
          onSelectFinding={selectFinding}
          isStellar={result.source?.kind === "stellar"}
          stellarNetwork={
            result.source?.kind === "stellar"
              ? result.source.network
              : undefined
          }
        />

        {/* Footer note */}
        <div className="mx-auto max-w-7xl px-6 py-10">
          <p className="font-mono text-xs text-text-dim">
            {result.source?.kind === "stellar"
              ? "Findings are indicators, not confirmed wrongdoing. On-chain activity is public data."
              : "Findings are indicators, not confirmed attacks."}
          </p>
        </div>
      </div>
    </div>
  );
}
