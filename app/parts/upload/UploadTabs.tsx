import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Dropzone } from "./Dropzone";
import { StellarAccountInput } from "./StellarAccountInput";

type TabId = "log" | "stellar";

export function UploadTabs() {
  const [activeTab, setActiveTab] = useState<TabId>("log");
  const [reduceMotion, setReduceMotion] = useState(false);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    log: null,
    stellar: null,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: "log", label: "Log file" },
    { id: "stellar", label: "Stellar account" },
  ];

  const handleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex = index === 0 ? tabs.length - 1 : index - 1;
      const prevTab = tabs[prevIndex];
      setActiveTab(prevTab.id);
      tabRefs.current[prevTab.id]?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % tabs.length;
      const nextTab = tabs[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const transitionClass = reduceMotion ? "" : "transition-opacity duration-200";

  return (
    <div>
      {/* Tab List */}
      <div
        role="tablist"
        aria-label="Upload method"
        className="flex gap-1 border-b border-hairline mb-6"
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => (tabRefs.current[tab.id] = el)}
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`px-4 py-3 font-mono text-sm transition-colors ${
                isActive
                  ? "text-text border-b-2 border-accent -mb-px"
                  : "text-text-dim hover:text-text"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div
        role="tabpanel"
        id="panel-log"
        aria-labelledby="tab-log"
        hidden={activeTab !== "log"}
        className={activeTab === "log" ? transitionClass : ""}
        style={{ opacity: activeTab === "log" ? 1 : 0 }}
      >
        {activeTab === "log" && <Dropzone variant="full" />}
      </div>

      <div
        role="tabpanel"
        id="panel-stellar"
        aria-labelledby="tab-stellar"
        hidden={activeTab !== "stellar"}
        className={activeTab === "stellar" ? transitionClass : ""}
        style={{ opacity: activeTab === "stellar" ? 1 : 0 }}
      >
        {activeTab === "stellar" && <StellarAccountInput />}
      </div>
    </div>
  );
}
