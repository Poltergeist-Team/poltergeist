import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAnalysis } from "@/hooks/useAnalysis";
import { scrollToId } from "@/hooks/useSmoothScroll";
import { HeroVisual } from "@/parts/frame/HeroVisual";
import { Wordmark } from "@/parts/frame/Wordmark";
import { GITHUB_URL, STELLAR_REPO_URL } from "@/links";
import { UploadTabs } from "@/parts/upload/UploadTabs";
import { DemoScenarioCard } from "@/parts/upload/DemoScenarioCard";
import { SchemaDrawer } from "@/parts/shared/SchemaDrawer";
import { ErrorCard } from "@/parts/shared/ErrorCard";
import { SummoningOverlay } from "@/parts/upload/SummoningOverlay";
import { LabelMono } from "@/parts/shared/LabelMono";
import { SeverityBadge } from "@/parts/shared/SeverityBadge";
import {
  ArrowRight,
  Radar,
  KeyRound,
  ArrowUpRight,
  Activity,
  Moon,
  FileText,
  Play,
  Github,
  Zap,
  Droplet,
  Share2,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import type React from "react";

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-7xl px-6">{children}</div>;
}

export function Landing() {
  const { result, status, error, runDemo, retry } = useAnalysis();
  const navigate = useNavigate();
  const [showSchemaDrawer, setShowSchemaDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState<"graph" | "list">("graph");
  const uploadRef = useRef<HTMLDivElement>(null);

  const scrollToUpload = () => {
    scrollToId("upload");
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveTab("list");
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveTab("graph");
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      <SummoningOverlay />

      {/* Hero Section */}
      <section
        className="relative overflow-hidden position-relative"
        style={
          {
            height: "calc(100vh - var(--topbar-h))",
            minHeight: "560px",
          } as React.CSSProperties
        }
      >
        <style>{`
          :root {
            --topbar-h: 64px;
          }
          @supports (height: 100svh) {
            section {
              height: calc(100svh - var(--topbar-h));
            }
          }
          @media (max-width: 1023px) {
            section {
              height: auto;
              min-height: calc(100svh - var(--topbar-h));
            }
          }
          /* Responsive scale if hero width <680px */
          @media (max-width: 679px) {
            section > div:first-child > div {
              transform: scale(0.88);
              transform-origin: top left;
            }
          }
          /* Hide annotation if hero width <600px */
          @media (max-width: 599px) {
            section .annotation-leader {
              display: none;
            }
          }
        `}</style>

        <div className="absolute inset-0 z-0">
          <HeroVisual />
        </div>

        <Container>
          <div
            className="relative z-10"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr",
              gap: "2.5rem",
              paddingTop: "12%",
            }}
          >
            {/* Hero text and buttons */}
            <div style={{ maxHeight: "48%", overflow: "visible" }}>
              <h1
                className="font-display leading-[1.02] tracking-tighter animate-fade-up"
                style={{ fontSize: "clamp(44px, 7vw, 104px)" }}
              >
                <div className="text-text-ghost">Something is moving</div>
                <div className="italic text-text">through your network.</div>
              </h1>

              <p className="mt-6 font-mono text-sm text-text-dim animate-fade-up delay-200">
                Upload a log. We'll show you what's haunting it.
              </p>

              <div className="mt-8 flex flex-wrap gap-3 animate-fade-up delay-300">
                <button
                  onClick={scrollToUpload}
                  style={{ height: "44px" }}
                  className="rounded-full bg-text px-6 font-mono text-sm font-medium text-bg transition-opacity hover:opacity-90 flex items-center gap-2"
                >
                  Analyse a log <ArrowRight size={14} />
                </button>
                <button
                  onClick={() => runDemo("port_scan")}
                  disabled={status === "loading"}
                  style={{ height: "44px" }}
                  className="hairline rounded-full border bg-transparent px-6 font-mono text-sm font-medium text-text transition-colors hover:bg-glass disabled:opacity-50 flex items-center gap-2"
                >
                  ▶ Watch it haunt
                </button>
              </div>

              {/* Glass cards and annotation - positioned by percentages */}
              <div
                className="hidden lg:block absolute inset-0 pointer-events-none"
                style={{
                  width: "100%",
                  height: "100%",
                }}
              >
                {/* Card 1 - PORT SCAN at left 0%, top 66%, tilt -4deg */}
                <div
                  className="absolute w-[260px] hairline rounded-[20px] bg-glass p-5 border backdrop-blur-sm pointer-events-auto"
                  style={{
                    transform: "rotate(-4deg)",
                    left: "4%",
                    top: "115%",
                    fontSize: "clamp(12px, 1vw, 14px)",
                  }}
                >
                  <div className="font-mono text-xs text-text-dim">
                    PORT SCAN*
                  </div>
                  <div className="font-mono text-text mt-1">
                    10 suspicious IPs
                  </div>
                </div>

                {/* Card 2 - BRUTE FORCE at right 22%, top 52%, tilt +3deg */}
                <div
                  className="absolute w-[260px] hairline rounded-[20px] bg-glass p-5 border backdrop-blur-sm pointer-events-auto animate-fade-up delay-500"
                  style={{
                    transform: "rotate(3deg)",
                    right: "24%",
                    top: "64%",
                    fontSize: "clamp(12px, 1vw, 14px)",
                  }}
                >
                  <div className="font-mono text-xs text-text-dim">
                    BRUTE FORCE*
                  </div>
                  <div className="font-mono text-text mt-1">
                    847 failed attempts
                  </div>
                </div>

                {/* Card 3 - DATA EXFILTRATION at right 0%, top 72%, tilt +2deg */}
                <div
                  className="absolute w-[260px] hairline rounded-[20px] bg-glass p-5 border backdrop-blur-sm pointer-events-auto animate-fade-up delay-600"
                  style={{
                    transform: "rotate(2deg)",
                    right: "0%",
                    top: "110%",
                    fontSize: "clamp(12px, 1vw, 14px)",
                  }}
                >
                  <div className="font-mono text-xs text-text-dim">
                    DATA EXFILTRATION*
                  </div>
                  <div className="font-mono text-text mt-1">
                    8.7 GB left the network
                  </div>
                </div>

                {/* Annotation - left 34%, top 74% */}
                <div
                  className="absolute pointer-events-none annotation-leader"
                  style={{ left: "45%", top: "125%" }}
                >
                  <svg
                    className="absolute w-24 h-16 -left-12 -top-8"
                    viewBox="0 0 96 64"
                  >
                    <line
                      x1="96"
                      y1="0"
                      x2="10"
                      y2="32"
                      stroke="currentColor"
                      strokeWidth="1"
                      className="text-accent"
                    />
                  </svg>
                  <div className="font-mono text-xs text-accent whitespace-nowrap">
                    10.0.0.5 · PORT_SCAN* · 412/100
                  </div>
                </div>
              </div>
            </div>

            {/* Badge - positioned top 10%, right 0% on desktop */}
            <div
              className="hidden lg:block absolute"
              style={{
                top: "10%",
                right: "0%",
                width: "160px",
                height: "160px",
                pointerEvents: "auto",
              }}
            >
              <div
                className="relative p-4 w-full h-full"
                style={{
                  pointerEvents: "auto",
                }}
              >
                <svg
                  viewBox="0 0 160 160"
                  className="w-full h-full"
                  xmlns="http://www.w3.org/2000/svg"
                  overflow="visible"
                >
                  <g
                    className="badge-spin"
                    style={{
                      animation: "badgeRotate 40s linear infinite",
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    }}
                  >
                    <defs>
                      <path
                        id="circlePath"
                        d="M 80, 80 m -60, 0 a 60,60 0 1,1 120,0 a 60,60 0 1,1 -120,0"
                        fill="none"
                      />
                    </defs>
                    <text
                      className="fill-text-dim font-mono uppercase"
                      style={{
                        fontSize: "10px",
                        letterSpacing: "0.14em",
                      }}
                      {...({
                        textLength: "370",
                        lengthAdjust: "spacing",
                      } as React.SVGProps<SVGTextElement>)}
                    >
                      <textPath
                        href="#circlePath"
                        startOffset="0%"
                        textAnchor="start"
                      >
                        FIND THE GHOST • IN YOUR NETWORK •
                      </textPath>
                    </text>
                  </g>

                  <circle
                    cx="80"
                    cy="80"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    className="text-hairline"
                  />

                  <path
                    d="M 80 62 L 83 74 L 95 77 L 83 80 L 86 92 L 80 84 L 74 92 L 77 80 L 65 77 L 77 74 Z"
                    fill="currentColor"
                    className="text-accent"
                  />
                </svg>
                <style>{`@keyframes badgeRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { .badge-spin { animation: none !important; } }`}</style>
              </div>
            </div>

            {/* Mobile stacked cards <768px */}
            <div className="md:hidden mt-20 space-y-3 w-full px-6">
              {[
                { label: "PORT SCAN*", value: "10 suspicious IPs" },
                { label: "BRUTE FORCE*", value: "847 failed attempts" },
                {
                  label: "DATA EXFILTRATION*",
                  value: "8.7 GB left the network",
                },
              ].map((card, i) => (
                <div
                  key={i}
                  className="w-full hairline rounded-[20px] bg-glass p-5 border backdrop-blur-sm"
                >
                  <div className="font-mono text-xs text-text-dim">
                    {card.label}
                  </div>
                  <div className="font-mono text-text mt-1">{card.value}</div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Upload Section */}
      <section
        id="upload"
        className="border-t border-hairline bg-bg px-6 py-20 md:py-24"
        style={{ scrollMarginTop: "calc(var(--topbar-h, 64px) + 16px)" }}
      >
        <Container>
          <div className="mb-8">
            <LabelMono number={1} text="SUMMON A LOG" />
            <h2
              className="mt-4 font-display text-text-ghost"
              style={{
                fontSize: "clamp(36px, 4.5vw, 64px)",
                lineHeight: "1.05",
              }}
            >
              Drop a log.{" "}
              <span className="italic text-text">Wake the network.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Upload tabs - columns 1-8 */}
            <div className="lg:col-span-8">
              <div className="bg-glass p-8 md:p-12 min-h-80">
                <UploadTabs />
              </div>
              {error && status === "error" && (
                <div className="mt-4">
                  <ErrorCard
                    error={error}
                    onRetry={retry}
                    onViewSchema={() => setShowSchemaDrawer(true)}
                  />
                </div>
              )}
            </div>

            {/* Demo cards - columns 9-12 */}
            <div className="lg:col-span-4 space-y-4">
              <div className="font-mono text-xs text-text-dim uppercase tracking-widest">
                OR SUMMON A DEMO*
              </div>
              <div className="grid grid-cols-1 gap-4">
                <DemoScenarioCard name="port_scan" />
                <DemoScenarioCard name="brute_force" />
                <DemoScenarioCard name="data_exfiltration" />
                <DemoScenarioCard name="stellar_demo" />
              </div>
            </div>
          </div>

          {result && (
            <div className="mt-6 hairline rounded-lg bg-glass p-4 border">
              <div className="flex items-center gap-2 font-mono text-sm text-text">
                <div>✓ Analysis loaded: {result.scenario}</div>
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() => navigate("/dashboard")}
                    className="text-accent hover:underline"
                  >
                    Open dashboard →
                  </button>
                  <button
                    onClick={() => navigate("/")}
                    className="text-text-dim hover:text-text"
                  >
                    Start over
                  </button>
                </div>
              </div>
            </div>
          )}
        </Container>
      </section>

      {/* How It Works */}
      <section className="border-t border-hairline bg-bg py-20 md:py-24 flex flex-col justify-center">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-12 items-center">
            <div className="lg:col-span-5">
              <LabelMono number={2} text="HOW IT WORKS" />
              <h2
                className="mt-4 font-display text-text-ghost"
                style={{
                  fontSize: "clamp(36px, 4.5vw, 64px)",
                  lineHeight: "1.05",
                }}
              >
                From logs to <span className="italic text-text">answers</span>,
                in moments.
              </h2>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {[
                  {
                    number: "01",
                    title: "Upload",
                    desc: "Drop a .csv or .json log, or load a demo.",
                  },
                  {
                    number: "02",
                    title: "Investigate",
                    desc: "Rules flag suspicious patterns and the graph shows who talked to whom.",
                  },
                  {
                    number: "03",
                    title: "Report",
                    desc: "Export a plain-language incident report with the evidence.",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`hairline rounded-sm border bg-glass p-5 hover:border-accent/20 transition-all flex flex-col animate-fade-up`}
                    style={{ animationDelay: `${i * 120}ms` }}
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <span className="font-mono text-sm font-medium text-text">
                        {item.number}.
                      </span>
                      <div className="flex-1 h-px bg-hairline" />
                    </div>

                    {/* SVG illustrations */}
                    <div className="mb-4 h-[88px] w-full flex items-center justify-center">
                      {item.number === "01" && (
                        <svg
                          viewBox="0 0 120 120"
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-24 h-24"
                        >
                          <rect
                            x="20"
                            y="20"
                            width="80"
                            height="80"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="40"
                            x2="90"
                            y2="40"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="55"
                            x2="90"
                            y2="55"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="70"
                            x2="90"
                            y2="70"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="85"
                            x2="90"
                            y2="85"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <polygon
                            points="60,30 70,45 50,45"
                            fill="currentColor"
                            className="text-accent"
                          />
                        </svg>
                      )}

                      {item.number === "02" && (
                        <svg
                          viewBox="0 0 120 120"
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-24 h-24"
                        >
                          <circle
                            cx="30"
                            cy="40"
                            r="4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <circle
                            cx="90"
                            cy="40"
                            r="4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <circle
                            cx="30"
                            cy="80"
                            r="4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <circle
                            cx="90"
                            cy="80"
                            r="4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            className="text-accent"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="4"
                            fill="currentColor"
                            className="text-accent"
                          />
                          <line
                            x1="30"
                            y1="40"
                            x2="60"
                            y2="60"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="90"
                            y1="40"
                            x2="60"
                            y2="60"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="80"
                            x2="60"
                            y2="60"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="90"
                            y1="80"
                            x2="60"
                            y2="60"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                        </svg>
                      )}

                      {item.number === "03" && (
                        <svg
                          viewBox="0 0 120 120"
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-24 h-24"
                        >
                          <rect
                            x="20"
                            y="20"
                            width="80"
                            height="80"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="35"
                            x2="90"
                            y2="35"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="50"
                            x2="85"
                            y2="50"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="62"
                            x2="85"
                            y2="62"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <line
                            x1="30"
                            y1="74"
                            x2="85"
                            y2="74"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-hairline"
                          />
                          <circle
                            cx="80"
                            cy="70"
                            r="12"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="text-accent"
                          />
                        </svg>
                      )}
                    </div>

                    <h3
                      className="font-display text-text"
                      style={{ fontSize: "26px" }}
                    >
                      {item.title}
                    </h3>
                    <p className="text-sm text-text-dim mt-2">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Detection Capabilities */}
      <section className="border-t border-hairline bg-bg py-20 md:py-24 flex flex-col justify-center">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-12 items-center">
            <div className="lg:col-span-5">
              <LabelMono number={3} text="DETECTION" />
              <h2
                className="mt-4 font-display text-text-ghost"
                style={{
                  fontSize: "clamp(36px, 4.5vw, 64px)",
                  lineHeight: "1.05",
                }}
              >
                Spot what others <span className="italic text-text">miss.</span>
              </h2>
            </div>

            <div className="lg:col-span-7">
              <div className="grid sm:grid-cols-2 gap-px bg-hairline rounded-sm overflow-hidden border border-hairline">
                {[
                  {
                    icon: Radar,
                    title: "Port scan detection",
                    desc: "One source touching many ports in a short window.",
                    tag: "RULE · PORT_SCAN",
                  },
                  {
                    icon: KeyRound,
                    title: "Brute-force login detection",
                    desc: "Repeated failed logins against a single service.",
                    tag: "RULE · BRUTE_FORCE",
                  },
                  {
                    icon: ArrowUpRight,
                    title: "Large outbound transfer detection",
                    desc: "Unusually large data leaving for an external address.",
                    tag: "RULE · DATA_EXFILTRATION",
                  },
                  {
                    icon: Activity,
                    title: "Connection burst detection",
                    desc: "Sudden spikes in connection volume from one host.",
                    tag: "RULE · CONNECTION_BURST",
                  },
                  {
                    icon: Moon,
                    title: "Unusual-hour activity",
                    desc: "Activity at times outside the normal pattern.",
                    tag: "RULE · UNUSUAL_HOUR",
                  },
                  {
                    icon: FileText,
                    title: "Forensic reporting",
                    desc: "Findings, evidence and a printable summary.",
                    tag: "OUTPUT · REPORT",
                  },
                ].map((item, i) => (
                  <div key={i} className="group flex flex-col gap-3 p-6 bg-bg">
                    <div className="flex items-start gap-4">
                      <div className="hairline rounded-sm border bg-transparent p-2 flex-shrink-0 group-hover:border-accent transition-colors">
                        <item.icon size={20} className="text-accent" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-sans text-[15px] text-text font-medium">
                          {item.title}
                        </h3>
                        <p className="text-[13px] text-text-dim mt-1 leading-normal">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-text-dim mt-auto">
                      {item.tag}*
                    </span>
                  </div>
                ))}
              </div>

              {/* ON STELLAR Section */}
              <div className="mt-8">
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-text-dim mb-4">
                  ON STELLAR
                </div>
                <div className="grid sm:grid-cols-2 gap-px bg-hairline rounded-sm overflow-hidden border border-hairline">
                  {[
                    {
                      icon: Zap,
                      title: "Payment burst",
                      desc: "Rapid sequence of payments in a short timeframe.",
                    },
                    {
                      icon: Droplet,
                      title: "Possible dusting",
                      desc: "Multiple tiny incoming payments from same source.",
                    },
                    {
                      icon: Share2,
                      title: "Account fan-out",
                      desc: "Single account distributing to many destinations.",
                    },
                    {
                      icon: RefreshCw,
                      title: "Round-trip payments",
                      desc: "Funds sent and returned with similar amounts.",
                    },
                    {
                      icon: TrendingUp,
                      title: "Unusually large transfer",
                      desc: "Payment significantly above typical amounts.",
                    },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="group flex flex-col gap-3 p-6 bg-bg"
                    >
                      <div className="flex items-start gap-4">
                        <div className="hairline rounded-sm border bg-transparent p-2 flex-shrink-0 group-hover:border-accent transition-colors">
                          <item.icon size={20} className="text-accent" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-sans text-[15px] text-text font-medium">
                            {item.title}
                          </h3>
                          <p className="text-[13px] text-text-dim mt-1 leading-normal">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Investigation Preview */}
      <section className="border-t border-hairline bg-bg py-20 md:py-24">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-12 items-center">
            <div className="lg:col-span-5">
              <LabelMono number={4} text="INVESTIGATION" />
              <h2
                className="mt-4 font-display text-text-ghost"
                style={{
                  fontSize: "clamp(36px, 4.5vw, 64px)",
                  lineHeight: "1.05",
                }}
              >
                Visualise. <span className="italic text-text">Understand.</span>
              </h2>
              <p className="mt-4 text-sm text-text-dim max-w-prose">
                Explore network activity with an interactive graph. Select nodes
                to see evidence.
              </p>
              <button
                onClick={() => runDemo("port_scan")}
                className="mt-6 font-mono text-sm text-accent hover:underline"
              >
                See an example →
              </button>
            </div>

            <div className="lg:col-span-7">
              <style>{`
                @media (max-width: 1023px) {
                  .investigation-container {
                    min-height: 500px;
                  }
                }
                @media (max-width: 767px) {
                  .investigation-container {
                    min-height: 600px;
                  }
                  .investigation-graph-area {
                    min-height: 320px !important;
                  }
                  .investigation-details-panel {
                    display: none;
                  }
                }
              `}</style>
              <div
                className="hairline rounded-sm border bg-glass backdrop-blur-sm overflow-hidden flex flex-col investigation-container"
                style={{ minHeight: "440px" }}
              >
                {/* TOP BAR */}
                <div className="flex items-center justify-between px-4 h-10 border-b border-hairline flex-shrink-0">
                  <span className="font-mono text-xs uppercase tracking-widest text-text-dim">
                    INVESTIGATION · PORT_SCAN*
                  </span>
                  <div
                    role="tablist"
                    aria-label="Investigation view"
                    className="flex items-center gap-1"
                  >
                    <button
                      role="tab"
                      id="tab-graph"
                      aria-selected={activeTab === "graph"}
                      aria-controls="tabpanel-graph"
                      tabIndex={activeTab === "graph" ? 0 : -1}
                      onClick={() => setActiveTab("graph")}
                      onKeyDown={handleTabKeyDown}
                      className={`font-mono text-xs px-1 pb-0.5 transition-colors ${
                        activeTab === "graph"
                          ? "text-text border-b-[1px] border-accent"
                          : "text-text-dim hover:text-text"
                      }`}
                    >
                      Graph
                    </button>
                    <span className="text-text-dim" aria-hidden="true">
                      |
                    </span>
                    <button
                      role="tab"
                      id="tab-list"
                      aria-selected={activeTab === "list"}
                      aria-controls="tabpanel-list"
                      tabIndex={activeTab === "list" ? 0 : -1}
                      onClick={() => setActiveTab("list")}
                      onKeyDown={handleTabKeyDown}
                      className={`font-mono text-xs px-1 pb-0.5 transition-colors ${
                        activeTab === "list"
                          ? "text-text border-b-[1px] border-accent"
                          : "text-text-dim hover:text-text"
                      }`}
                    >
                      List
                    </button>
                  </div>
                </div>

                {/* MAIN AREA */}
                <div className="flex-1 flex flex-col md:flex-row gap-0 overflow-hidden">
                  {/* GRAPH AREA */}
                  <div
                    id="tabpanel-graph"
                    aria-labelledby="tab-graph"
                    role="tabpanel"
                    aria-label="Preview of the investigation graph"
                    className={`flex-1 md:w-[62%] relative min-width-0 min-h-[360px] transition-opacity duration-200 investigation-graph-area ${
                      activeTab === "graph"
                        ? "opacity-100"
                        : "opacity-0 pointer-events-none"
                    }`}
                    style={{ flex: "1 1 0", minWidth: "0" }}
                  >
                    <svg
                      viewBox="0 0 640 400"
                      className="w-full h-full"
                      xmlns="http://www.w3.org/2000/svg"
                      preserveAspectRatio="xMidYMid meet"
                      aria-hidden="true"
                    >
                      {/* Radar rings centred on (330, 200) */}
                      <circle
                        cx="330"
                        cy="200"
                        r="60"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-hairline"
                        opacity="0.3"
                      />
                      <circle
                        cx="330"
                        cy="200"
                        r="110"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-hairline"
                        opacity="0.3"
                      />
                      <circle
                        cx="330"
                        cy="200"
                        r="160"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-hairline"
                        opacity="0.3"
                      />
                      <circle
                        cx="330"
                        cy="200"
                        r="210"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-hairline"
                        opacity="0.3"
                      />

                      {/* Normal nodes r=4 */}
                      {[
                        { x: 90, y: 70 },
                        { x: 170, y: 320 },
                        { x: 250, y: 60 },
                        { x: 120, y: 200 },
                        { x: 470, y: 90 },
                        { x: 540, y: 170 },
                        { x: 560, y: 300 },
                        { x: 430, y: 330 },
                        { x: 300, y: 350 },
                        { x: 200, y: 130 },
                      ].map((node, i) => (
                        <circle
                          key={`normal-${i}`}
                          cx={node.x}
                          cy={node.y}
                          r="4"
                          fill="currentColor"
                          className="text-text-dim"
                        />
                      ))}

                      {/* Ghost nodes at 30% opacity */}
                      {[
                        { x: 600, y: 60 },
                        { x: 60, y: 330 },
                      ].map((node, i) => (
                        <circle
                          key={`ghost-${i}`}
                          cx={node.x}
                          cy={node.y}
                          r="4"
                          fill="currentColor"
                          className="text-text-dim"
                          opacity="0.3"
                        />
                      ))}

                      {/* Grey hairline edges */}
                      {[
                        { x1: 90, y1: 70, x2: 250, y2: 60 },
                        { x1: 250, y1: 60, x2: 330, y2: 200 },
                        { x1: 120, y1: 200, x2: 330, y2: 200 },
                        { x1: 170, y1: 320, x2: 300, y2: 350 },
                        { x1: 300, y1: 350, x2: 330, y2: 200 },
                        { x1: 470, y1: 90, x2: 540, y2: 170 },
                        { x1: 540, y1: 170, x2: 560, y2: 300 },
                        { x1: 200, y1: 130, x2: 90, y2: 70 },
                      ].map((edge, i) => (
                        <line
                          key={`edge-${i}`}
                          x1={edge.x1}
                          y1={edge.y1}
                          x2={edge.x2}
                          y2={edge.y2}
                          stroke="currentColor"
                          strokeWidth="1"
                          className="text-hairline"
                        />
                      ))}

                      {/* Orange dashed edges from flagged (330, 200) */}
                      {[
                        { x2: 470, y2: 90, delay: 0 },
                        { x2: 560, y2: 300, delay: 2 },
                        { x2: 430, y2: 330, delay: 4 },
                      ].map((edge, i) => (
                        <line
                          key={`dashed-${i}`}
                          x1="330"
                          y1="200"
                          x2={edge.x2}
                          y2={edge.y2}
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          className="text-accent flagged-edge"
                          opacity="0"
                          style={{
                            animation: `fadeInEdge 10s ease-in-out ${edge.delay}s infinite`,
                          }}
                        />
                      ))}

                      {/* Flagged node at (330, 200) */}
                      {/* Pulsing halo r=40 */}
                      <circle
                        cx="330"
                        cy="200"
                        r="40"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        className="text-accent halo"
                        opacity="0.2"
                        style={{
                          animation: "pulseHalo 6s ease-in-out infinite",
                        }}
                      />
                      {/* Dotted halftone disc r=18 */}
                      <circle
                        cx="330"
                        cy="200"
                        r="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                        className="text-accent"
                        opacity="0.6"
                      />
                      {/* Thin ring r=26 */}
                      <circle
                        cx="330"
                        cy="200"
                        r="26"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.5"
                        className="text-accent"
                        opacity="0.4"
                      />
                      {/* Orange core r=6 */}
                      <circle
                        cx="330"
                        cy="200"
                        r="6"
                        fill="currentColor"
                        className="text-accent"
                      />

                      {/* Legend ONE line nowrap, mono 10px top-left 12px inset */}
                      <text
                        x="12"
                        y="28"
                        className="font-mono fill-text-dim"
                        fontSize="10"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {/* Using Unicode circles for legend, inline SVG dots alternative would be: */}
                        ○ normal ● flagged
                      </text>
                    </svg>

                    {/* HTML Annotation positioned by percentage at left:51.5% top:50% */}
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: "51.5%",
                        top: "50%",
                        transform: "translate(0, -50%)",
                      }}
                    >
                      {/* Orange dot */}
                      <div
                        className="absolute w-1.5 h-1.5 rounded-full bg-accent"
                        style={{ left: "-3px", top: "-3px" }}
                      />

                      {/* 40px hairline leader going up-right */}
                      <svg
                        width="40"
                        height="40"
                        viewBox="0 0 40 40"
                        style={{
                          position: "absolute",
                          left: "-20px",
                          top: "-20px",
                        }}
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="20"
                          x2="40"
                          y2="0"
                          stroke="currentColor"
                          strokeWidth="0.5"
                          className="text-hairline"
                        />
                      </svg>

                      {/* Caption "10.0.0.5 · PORT_SCAN* · 412/100" mono 11px */}
                      <span
                        className="absolute font-mono text-[11px] text-text-dim whitespace-nowrap"
                        style={{ left: "24px", top: "-14px" }}
                      >
                        10.0.0.5 · PORT_SCAN* · 412/100
                      </span>
                    </div>
                  </div>

                  {/* LIST AREA */}
                  <div
                    id="tabpanel-list"
                    aria-labelledby="tab-list"
                    role="tabpanel"
                    className={`flex-1 md:w-[62%] relative overflow-y-auto transition-opacity duration-200 ${
                      activeTab === "list"
                        ? "opacity-100"
                        : "opacity-0 pointer-events-none"
                    }`}
                  >
                    <div className="p-5">
                      <div
                        className="grid gap-px bg-hairline"
                        style={{
                          gridTemplateColumns:
                            "104px minmax(0, 1.6fr) 112px 120px",
                          columnGap: "16px",
                          alignItems: "center",
                        }}
                      >
                        {/* Header row */}
                        {["SEVERITY", "RULE", "IP", "OBS / LIMIT"].map(
                          (label) => (
                            <div
                              key={label}
                              className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-dim py-3 bg-bg"
                            >
                              {label}
                            </div>
                          ),
                        )}

                        {/* Row 1: HIGH – highlighted */}
                        {[
                          <SeverityBadge key="sev1" severity="high" />,
                          "Possible port scan",
                          "10.0.0.5",
                          "412 / 100",
                        ].map((cell, i) => (
                          <div
                            key={`row1-${i}`}
                            className={`font-mono text-[13px] py-3 bg-bg ${
                              i === 0
                                ? ""
                                : "text-text whitespace-nowrap overflow-hidden text-overflow-ellipsis"
                            } ${i === 0 ? "border-l-2 border-l-accent bg-glass/40" : ""}`}
                          >
                            {cell}
                          </div>
                        ))}

                        {/* Row 2: MED */}
                        {[
                          <SeverityBadge key="sev2" severity="medium" />,
                          "Connection burst",
                          "10.0.0.9",
                          "86 / 60",
                        ].map((cell, i) => (
                          <div
                            key={`row2-${i}`}
                            className={`font-mono text-[13px] py-3 bg-bg text-text ${
                              i !== 0
                                ? "whitespace-nowrap overflow-hidden text-overflow-ellipsis"
                                : ""
                            }`}
                          >
                            {cell}
                          </div>
                        ))}

                        {/* Row 3: LOW */}
                        {[
                          <SeverityBadge key="sev3" severity="low" />,
                          "Unusual hour access",
                          "10.0.0.14",
                          "3 / 2",
                        ].map((cell, i) => (
                          <div
                            key={`row3-${i}`}
                            className={`font-mono text-[13px] py-3 bg-bg text-text ${
                              i !== 0
                                ? "whitespace-nowrap overflow-hidden text-overflow-ellipsis"
                                : ""
                            }`}
                          >
                            {cell}
                          </div>
                        ))}
                      </div>

                      <div className="mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-text-dim">
                        SAME FINDINGS, LIST VIEW*
                      </div>
                    </div>
                  </div>

                  {/* DETAILS PANEL */}
                  <div
                    className="hidden md:flex md:w-[38%] flex-col border-l border-hairline overflow-y-auto investigation-details-panel"
                    style={{ minWidth: "300px", padding: "20px" }}
                  >
                    <div className="flex flex-col h-full space-y-0">
                      {/* Severity badge */}
                      <div>
                        <SeverityBadge severity="high" />
                      </div>

                      {/* 12px gap */}
                      <div style={{ height: "12px" }} />

                      {/* Title - Instrument Serif italic 24px */}
                      <h3
                        className="font-display italic text-text"
                        style={{ fontSize: "24px", lineHeight: "1.2" }}
                      >
                        Possible port scan
                      </h3>

                      {/* 16px gap */}
                      <div style={{ height: "16px" }} />

                      {/* Hairline */}
                      <div className="border-t border-hairline" />

                      {/* 16px gap */}
                      <div style={{ height: "16px" }} />

                      {/* 2x2 mono data grid */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="font-mono text-[10px] text-text-dim">
                            IP
                          </div>
                          <div className="font-mono text-[13px] text-text mt-1">
                            10.0.0.5
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] text-text-dim">
                            OBSERVED
                          </div>
                          <div className="font-mono text-[13px] text-text mt-1">
                            412
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] text-text-dim">
                            THRESHOLD
                          </div>
                          <div className="font-mono text-[13px] text-text mt-1">
                            100
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] text-text-dim">
                            WINDOW
                          </div>
                          <div className="font-mono text-[13px] text-text mt-1">
                            02:14–02:19
                          </div>
                        </div>
                      </div>

                      {/* 20px gap */}
                      <div style={{ height: "20px" }} />

                      {/* THE STORY* label */}
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
                        THE STORY*
                      </div>

                      {/* 8px gap */}
                      <div style={{ height: "8px" }} />

                      {/* Quote with proper curly quotes */}
                      <p
                        className="font-display italic text-text"
                        style={{
                          fontSize: "18px",
                          letterSpacing: "0",
                          lineHeight: "1.45",
                        }}
                      >
                        "At 02:14, 10.0.0.5 began knocking on 412 doors in five
                        minutes…"
                      </p>

                      {/* 12px gap */}
                      <div style={{ height: "12px" }} />

                      {/* GENERATED FROM THE EVIDENCE* */}
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
                        GENERATED FROM THE EVIDENCE*
                      </div>

                      {/* margin-top: auto pushes activity to bottom */}
                      <div style={{ marginTop: "auto" }} />

                      {/* ACTIVITY sparkline */}
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim mb-2">
                          ACTIVITY*
                        </div>
                        <svg
                          viewBox="0 0 100 56"
                          className="w-full"
                          style={{ height: "56px" }}
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          {/* Faint orange area under line */}
                          <polyline
                            points="0,50 10,48 20,46 30,41 40,34 50,36 60,44 70,48 80,50 90,52 100,54"
                            fill="currentColor"
                            fillOpacity="0.1"
                            className="text-accent"
                          />
                          {/* 1px orange line */}
                          <polyline
                            points="0,50 10,48 20,46 30,41 40,34 50,36 60,44 70,48 80,50 90,52 100,54"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1"
                            className="text-accent"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* REPLAY BAR */}
                <div className="flex items-center gap-3 px-4 h-14 border-t border-hairline flex-shrink-0 bg-glass/50">
                  <button
                    tabIndex={-1}
                    aria-hidden="true"
                    className="text-text-dim hover:text-text transition-colors pointer-events-none"
                  >
                    <Play size={14} />
                  </button>
                  <span className="font-mono text-xs text-text-dim">1x</span>
                  <span className="font-mono text-sm text-text">02:14:07</span>
                  <div className="flex-1 relative h-px bg-hairline group">
                    {/* Ticks */}
                    <div className="absolute top-1/2 -translate-y-1/2 left-[20%] w-px h-3 bg-accent" />
                    <div className="absolute top-1/2 -translate-y-1/2 left-[35%] w-px h-3 bg-accent" />
                    <div className="absolute top-1/2 -translate-y-1/2 left-[50%] w-px h-3 bg-accent" />
                    <div className="absolute top-1/2 -translate-y-1/2 left-[65%] w-px h-3 bg-accent" />
                    {/* Playhead */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent playhead"
                      style={{
                        animation: "movePlayhead 10s ease-in-out infinite",
                      }}
                    />
                  </div>
                  <span className="font-mono text-xs text-text-dim">
                    02:31:00
                  </span>
                </div>

                <style>{`
                  @keyframes pulseHalo {
                    0%, 100% {
                      r: 10px;
                      opacity: 0.2;
                    }
                    50% {
                      r: 18px;
                      opacity: 0;
                    }
                  }
                  @keyframes movePlayhead {
                    0%, 100% {
                      left: 0%;
                    }
                    50% {
                      left: 40%;
                    }
                  }
                  @keyframes fadeInEdge {
                    0%, 100% {
                      opacity: 0;
                    }
                    40%, 60% {
                      opacity: 1;
                    }
                  }
                  @media (prefers-reduced-motion: reduce) {
                    .halo,
                    .playhead {
                      animation: none !important;
                    }
                    .flagged-edge {
                      animation: none !important;
                      opacity: 1 !important;
                    }
                  }
                `}</style>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Built for Deeper Investigations */}
      <section className="border-t border-hairline bg-bg py-20 md:py-24 flex flex-col justify-center">
        <Container>
          <div className="text-center">
            <h2
              className="font-display text-text-ghost mx-auto"
              style={{
                fontSize: "clamp(36px, 4.5vw, 64px)",
                lineHeight: "1.05",
                maxWidth: "18ch",
              }}
            >
              Built for deeper investigations.
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-px bg-hairline rounded-sm overflow-hidden border border-hairline max-w-[900px] mx-auto">
            {[
              {
                icon: Activity,
                title: "Fast analysis",
                desc: "Results in seconds",
              },
              {
                icon: FileText,
                title: "Clear evidence",
                desc: "Every finding shows why it was flagged",
              },
              {
                icon: Radar,
                title: "For researchers",
                desc: "Admins and builders",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-bg p-6 flex flex-col items-center text-center"
              >
                <item.icon size={20} className="text-accent" />
                <p className="font-mono text-sm font-medium text-text mt-3">
                  {item.title}
                </p>
                <p className="text-sm text-text-dim mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="border-t border-hairline bg-bg py-24 flex flex-col justify-center">
        <Container>
          <div className="text-center">
            <h2
              className="font-display text-text"
              style={{
                fontSize: "clamp(36px, 4.5vw, 64px)",
                lineHeight: "1.05",
              }}
            >
              Upload your log and let Poltergeist do the rest.
            </h2>
            <button
              onClick={scrollToUpload}
              className="mt-8 rounded-full bg-text px-6 py-3 font-mono text-sm font-medium text-bg transition-opacity hover:opacity-90 inline-flex items-center gap-2"
            >
              Analyse a log <ArrowRight size={14} />
            </button>
          </div>
        </Container>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline bg-bg px-6 pt-12 pb-8">
        <Container>
          <div className="flex items-center justify-between gap-4 mb-8">
            <Wordmark asLink={true} />
            <div className="flex gap-6 text-sm text-text-dim">
              <a href="#" className="hover:text-text">
                Docs
              </a>
              <a href="#" className="hover:text-text">
                Privacy
              </a>
              <a href="#" className="hover:text-text">
                Terms
              </a>
              <a href="#" className="hover:text-text">
                Support
              </a>
            </div>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Poltergeist on GitHub (opens in a new tab)"
              className="text-text-dim hover:text-accent transition-colors"
            >
              <Github size={20} />
            </a>
          </div>

          <div className="border-t border-hairline pt-8 flex items-center justify-between gap-4 text-xs text-text-dim">
            <span>© 2026 Poltergeist</span>
            <div className="flex gap-4">
              <a
                href={STELLAR_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-text transition-colors"
              >
                poltergeist-astral
              </a>
            </div>
            <span>Find. Analyse. Contain.</span>
          </div>
        </Container>
      </footer>

      <SchemaDrawer
        open={showSchemaDrawer}
        onClose={() => setShowSchemaDrawer(false)}
      />
    </div>
  );
}
