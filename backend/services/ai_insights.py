"""AI-powered stock insights using Claude Sonnet 4.5 via Emergent Universal Key."""
from __future__ import annotations

import json
import os
import re
from typing import Optional

from emergentintegrations.llm.chat import LlmChat, UserMessage

from core.cache import cache_get, cache_set
from cachetools import TTLCache
from core.logger import get_logger
from models.stock import HistoryResponse, Quote

logger = get_logger("ai_insights")

INSIGHTS_CACHE: TTLCache = TTLCache(maxsize=512, ttl=15 * 60)  # 15 min

SYSTEM_PROMPT = """You are a senior financial analyst at a fintech research desk. You write
concise, professional insights for retail investors. You never give explicit
buy/sell advice; you describe signals and outlooks based on the data presented.

Always respond with VALID JSON ONLY, matching exactly this schema:
{
  "signal": "bullish" | "bearish" | "neutral",
  "confidence": 0.0-1.0,
  "risk_score": 1-10,
  "technical_summary": "string (2-3 sentences)",
  "sentiment": "positive" | "negative" | "mixed" | "neutral",
  "sentiment_summary": "string (1-2 sentences)",
  "short_term_outlook": "string (1 sentence, 1-2 weeks)",
  "long_term_outlook": "string (1 sentence, 6+ months)",
  "key_levels": { "support": number, "resistance": number }
}
No markdown, no commentary outside JSON. Tone: investor-friendly, professional, neutral."""


def _llm() -> Optional[LlmChat]:
    key = (os.environ.get("EMERGENT_LLM_KEY") or "").strip()
    if not key:
        return None
    chat = LlmChat(
        api_key=key,
        session_id="stockwise-insights",
        system_message=SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    return chat


def _build_user_message(quote: Quote, history: HistoryResponse) -> str:
    closes = [c.close for c in history.candles[-30:]] if history.candles else []
    spark = ", ".join(f"{v:.2f}" for v in closes)
    pe = f"{quote.pe_ratio}" if quote.pe_ratio is not None else "n/a"
    sector = quote.sector or "n/a"
    return (
        f"Symbol: {quote.symbol} ({quote.name}). Sector: {sector}. "
        f"Price: ${quote.price:.2f}. Change: {quote.change:+.2f} ({quote.change_percent:+.2f}%). "
        f"Volume: {quote.volume or 'n/a'}. P/E: {pe}. "
        f"52-week range: ${quote.week52_low or 'n/a'} - ${quote.week52_high or 'n/a'}. "
        f"Recent 30 closes: [{spark}]. "
        "Generate the JSON insight now."
    )


def _parse_json(text: str) -> dict:
    # Try direct parse, else extract first {...} block
    try:
        return json.loads(text)
    except Exception:
        pass
    m = re.search(r"\{.*\}", text, re.DOTALL)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    raise ValueError("LLM did not return valid JSON")


def _fallback(quote: Quote) -> dict:
    """Deterministic non-LLM fallback so the UI always renders something."""
    pct = quote.change_percent or 0
    if pct > 1.5:
        signal, sentiment = "bullish", "positive"
    elif pct < -1.5:
        signal, sentiment = "bearish", "negative"
    else:
        signal, sentiment = "neutral", "neutral"
    risk = min(10, max(1, int(round(abs(pct) * 1.2 + 3))))
    support = round(quote.day_low or quote.price * 0.97, 2)
    resistance = round(quote.day_high or quote.price * 1.03, 2)
    return {
        "signal": signal,
        "confidence": 0.5,
        "risk_score": risk,
        "technical_summary": (
            f"{quote.symbol} is trading near ${quote.price:.2f} with a "
            f"{pct:+.2f}% session move. Momentum appears {signal} relative to the prior close."
        ),
        "sentiment": sentiment,
        "sentiment_summary": "Sentiment derived from price action only — no news feed connected.",
        "short_term_outlook": (
            "Price likely to test nearby support/resistance over the next 1-2 weeks."
        ),
        "long_term_outlook": (
            f"Long-term direction tied to {quote.sector or 'sector'} fundamentals and broader market trend."
        ),
        "key_levels": {"support": support, "resistance": resistance},
        "_source": "heuristic",
    }


async def generate_insights(quote: Quote, history: HistoryResponse) -> dict:
    cache_key = f"insights:{quote.symbol.upper()}"
    cached = cache_get(INSIGHTS_CACHE, cache_key)
    if cached is not None:
        return cached

    chat = _llm()
    if chat is None:
        result = _fallback(quote)
        cache_set(INSIGHTS_CACHE, cache_key, result)
        return result

    try:
        msg = UserMessage(text=_build_user_message(quote, history))
        text = await chat.send_message(msg)
        data = _parse_json(text)
        # Light validation / defaulting
        data.setdefault("signal", "neutral")
        data.setdefault("confidence", 0.5)
        data.setdefault("risk_score", 5)
        data["_source"] = "claude-sonnet-4-5"
        cache_set(INSIGHTS_CACHE, cache_key, data)
        return data
    except Exception as e:
        logger.warning("AI insights failed for %s: %s — using heuristic", quote.symbol, e)
        result = _fallback(quote)
        cache_set(INSIGHTS_CACHE, cache_key, result)
        return result
