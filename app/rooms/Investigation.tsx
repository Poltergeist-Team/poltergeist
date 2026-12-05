import { useState, useEffect, useContext } from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { AnalysisContext } from "@/session/AnalysisProvider";
import { EmptyState } from "@/parts/shared/EmptyState";
import { ProvenanceStrip } from "@/parts/shared/ProvenanceStrip";
import { FilterBar } from "@/parts/investigation/FilterBar";
import { GhostGraph } from "@/parts/investigation/GhostGraph";
import { ReplayBar } from "@/parts/investigation/ReplayBar";
import { DetailsPanelFull } from "@/parts/investigation/DetailsPanelFull";
import { FindingsListTab } from "@/parts/investigation/FindingsListTab";
import { ChevronDown } from "lucide-react";

export function Investigation() {
  const { status, result, selectedFindingId, selectFinding } = useAnalysis();
  const ctx = useContext(AnalysisContext);
  const [activeTab, setActiveTab] = useState("graph");
  const [severityFilter, setSeverityFilter] = useState<
    "all" | "high" | "medium" | "low"
  >("all");
  const [ruleFilter, setRuleFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Lock page scrolling on this route
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Auto-open sheet on mobile when a finding is selected
  useEffect(() => {
    if (selectedFindingId) setSheetOpen(true);
  }, [selectedFindingId]);

  // Stop replay on unmount or when result changes
  useEffect(() => {
    return () => {
      if (ctx) {
        ctx.stopReplay();
      }
    };
  }, [ctx, result?.scenario]);

  if (status !== "ready" || !result) {
    return <EmptyState />;
  }

  const selectedFinding =
    result.findings.find((f) => f.id === selectedFindingId) || null;

  return (
    <div
      className="relative"
      style={{
        height: "calc(100svh - var(--topbar-h))",
        display: "grid",
        gridTemplateRows: "48px minmax(0, 1fr) 56px",
        overflow: "hidden",
      }}
    >
      {/* Filter Bar (48px) */}
      <FilterBar
        scenario={result.scenario}
        findings={result.findings}
        activeSeverityFilter={severityFilter}
        onSeverityFilterChange={setSeverityFilter}
        ruleFilter={ruleFilter}
        onRuleFilterChange={setRuleFilter}
        showAll={showAll}
        onShowAllChange={setShowAll}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Provenance strip for Stellar */}
      {result.source?.kind === "stellar" && (
        <div className="px-6 py-3 border-b border-hairline">
          <ProvenanceStrip result={result} />
        </div>
      )}

      {/* Main content row */}
      <div
        className="overflow-hidden relative"
        style={{
          minHeight: 0,
          display: "flex",
          height: "100%",
          pointerEvents: "auto",
        }}
      >
        {/* Left panel: Graph or List */}
        <div
          className="flex-1 min-w-0 border-r border-hairline relative"
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            position: "relative",
            pointerEvents: "auto",
          }}
        >
          {activeTab === "graph" ? (
            <div style={{ position: "absolute", inset: 0 }}>
              <GhostGraph
                findings={result.findings}
                graphNodes={result.graph.nodes}
                graphEdges={result.graph.edges}
                selectedFindingId={selectedFindingId}
                onSelectFinding={selectFinding}
                severityFilter={severityFilter}
                ruleFilter={ruleFilter}
                showAll={showAll}
              />
            </div>
          ) : (
            <FindingsListTab
              findings={result.findings}
              graphNodes={result.graph.nodes}
              selectedFindingId={selectedFindingId}
              onSelectFinding={selectFinding}
              severityFilter={severityFilter}
              ruleFilter={ruleFilter}
              showAll={showAll}
              isStellar={result.source?.kind === "stellar"}
            />
          )}
        </div>

        {/* Desktop right panel (hidden on mobile) */}
        <div
          className="hidden md:block w-96 flex-shrink-0"
          style={{ overflowY: "auto", minHeight: 0, pointerEvents: "auto" }}
          onWheel={(e) => e.stopPropagation()}
        >
          <DetailsPanelFull
            finding={selectedFinding}
            allFindings={result.findings}
            onSelectFinding={selectFinding}
            isStellar={result.source?.kind === "stellar"}
            stellarNetwork={
              result.source?.kind === "stellar"
                ? result.source.network
                : undefined
            }
          />
        </div>

        {/* Mobile bottom sheet backdrop */}
        {sheetOpen && (
          <div
            className="md:hidden fixed inset-0 z-20 bg-black/50"
            onClick={() => setSheetOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Mobile bottom sheet */}
        <div
          className="md:hidden fixed left-0 right-0 bottom-14 z-30 bg-bg border-t border-hairline rounded-t-2xl"
          style={{
            maxHeight: "70svh",
            transform: sheetOpen ? "translateY(0)" : "translateY(100%)",
            transition: "transform 0.35s cubic-bezier(0.2, 0.7, 0.1, 1)",
            overflowY: "auto",
          }}
        >
          {/* Drag handle + close */}
          <div className="sticky top-0 bg-bg border-b border-hairline flex items-center justify-between px-4 py-3">
            <div className="mx-auto w-10 h-1 rounded-full bg-hairline" />
            <button
              onClick={() => setSheetOpen(false)}
              className="ml-auto p-1 hover:bg-glass rounded transition-colors"
              aria-label="Close details"
            >
              <ChevronDown size={16} className="text-text-dim" />
            </button>
          </div>
          <DetailsPanelFull
            finding={selectedFinding}
            allFindings={result.findings}
            onSelectFinding={selectFinding}
            isStellar={result.source?.kind === "stellar"}
            stellarNetwork={
              result.source?.kind === "stellar"
                ? result.source.network
                : undefined
            }
          />
        </div>

        {/* Mobile "tap to open details" pill when a finding is selected */}
        {selectedFinding && !sheetOpen && (
          <button
            className="md:hidden fixed bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full bg-accent px-5 py-2 font-mono text-xs font-medium text-bg shadow-lg animate-slide-in-up"
            onClick={() => setSheetOpen(true)}
          >
            View finding details ↑
          </button>
        )}
      </div>

      {/* Replay Bar (56px, pinned to bottom) */}
      <ReplayBar />
    </div>
  );
}
