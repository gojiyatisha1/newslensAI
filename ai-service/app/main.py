from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from .summarizer import summarize_article
from .news_comparison import compare_news_coverage
from .article_matcher import match_articles
from .keyword_extractor import extract_keywords
from .ai_chat import chat_with_news_assistant

app = FastAPI(
    title="NewsLens AI — Python NLP & LLM Microservice",
    description="FastAPI service powering AI Summaries, Cross-Publisher News Comparisons, and News Q&A",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SummarizeRequest(BaseModel):
    title: str
    content: Optional[str] = ""
    publisher: Optional[str] = "Indian News"
    url: Optional[str] = ""

class CompareRequest(BaseModel):
    baseArticle: Dict[str, Any]
    matchedArticles: Optional[List[Dict[str, Any]]] = []

class MatchRequest(BaseModel):
    baseArticle: Dict[str, Any]
    candidateArticles: List[Dict[str, Any]]

class KeywordRequest(BaseModel):
    text: str
    max_keywords: Optional[int] = 10

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Dict[str, Any]]] = []
    contextArticles: Optional[List[Dict[str, Any]]] = []

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "NewsLens AI Python Service",
        "capabilities": ["summarize", "compare", "match", "keywords", "chat"]
    }

@app.post("/summarize")
def summarize_endpoint(req: SummarizeRequest):
    return summarize_article(req.title, req.content or "", req.publisher or "Indian News")

@app.post("/compare")
def compare_endpoint(req: CompareRequest):
    return compare_news_coverage(req.baseArticle, req.matchedArticles or [])

@app.post("/match-articles")
def match_endpoint(req: MatchRequest):
    return match_articles(req.baseArticle, req.candidateArticles)

@app.post("/extract-keywords")
def keywords_endpoint(req: KeywordRequest):
    return {"keywords": extract_keywords(req.text, req.max_keywords or 10)}

@app.post("/chat")
def chat_endpoint(req: ChatRequest):
    return chat_with_news_assistant(req.message, req.history or [], req.contextArticles or [])
