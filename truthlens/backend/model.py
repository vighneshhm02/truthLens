import logging
import re
from typing import List, Dict, Any, Tuple

from transformers import pipeline

logger = logging.getLogger(__name__)

# ── Model singleton ───────────────────────────────────────────────────────────
_detector = None

def get_detector():
    """Lazily load the openai-detector pipeline."""
    global _detector
    if _detector is None:
        logger.info("Loading roberta-base-openai-detector model...")
        _detector = pipeline(
            "text-classification",
            model="roberta-base-openai-detector",
            truncation=True,
            max_length=512,
        )
        logger.info("Model loaded.")
    return _detector


# ── Text helpers ──────────────────────────────────────────────────────────────

def split_into_sentences(text: str) -> List[str]:
    raw = re.split(r"(?<=[.!?])\s+", text.strip())
    sentences: List[str] = []

    for s in raw:
        s = s.strip()
        if not s:
            continue

        if sentences and len(s.split()) < 5:
            sentences[-1] = f"{sentences[-1]} {s}".strip()
        elif len(s.split()) >= 3:
            sentences.append(s)

    return sentences


def _score_sentence(sentence: str, detector) -> float:
    """
    Returns fake probability in [0,1].
    Model labels: 'Real' or 'Fake'
    """
    try:
        result = detector(sentence[:512])[0]
        label = str(result["label"]).lower()
        score = float(result["score"])

        if "fake" in label:
            return score
        return 1.0 - score
    except Exception as e:
        logger.warning("Sentence scoring failed: %s", e)
        return 0.5


# ── Core analysis ─────────────────────────────────────────────────────────────

def _verdict_and_explanation(avg_fake_prob: float) -> Tuple[str, str]:
    credibility = (1.0 - avg_fake_prob) * 100.0

    if credibility >= 70:
        return (
            "REAL",
            "The article appears largely credible. Most sentences have low signs of machine-generated or misleading patterns.",
        )
    elif credibility >= 40:
        return (
            "UNCERTAIN",
            "The article shows mixed signals. Some parts look credible, while others contain suspicious phrasing or weak evidence.",
        )
    else:
        return (
            "FAKE",
            "The article appears highly suspicious. Multiple sentences show patterns commonly associated with fabricated or unreliable content.",
        )


def analyze_text(text: str) -> Dict[str, Any]:
    detector = get_detector()
    sentences = split_into_sentences(text)

    if not sentences:
        return {
            "verdict": "UNCERTAIN",
            "score": 50.0,
            "explanation": "Not enough valid sentence content to analyze.",
            "highlighted_sentences": [],
            "sentence_scores": [],
        }

    sentences_to_score = sentences[:50]
    sentence_results: List[Dict[str, Any]] = []

    for sent in sentences_to_score:
        fake_prob = _score_sentence(sent, detector)
        sentence_results.append(
            {
                "sentence": sent,
                "fake_probability": round(fake_prob, 4),
                "credibility": round((1.0 - fake_prob) * 100.0, 1),
                "suspicious": fake_prob > 0.7,
            }
        )

    avg_fake_prob = sum(r["fake_probability"] for r in sentence_results) / len(sentence_results)
    credibility_score = round((1.0 - avg_fake_prob) * 100.0, 1)
    verdict, explanation = _verdict_and_explanation(avg_fake_prob)

    highlighted_sentences = [r["sentence"] for r in sentence_results if r["suspicious"]]

    return {
        "verdict": verdict,
        "score": credibility_score,
        "explanation": explanation,
        "highlighted_sentences": highlighted_sentences,
        "sentence_scores": sentence_results,
    }
