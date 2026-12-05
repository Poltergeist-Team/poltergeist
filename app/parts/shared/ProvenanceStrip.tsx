import { AnalysisResult } from "@/contract";
import { ExternalLink } from "lucide-react";

interface ProvenanceStripProps {
  result: AnalysisResult;
}

export function ProvenanceStrip({ result }: ProvenanceStripProps) {
  const { source } = result;

  if (!source || source.kind !== "stellar") {
    return null;
  }

  const { network, account, scannedOperations, truncated } = source;

  if (!account || !network) {
    return null;
  }

  // Format account address (first 4 + last 4)
  const shortAccount = `${account.slice(0, 4)}…${account.slice(-4)}`;

  // Build Horizon URL
  const horizonUrl =
    network === "mainnet"
      ? `https://horizon.stellar.org/accounts/${account}`
      : `https://horizon-testnet.stellar.org/accounts/${account}`;

  return (
    <div className="hairline rounded-sm border bg-glass p-4">
      <a
        href={horizonUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-text-dim hover:text-text transition-colors group"
      >
        <span>SOURCE</span>
        <span className="text-hairline">·</span>
        <span>STELLAR {network.toUpperCase()}*</span>
        <span className="text-hairline">·</span>
        <span className="font-mono normal-case tracking-normal">{shortAccount}</span>
        <span className="text-hairline">·</span>
        <span>
          {scannedOperations} operation{scannedOperations === 1 ? "" : "s"} scanned
        </span>
        {truncated && (
          <>
            <span className="text-hairline">·</span>
            <span className="text-text-ghost">(most recent only)</span>
          </>
        )}
        <ExternalLink size={12} className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
      </a>
    </div>
  );
}
