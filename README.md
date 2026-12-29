# SpendWise AI

**Spend Smarter. Choose Better. Predict Before You Invest.**

AI-native creator campaign planning and intelligence platform built for **EnCode 2027 — UDGAM, IIT Guwahati** (Industry Partner: **Live2.ai**, Problem Statement: *Spend It Right*).

## Architecture Overview

SpendWise AI coordinates three specialist agents behind a single campaign workspace:

1. **Trend Scout (`server/agents/trendScout.ts`)**: Forecasts emerging topics 6 weeks ahead using Holt's Double Exponential Smoothing on 36-week benchmark series.
2. **Influencer Intel (`server/agents/influencerIntel.ts`)**: Runs real inference from a chronologically trained **Gradient Boosted Trees (GBM)** ensemble persisted to `data/trained_model.json`, with split-conformal 80% prediction intervals and per-feature contribution explanations.
3. **Campaign Auditor (`server/agents/campaignAuditor.ts`)**: Evaluates engagement ratios, comment depth, view volatility, and data completeness using robust MAD z-scores without making fraud accusations.
4. **Central Orchestrator (`server/agents/orchestrator.ts`)**: Executes all three agents, resolves inter-agent disagreements transparently, ranks creators using configurable objective weights, and allocates budgets via a constrained marginal-utility knapsack optimizer (`server/services/optimizer.ts`).
5. **Gemini Integration (`server/services/gemini.ts`)**: Optional server-side `@google/genai` (`gemini-helium` via `ai.interactions.create`) for natural-language brief extraction and ambiguous what-if instructions, with full deterministic local fallback when no API key is configured.

## Dataset Governance & Limitations

Because private Live2.ai data and authenticated platform scraping credentials are unavailable offline, SpendWise uses a **calibrated synthetic longitudinal benchmark** (`server/ml/dataset.ts`):

- **Schema References**: Public Kaggle Instagram Analytics (`CC BY 4.0`) and Viral Social Media Trends (`CC0`) dataset structures.
- **Scale**: 28 anonymized creators (`CR-101` to `CR-128`), 1,120 deduplicated chronological posts spanning `2025-07-01` to `2026-12-23`, and 15 topic series over 36 weeks.
- **Clearly Labeled Simulated Fields**: INR rate cards, audience college shares, weekly topic indices, and post metrics are explicitly labeled as calibrated benchmark estimates.

## Model Evaluation (Tests 1–4)

Run locally via the **Model Evaluation** page or the **Retrain Model** API (`POST /api/models/retrain`). Chronological split: oldest 70% train (725 posts), middle 15% conformal calibration (155 posts), newest 15% untouched test (156 posts).

- **Test 1 & 2 (Temporal & Baseline Comparison)**: Gradient Boosted Trees (GBM) outperforms Ridge Regression, Random Forest, Creator Recent 5-Post Average, and Zero-Shot Heuristic Proxy on held-out future post MAE, RMSE, and ER MAE.
- **Test 3 (Uncertainty Calibration)**: Split-conformal prediction intervals validated empirically across 60%, 80%, and 90% bands.
- **Test 4 (Campaign Plan Evaluation)**: Same ₹10,00,000 budget benchmark comparing SpendWise plan against a most-followed creator strategy.

## Running Locally

```bash
npm install
npm run dev       # Starts Express API + Vite frontend on http://localhost:3000
npm run build     # Production Vite build
npm run lint      # TypeScript type-check
```

## Core REST Endpoints

- `GET /api/health`
- `GET /api/campaigns` · `POST /api/campaigns` · `GET /api/campaigns/:id`
- `POST /api/campaigns/parse-brief` · `POST /api/campaigns/analyze` · `PATCH /api/campaigns/:id/brief`
- `POST /api/agents/trend-scout` · `influencer-intel` · `campaign-auditor`
- `POST /api/recommendations` · `POST /api/budget/optimize`
- `POST /api/campaigns/:id/simulate` · `POST /api/campaigns/:id/simulate-nl` · `POST /api/campaigns/:id/reset`
- `POST /api/campaigns/:id/approve`
- `GET /api/creators` · `GET /api/creators/:id` · `GET /api/trends`
- `GET /api/models/evaluation` · `POST /api/models/retrain`
- `GET /api/settings` · `PATCH /api/settings`

## Environment Variables

Configure via `.env` (never commit secrets):

- `GEMINI_API_KEY` (optional server-side key; falls back cleanly to deterministic parsing when unset)
- `APP_URL`
