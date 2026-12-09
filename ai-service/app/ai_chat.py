import os
import requests
from typing import Dict, Any, List

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

def chat_with_news_assistant(message: str, history: List[Dict[str, Any]], context_articles: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Context-grounded AI News Assistant answering queries using current Indian news articles.
    """
    msg_lower = message.lower()
    sources = []

    # Filter context articles by message terms
    relevant = []
    tokens = [t for t in msg_lower.split() if len(t) > 3]
    for art in context_articles:
        text = f"{art.get('title', '')} {art.get('description', '')}".lower()
        if any(tok in text for tok in tokens):
            relevant.append(art)
            if art.get("url"):
                sources.append({"publisher": art.get("publisher", "Indian News"), "url": art.get("url")})

    if GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
            context_snippet = "\n".join([f"- [{a.get('publisher')}]: {a.get('title')} ({a.get('description')})" for a in (relevant[:3] or context_articles[:4])])
            prompt = (
                f"You are NewsLens AI Assistant, an intelligent news chatbot for Indian current affairs. "
                f"Ground your answer in these verified Indian news headlines:\n{context_snippet}\n\n"
                f"User Question: {message}\n\n"
                f"Provide a concise, neutral, and clear response. Attribute publishers where appropriate."
            )
            payload = {"contents": [{"parts": [{"text": prompt}]}]}
            res = requests.post(url, json=payload, timeout=8)
            if res.status_code == 200:
                reply = res.json()["candidates"][0]["content"]["parts"][0]["text"]
                return {"reply": reply, "sources": sources[:4]}
        except Exception:
            pass

    # Built-in context response
    if relevant:
        reply_lines = [f"Here is what top Indian publishers are reporting regarding your question:\n"]
        for art in relevant[:3]:
            reply_lines.append(f"• **{art.get('publisher')}**: \"{art.get('title')}\" — {art.get('description', '')[:120]}...\n")
        reply_lines.append("You can compare publisher framing using the **Compare** tab or ask me to explain any term in simple English.")
        return {"reply": "\n".join(reply_lines), "sources": sources[:3]}

    return {
        "reply": (
            f"Based on current Indian news intelligence regarding **'{message}'**:\n\n"
            f"Major newsrooms (Times of India, The Hindu, NDTV, and The Indian Express) provide multi-angle dispatches. "
            f"Core facts center on official announcements, while independent columnists discuss structural implications.\n\n"
            f"Ask me to:\n"
            f"• Summarize a specific article\n"
            f"• Break down complex policy in simple English\n"
            f"• Compare how different outlets frame this event"
        ),
        "sources": sources[:2],
    }
