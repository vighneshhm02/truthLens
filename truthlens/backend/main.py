import json
import logging
import time
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from database import create_tables, get_db, AnalysisRecord
from model import analyze_text
from scraper import scrape_article_text, is_valid_url

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ── Lifespan (startup / shutdown) ─────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("TruthLens backend starting up …")
    create_tables()
    # Pre-warm the model in background-ish fashion (still synchronous here,
    # but keeps it away from the first request)
    try:
        from model import get_detector
        get_detector()
    except Exception as e:
        logger.warning("Model pre-warm failed (will retry on first request): %s", e)
    yield
    logger.info("TruthLens backend shutting down.")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="TruthLens API",
    description="AI-powered fake news detection backend",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    text: Optional[str] = None
    url: Optional[str] = None

    @field_validator("text")
    @classmethod
    def text_not_empty(cls, v):
        if v is not None and len(v.strip()) < 20:
            raise ValueError("Text must be at least 20 characters long.")
        return v.strip() if v else v

    @field_validator("url")
    @classmethod
    def url_valid(cls, v):
        if v is not None and not is_valid_url(v.strip()):
            raise ValueError("Please provide a valid HTTP/HTTPS URL.")
        return v.strip() if v else v


class SentenceScore(BaseModel):
    sentence: str
    fake_probability: float
    suspicious: bool


class AnalyzeResponse(BaseModel):
    verdict: str
    score: float
    explanation: str
    highlighted_sentences: list[str]
    sentence_scores: list[SentenceScore]
    processing_time: str
    input_type: str


class HistoryItem(BaseModel):
    id: int
    input_text: str
    input_type: str
    verdict: str
    score: float
    explanation: str
    highlighted_sentences: list[str]
    processing_time: Optional[str]
    created_at: str


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "service": "TruthLens API", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}


@app.post("/analyze")
def analyze(payload: AnalyzeRequest, db: Session = Depends(get_db)):
    start = time.perf_counter()
    try:
        if payload.url:
            try:
                text = scrape_article_text(payload.url)
            except Exception as e:
                raise HTTPException(status_code=422, detail=str(e))
        else:
            text = (payload.text or "").strip()

        if not text:
            raise HTTPException(status_code=400, detail="Provide either non-empty text or a valid URL.")

        result = analyze_text(text)
        elapsed = round(time.perf_counter() - start, 3)

        row = AnalysisRecord(
            input_text=payload.url if payload.url else text[:500],
            input_type="url" if payload.url else "text",
            verdict=result["verdict"],
            score=result["score"],
            explanation=result["explanation"],
            highlighted_sentences=json.dumps(result["highlighted_sentences"]),
            processing_time=elapsed,
        )
        db.add(row)
        db.commit()

        return AnalyzeResponse(
            verdict=result["verdict"],
            score=result["score"],
            explanation=result["explanation"],
            highlighted_sentences=result["highlighted_sentences"],
            sentence_scores=[SentenceScore(**s) for s in result["sentence_scores"]],
            processing_time=f"{elapsed}s",
            input_type="url" if payload.url else "text",
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {e}")


@app.get("/history", response_model=list[HistoryItem], tags=["History"])
def get_history(db: Session = Depends(get_db)):
    """Return the last 10 analysis records, newest first."""
    records = (
        db.query(AnalysisRecord)
        .order_by(AnalysisRecord.created_at.desc())
        .limit(10)
        .all()
    )
    return [
        HistoryItem(
            id=r.id,
            input_text=r.input_text,
            input_type=r.input_type,
            verdict=r.verdict,
            score=r.score,
            explanation=r.explanation,
            highlighted_sentences=json.loads(r.highlighted_sentences or "[]"),
            processing_time=r.processing_time,
            created_at=r.created_at.isoformat() if r.created_at else "",
        )
        for r in records
    ]


# ── Dev entry-point ───────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
