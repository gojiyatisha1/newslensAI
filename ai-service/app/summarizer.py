import os
import re
import requests
from typing import Dict, Any, List

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

def summarize_article(title: str, content: str, publisher: str = "Indian News") -> Dict[str, Any]:
    """
    Generate an AI-powered executive summary of an Indian news story.
    Uses Gemini API if available, else NLP extractive ranking.
    """
    full_text = f"{title}\n{content or ''}"

    if GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
            prompt = (
                f"You are NewsLens AI, an objective news intelligence engine. "
                f"Summarize this Indian news article reported by {publisher} into 3 concise factual bullet points and 1 core takeaway. "
                f"Article Title: {title}\n"
                f"Article Content: {content}\n"
                f"Format your response as:\n"
                f"BULLETS:\n- Bullet 1\n- Bullet 2\n- Bullet 3\n"
                f"TAKEAWAY: [one sentence summary]"
            )
            payload = {"contents": [{"parts": [{"text": prompt}]}]}
            res = requests.post(url, json=payload, timeout=8)
            if res.status_code == 200:
                data = res.json()
                text_response = data["candidates"][0]["content"]["parts"][0]["text"]
                
                # Parse structured output
                bullets = [line.strip("- *• ") for line in text_response.split("\n") if line.strip().startswith(("-", "*", "•"))]
                takeaway_match = re.search(r"TAKEAWAY:\s*(.*)", text_response, re.IGNORECASE)
                takeaway = takeaway_match.group(1).strip() if takeaway_match else title

                return {
                    "bulletPoints": bullets[:3] if len(bullets) >= 2 else [title, f"Reported by {publisher}."],
                    "keyTakeaway": takeaway,
                    "tone": "Factual Newsroom Analysis",
                    "publisher": publisher,
                }
        except Exception:
            pass  # Fallback to local NLP

    # Local NLP Fallback
    raw_sentences = re.split(r'(?<=[.?!])\s+', full_text)
    sentences = [s.strip() for s in raw_sentences if len(s.strip()) > 25]

    bullets = sentences[:3] if len(sentences) >= 3 else [
        title,
        f"Coverage provided by {publisher}.",
        "Ongoing reporting continues across Indian national media."
    ]

    return {
      "bulletPoints": bullets,
      "keyTakeaway": sentences[0] if sentences else title,
      "tone": "Objective News Reporting",
      "publisher": publisher,
    }
