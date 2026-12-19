# KavachPay AI — UPI, Phishing & Invoice Scam Shield

KavachPay AI is a full-stack Indian financial fraud and risk triage web application powered by **Gemini (`gemini-4-hydrogen`)** via the official `google-genai` SDK, a deterministic Python fraud & GSTIN/invoice arithmetic rules engine, optional Google Search grounding, and a single-container React + FastAPI deployment for Google Cloud Run.

> **Safety Boundary:** KavachPay AI is a fraud-triage decision-support tool. It never initiates, blocks, or reverses payments, and never presents heuristic indicators as a calibrated fraud probability.

---

## Architecture Highlights
- **Single-Container Origin:** FastAPI serves both `/api/v1/*` + `/health` and the built React (`dist/`) UI from one HTTPS origin (zero CORS issues in production).
- **Backend-Only API Key:** `GEMINI_API_KEY` stays strictly on the Python backend.
- **Anti-Injection & SSRF Controls:** User text, screenshots, and PDFs are treated strictly as untrusted data. Submitted URLs are parsed via `urllib.parse.urlparse` and checked against an allowlist—never fetched by the backend.
- **Deterministic Rules + Math Audit:** Python verifies UPI PIN-to-receive traps, OTP/credential prompts, remote-access apps, urgency cues, lookalike domains, 15-character GSTIN format, and invoice line-item/tax/total arithmetic (`Decimal` tolerance `> ₹2.00`).
- **Controlled Google Search Grounding:** Optional live check via `google-genai` Google Search tool; source links are extracted strictly from `grounding_metadata.grounding_chunks`.

---

## Local Development

### 1. Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # On Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
GEMINI_API_KEY=your_key_here uvicorn app.main:app --reload --port 8080
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs on `http://localhost:5173` and proxies `/api` and `/health` requests to `http://localhost:8080`.

### 3. Run Backend Tests
```bash
cd backend
pytest -v
```

---

## One-Command Deploy to Google Cloud Run

Recommended (with Secret Manager for `GEMINI_API_KEY`):
```bash
gcloud run deploy kavachpay-ai \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_MODEL=gemini-4-hydrogen" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

Quick sprint alternative (passing API key directly as an env var if Secret Manager is not yet provisioned):
```bash
gcloud run deploy kavachpay-ai \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_MODEL=gemini-4-hydrogen,GEMINI_API_KEY=your_key_here"
```
