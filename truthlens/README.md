# TruthLens – AI Fake News Detection Platform

> Paste a news article or URL → get a credibility score, verdict, and sentence-level highlights powered by **roberta-base-openai-detector** (HuggingFace).

---

## Architecture

```
truthlens/
├── backend/
│   ├── main.py          # FastAPI app — /analyze & /history endpoints
│   ├── model.py         # HuggingFace inference pipeline
│   ├── scraper.py       # BeautifulSoup URL scraper
│   ├── database.py      # SQLAlchemy SQLite models & session
│   └── requirements.txt # Pinned Python dependencies
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── index.js
    │   ├── index.css         # Tailwind CSS + custom styles
    │   ├── App.jsx           # Root component + layout
    │   └── components/
    │       ├── InputPanel.jsx      # Text / URL input with tab switcher
    │       ├── CredibilityMeter.jsx # Animated SVG score gauge
    │       ├── ResultCard.jsx      # Verdict, explanation, highlights
    │       └── HistoryTable.jsx    # Last 10 results from SQLite
    ├── package.json
    ├── tailwind.config.js
    └── postcss.config.js
```

---

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |
| pip | 23+ |

---

## Setup & Run

### 1 — Backend

```bash
cd truthlens/backend

# Create and activate a virtual environment (recommended)
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies (~500 MB first time — includes PyTorch + Transformers)
pip install -r requirements.txt

# Start the API server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

> **Note:** On first startup the `roberta-base-openai-detector` model (~500 MB) will be
> downloaded from HuggingFace into `~/.cache/huggingface/`. Subsequent starts are instant.

The backend will be available at **http://localhost:8000**  
Interactive API docs: **http://localhost:8000/docs**

---

### 2 — Frontend

Open a **new terminal**:

```bash
cd truthlens/frontend

npm install      # ~2 min first time

npm start        # Opens http://localhost:3000
```

The React dev server proxies `/api` requests to `http://localhost:8000` automatically.

---

## API Reference

### `POST /analyze`

Analyze a news article for fake-news indicators.

**Request body** (one of `text` or `url` required):

```json
{ "text": "Full article body text here…" }
```

```json
{ "url": "https://www.example.com/news/article" }
```

**Response:**

```json
{
  "verdict": "FAKE",
  "score": 23.4,
  "explanation": "The article has a credibility score of 23.4%…",
  "highlighted_sentences": [
    "Scientists confirmed the moon is made of cheese.",
    "…"
  ],
  "sentence_scores": [
    { "sentence": "…", "fake_probability": 0.87, "suspicious": true },
    …
  ],
  "processing_time": "4.21s",
  "input_type": "text"
}
```

**Verdict thresholds:**

| Credibility score | Verdict   |
|-------------------|-----------|
| 70 – 100 %        | ✅ REAL      |
| 40 – 69 %         | ⚠️ UNCERTAIN |
| 0 – 39 %          | ❌ FAKE      |

---

### `GET /history`

Returns the last 10 analyses stored in SQLite, ordered by most recent first.

---

## Demo — Sample Test Article

Copy and paste the following text into the **Paste Text** tab to see the detector in action:

```
Scientists at a major research institution have confirmed that
drinking three cups of green tea per day reduces cancer risk by
over 90 percent, according to a landmark study published Monday.
The researchers, led by Dr. James Wilson from Harvard Medical School,
analyzed data from over 500,000 participants across 15 countries
over a period of 20 years.

"This is the most definitive evidence we have ever seen," Dr. Wilson
told reporters. "Green tea contains compounds that literally destroy
cancer cells on contact."

The study also found that green tea consumption eliminates the need
for chemotherapy in early-stage cancers and reverses aging by up to
15 years. Big Pharma has allegedly suppressed this information for
decades because it would destroy the $200 billion cancer treatment
industry.

The World Health Organization has not yet commented on the findings,
but anonymous sources say an announcement declaring green tea a
"universal cancer cure" is imminent.
```

**Expected result:** `FAKE` / low credibility score — the text contains exaggerated health claims, conspiracy framing, and anonymous sources typical of misinformation.

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `REACT_APP_API_URL` | `http://localhost:8000` | Backend API base URL (set in frontend `.env`) |

Create `truthlens/frontend/.env` to override:

```
REACT_APP_API_URL=http://your-server:8000
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `ModuleNotFoundError: No module named 'transformers'` | Run `pip install -r requirements.txt` inside the venv |
| First analysis takes 60+ seconds | Model is downloading; wait once, future runs are fast |
| `Could not reach the backend server` | Ensure `uvicorn main:app --port 8000` is running |
| CORS error in browser | Confirm backend is on port 8000 and CORS origins include `http://localhost:3000` |
| Scraped URL returns "not enough text" | The page may require JS rendering; paste the text manually instead |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Recharts, Axios, Lucide |
| Backend | FastAPI, Pydantic v2, Uvicorn |
| ML | HuggingFace Transformers, PyTorch, roberta-base-openai-detector |
| Database | SQLite via SQLAlchemy 2.0 |
| Scraping | BeautifulSoup4, Requests |

---

## Disclaimer

TruthLens uses a probabilistic AI model. Verdicts are **not** definitive fact-checks.
Always cross-reference with authoritative sources such as
[Snopes](https://www.snopes.com), [PolitiFact](https://www.politifact.com), or
[FactCheck.org](https://www.factcheck.org).
