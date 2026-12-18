# IPO GMP Pulse (`ipo-gmp-pulse`)

A zero-cost, manual-first + automated **Indian IPO Grey Market Premium (GMP), Valuation & Scenario Tracker** built with **React, TypeScript, Vite, Tailwind CSS, Recharts**, and a lightweight **Node/Cheerio** live scraper.

> [!WARNING]
> **Disclaimer:** Grey Market Premium (GMP) is an unofficial, unregulated indicator and is **not** endorsed by SEBI or stock exchanges. All IPO dates, GMP figures, subscription numbers, and valuation metrics shown in this application are aggregated from third-party public sources strictly for educational and informational purposes. No guarantee of data accuracy, completeness, or listing gains is made. Always verify official RHP/DRHP filings on NSE/BSE and consult a SEBI-registered financial advisor before making any investment decision.

---

## How This Project Works (Architecture & Flow)

### 1. Live Data Collection (100% Free Scraping)
- **Sources:**
  - **Chittorgarh IPO Dashboards** (`Mainboard` & `SME`) for company links and KPI fundamentals (`Book Value / NAV`, `Post-Issue P/B`, `ROE %`).
  - **InvestorGain Live IPO Feed** for active IPO statuses (`Upcoming`, `Open`, `Closed`), Issue Dates (`Open`, `Close`, `Allotment`, `Listing`), `Issue Price`, `Lot Size`, `Issue Size`, `P/E`, `Subscription (x)`, and `Current GMP (₹)`.
- **Scraper Engine:** [scripts/liveIpoScraper.ts](scripts/liveIpoScraper.ts) and [scripts/scrapeChittorgarh.ts](scripts/scrapeChittorgarh.ts) use `axios` and `cheerio` strictly in Node/CLI (never bundled into the browser JS).
- **Auto-Cleanup of Listed IPOs:** Whenever an IPO transitions to `Listed` (or drops off the active pipeline), its scraped entry is **automatically purged** so the dashboard stays focused only on actionable `Upcoming`, `Open`, and `Closed` IPOs. Manually added IPOs (`source: 'manual'`) and custom user notes/peer P/B values are preserved.

### 2. Twice-Daily Auto-Sync (10:00 AM & 6:00 PM IST)
- **Local Dev Mode (`npm run dev`):**
  - Vite exposes a local server middleware (`POST /api/sync-live-ipos` in [vite.config.ts](vite.config.ts)).
  - When you open the app (or cross `10:00 AM` / `6:00 PM` IST), [src/services/liveSync.ts](src/services/liveSync.ts) automatically triggers a refresh if the latest IST window hasn't been synced yet. You can also click **Sync Live IPOs** anytime.
- **Production / Vercel Mode:**
  - [`.github/workflows/sync-gmp.yml`](.github/workflows/sync-gmp.yml) runs on GitHub Actions twice daily at **10:00 AM IST** (`04:30 UTC`) and **6:00 PM IST** (`12:30 UTC`), executes `npm run sync:local`, and commits the updated [`public/data/live-ipos.json`](public/data/live-ipos.json).
  - Because Vercel auto-redeploys on every push to `main`, friends opening the live site always receive fresh data from `/data/live-ipos.json` at zero cost.

### 3. Pure Calculation & Valuation Engine
All financial math lives in [src/utils/calculations.ts](src/utils/calculations.ts):
- **Estimated Listing Price:** `issuePrice + currentGmp`
- **Expected Listing Gain %:** `(currentGmp / issuePrice) * 100`
- **Estimated Profit per Lot:** `currentGmp * lotSize`
- **Minimum Investment:** `issuePrice * lotSize`
- **Peer P/B Valuation Signal:** Compares `postIssuePB` vs `peerAvgPB` and classifies as `Discount to Peers`, `Fairly Priced`, or `Premium / Stretched` with exact `%` difference.
- **Interactive What-If Simulator:** Drag the GMP slider or pick **Bear / Base / Bull** presets to stress-test listing returns before applying.

### 4. Manual Mode, Snapshots & Backup
- **Quick Manual GMP Calculator:** Run instant ad-hoc calculations and save any custom IPO directly to the tracker.
- **Log New GMP Snapshot:** Record timestamped GMP readings in one click to build an interactive **Recharts GMP History Trend** graph.
- **JSON Export / Import:** Back up or migrate your tracked IPOs and custom fundamentals anytime.
- **Storage Abstraction:** [src/services/storage/](src/services/storage/) cleanly decouples `localStorageAdapter` (active by default) from `firebaseAdapter` (Firestore ready via `VITE_STORAGE_MODE=firebase`).

---

## Folder Structure

```text
├── .github/workflows/sync-gmp.yml   # Twice-daily 10 AM & 6 PM IST GitHub Actions cron
├── public/data/live-ipos.json       # Cached active IPO feed (auto-updated by sync)
├── scripts/
│   ├── liveIpoScraper.ts            # Chittorgarh + InvestorGain parser & Listed auto-purger
│   └── scrapeChittorgarh.ts         # CLI runner (`npm run sync:local`)
├── src/
│   ├── components/                  # Dashboard UI, table, detail inspector, native <dialog> modals
│   ├── data/seedIpos.ts             # Optional fallback sample entry
│   ├── services/
│   │   ├── liveSync.ts              # 10 AM / 6 PM IST slot scheduler & feed merger
│   │   └── storage/                 # IpoRepository + localStorage & Firestore adapters
│   ├── types/ipo.ts                 # Shared TypeScript schema
│   └── utils/calculations.ts        # Pure listing gain, P/B signal & formatting helpers
├── firebase.json                    # Optional Firebase Spark static hosting config
└── vite.config.ts                   # Vite + Tailwind v4 + local `/api/sync-live-ipos` middleware
```

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Refresh live IPO cache via CLI
npm run sync:local

# 3. Start local dev server (includes live /api/sync-live-ipos endpoint)
npm run dev

# 4. Production type-check + build + lint
npm run build
npm run lint
```

---

## Deploying Free on Vercel (Hobby Plan)

1. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import **`amanjoshi25/ipo-gmp-pulse`**.
2. Keep the auto-detected **Vite** settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Click **Deploy** to get your live shareable URL.
4. To enable automatic **10:00 AM & 6:00 PM IST** updates on GitHub:
   - Open your GitHub repo **Settings → Actions → General → Workflow permissions**
   - Select **Read and write permissions** and click **Save**.
