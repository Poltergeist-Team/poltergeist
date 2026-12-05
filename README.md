# POLTERGEIST

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Stellar](https://img.shields.io/badge/Stellar-Network-7D00FF)](https://stellar.org)
[![Tests](https://img.shields.io/badge/tests-passing-brightgreen)]()

**Find the ghost in your network.** A defensive forensics tool for Stellar transaction logs and account histories. Upload CSV/JSON logs or query Stellar accounts via Horizon, receive AI-analyzed findings (port scans, brute force, payment bursts, dusting, fanout patterns), visualize suspicious activity in an interactive graph, replay attack timelines, and generate printable incident reports.

![POLTERGEIST](./app/assets/images/poltergeist-logo.png)

---

## What Poltergeist Does

**Defensive triage, not offensive scanning.** Poltergeist analyzes network logs and Stellar account histories to identify suspicious patterns — indicators of potential attacks, not confirmed threats. Built for:

- 🔍 **Security researchers** studying on-chain attack signatures
- 🛡️ **DApp developers** debugging unusual transaction behavior
- 📊 **Compliance teams** investigating flagged accounts
- 🎓 **Educators** teaching blockchain forensics

### Key Features

- **Multi-source analysis**: Upload CSV/JSON logs OR query Stellar accounts directly (Horizon read-only)
- **AI-powered detection**: 10 detection rules (port scans, brute force, data exfiltration, payment bursts, dusting, account fanout, round trips, large transfers)
- **Interactive graph**: Suspicious IPs/accounts appear as "ghosts" with connection mapping
- **Timeline replay**: Watch attacks unfold chronologically with narrative
- **Printable reports**: Export investigation findings for documentation
- **Fully client-side**: No data leaves your browser in mock mode; backend optional

---

## Architecture

**Monorepo structure:**

```
poltergeist/
├── app/                    # React frontend
│   ├── bridge/            # Data layer (client.ts: mock/backend toggle)
│   ├── parts/             # UI components (dashboard, investigation, upload, shared)
│   ├── rooms/             # Screens (Landing, Dashboard, Investigation, Report)
│   ├── echoes/            # Mock fixtures (port_scan, brute_force, data_exfiltration, stellar_demo)
│   ├── session/           # Global state (AnalysisProvider context)
│   └── hooks/             # React hooks (useSummoning, useReplay, useCountUp)
│
├── backend/                # FastAPI log analysis backend (Python)
│   ├── main.py            # FastAPI app entry point
│   ├── routers/           # API routes (analyze, demo, anchor)
│   ├── pipeline/          # Detection rules and analysis pipeline
│   ├── echoes/            # Demo fixtures
│   └── requirements.txt   # Python dependencies
│
├── docs/                   # API contracts, backend guides, system prompts
├── public/                 # Static assets
├── scripts/                # Build and compression utilities
└── README.md
```

**Related repositories:**

- [**poltergeist-astral**](https://github.com/Poltergeist-Team/poltergeist-astral) — Stellar account analysis engine (Go). Fetches operations from Horizon API, runs Stellar-specific detection rules, returns JSON for the frontend.
- [**poltergeist-ledger**](https://github.com/Poltergeist-Team/poltergeist-ledger) — GhostLedger: Soroban smart contract for on-chain incident report anchoring (Rust).
- [**poltergeist-kit**](https://github.com/Poltergeist-Team/poltergeist-kit) — Development toolkit and utilities for Poltergeist ecosystem.

**Live Deployment**:

- Contract (Testnet): [`CA4KQZEIMYEUXLSA25C27KX7ROVZKK5BSWXY6UYFJ7KQOFQKBC7MBK6R`](https://stellar.expert/explorer/testnet/contract/CA4KQZEIMYEUXLSA25C27KX7ROVZKK5BSWXY6UYFJ7KQOFQKBC7MBK6R)
- Frontend: Coming soon (Vercel)

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm 9+

### Install & Run

```bash
git clone https://github.com/Poltergeist-Team/poltergeist.git
cd poltergeist
npm install
npm run dev
```

App runs at **http://localhost:5173**

### Configuration

Create `.env.local` (copy from `.env.example`):

```bash
# Mock mode (default): uses local fixtures, no backend needed
VITE_USE_MOCKS=true

# Live backend mode: set to false and configure API URLs
# VITE_USE_MOCKS=false
# VITE_API_BASE_URL=http://localhost:8000              # FastAPI log analysis backend
# VITE_STELLAR_API_URL=http://localhost:8080           # poltergeist-astral (Stellar)

# Allow Mainnet selection for Stellar accounts (default: false for safety)
VITE_ALLOW_MAINNET=false

# Stellar network configuration (for account analysis)
VITE_STELLAR_NETWORK=testnet
VITE_STELLAR_RPC_URL=https://soroban-testnet.stellar.org

# Poltergeist contract (for on-chain anchoring, coming soon)
# VITE_POLTERGEIST_CONTRACT_ID=CCCK...
```

### Running the Backend (Optional)

The FastAPI backend is included in this repo under `/backend`. To run it locally:

```bash
cd backend
pip install -r requirements.txt
python main.py
# Backend runs at http://localhost:8000
```

Then set `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL=http://localhost:8000` in your `.env.local`.

---

## Usage

### 1. Upload Log Files

Drag & drop or click to upload:

- **CSV** or **JSON** formats only
- Max file size: 10MB
- Columns: timestamp, source_ip, destination_ip, port, protocol, bytes_transferred, status

### 2. Query Stellar Accounts

Enter a Stellar address (G…) to analyze on-chain activity:

- Read-only Horizon API queries (no keys needed)
- Testnet or Mainnet toggle
- 5 Stellar-specific detection rules

### 3. Explore Demo Scenarios

Try pre-loaded scenarios:

- **Port Scan**: Automated reconnaissance across 30 ports
- **Brute Force**: 412 failed SSH attempts from single source
- **Data Exfiltration**: 2.4GB transferred to external IP
- **Stellar Demo**: On-chain dusting/payment burst patterns

### 4. Investigate Findings

- **Dashboard**: KPI summary, severity distribution, findings list
- **Investigation**: Interactive graph with ghost nodes, timeline replay, details panel
- **Report**: Printable incident documentation

---

## Tech Stack

| Layer               | Stack                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| **Frontend**        | React 18, TypeScript (strict), Vite                                                           |
| **Styling**         | Tailwind CSS v3.4, Framer Motion                                                              |
| **Visualization**   | React Flow (@xyflow/react), Recharts                                                          |
| **State**           | React Context (AnalysisProvider)                                                              |
| **Routing**         | React Router                                                                                  |
| **Testing**         | Vitest, React Testing Library                                                                 |
| **Backend**         | FastAPI (maintained separately)                                                               |
| **Smart Contracts** | Soroban (Rust) — [poltergeist-ledger](https://github.com/Poltergeist-Team/poltergeist-ledger) |

---

## Development

### Available Scripts

```bash
npm run dev          # Start dev server (Vite)
npm run build        # Production build
npm run preview      # Preview production build
npm run test         # Run Vitest tests
npm run test:watch   # Watch mode
npm run type-check   # TypeScript validation
npm run lint         # ESLint check
npm run check:assets # Validate asset sizes and credits
```

### Project Structure

| Folder             | Purpose                                                         |
| ------------------ | --------------------------------------------------------------- |
| `app/bridge/`      | Data access layer; `client.ts` handles API calls                |
| `app/echoes/`      | Mock fixtures and test data                                     |
| `app/rooms/`       | Page components (Landing, Dashboard, Investigation, Report)     |
| `app/parts/`       | UI components (frame, shared, upload, dashboard, investigation) |
| `app/parts/frame/` | App shell, top bar, grain overlay                               |
| `app/session/`     | Global state (AnalysisProvider context)                         |
| `app/hooks/`       | React hooks library                                             |
| `docs/`            | Backend integration guides, API contracts                       |

---

## Stellar Account Analysis

Poltergeist can analyze Stellar accounts directly (no file upload). The frontend shows a Stellar input card on the Landing page and a `stellar_demo` scenario.

### How It Works

1. **Frontend**: User enters G… address (56 chars), selects testnet/mainnet
2. **Backend**: Reads Horizon public data (`/accounts/{id}/operations`), scans up to 1,000 operations
3. **Detection**: Applies 5 Stellar-specific rules (payment_burst, dusting, account_fanout, round_trip, large_transfer)
4. **Visualization**: Evidence tables switch columns by source (TIME|FROM|TO|ACTION|AMOUNT vs TIME|SOURCE|DESTINATION|PORT), txHash→Horizon explorer links

### Stellar-Specific Features

- **Address validation**: `isStellarAddress` regex (`/^[GM][A-Z2-7]{55,68}$/`)
- **Address shortening**: `GDEM…AAAA` (first 4 + last 4) with copy button
- **Network toggle**: Testnet/Mainnet radio selection
- **Explorer links**: Horizon transaction URLs from `txHash`
- **Responsible framing**: "Findings are indicators, not confirmed wrongdoing. On-chain activity is public data."

### Backend Endpoints (For Backend Maintainers)

- **POST /analyze/stellar** `{"account": "G…", "network": "testnet" | "mainnet"}` → `AnalysisResult` with `source.kind: "stellar"`
- **GET /demo/stellar_demo** → Returns canned stellar_demo fixture
- See `docs/API_CONTRACT.md` and `docs/BACKEND_GUIDE.md` for full Horizon mapping, evidence row structure, and error handling

---

## Testing

```bash
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm run test:coverage       # Coverage report
```

**Current test coverage**: 142 tests passing (guards, client, format helpers, components, hooks)

---

## Contributing

1. Read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines
2. Check [open issues](https://github.com/Poltergeist-Team/poltergeist/issues) for tasks labeled `good-first-issue`, `frontend`, `backend`, `smart-contract`
3. Fork, branch, commit, push, and open a PR
4. All PRs require passing tests and maintainer approval

---

---

## Community

- **Discussions**: [GitHub Discussions](https://github.com/Poltergeist-Team/poltergeist/discussions)

---

## Resources

- [Stellar Developers](https://developers.stellar.org/)
- [Soroban Smart Contracts](https://soroban.stellar.org/)

- [React Flow Docs](https://reactflow.dev/)

---

## License

Apache-2.0. See [LICENSE](LICENSE) for details.

---

## Contributors

[![Contributors](https://contrib.rocks/image?repo=Poltergeist-Team/poltergeist)](https://github.com/Poltergeist-Team/poltergeist/graphs/contributors)

Made with [contrib.rocks](https://contrib.rocks).

---

**Disclaimer**: Poltergeist is a defensive analysis tool. All findings are indicators, not confirmed attacks. This software has not been audited. Use at your own risk. Always verify findings with additional sources before taking action.
