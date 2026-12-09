from typing import List, Dict, Any
from .keyword_extractor import extract_keywords

def match_articles(base_article: Dict[str, Any], candidate_articles: List[Dict[str, Any]], min_overlap: int = 1) -> List[Dict[str, Any]]:
    """
    Match related articles across publishers based on topic, keywords, and entities.
    """
    base_title = base_article.get("title", "")
    base_desc = base_article.get("description", "")
    base_pub = (base_article.get("publisher", "") or "").lower()
    base_category = base_article.get("category", "")

    base_keywords = set([k.lower() for k in extract_keywords(f"{base_title} {base_desc}", max_keywords=15)])

    matched = []

    for art in candidate_articles:
        art_pub = (art.get("publisher", "") or "").lower()
        art_title = art.get("title", "")

        # Skip exact duplicate from identical publisher
        if art_pub == base_pub and art_title == base_title:
            continue

        art_text = f"{art_title} {art.get('description', '')}"
        art_keywords = set([k.lower() for k in extract_keywords(art_text, max_keywords=15)])

        overlap = base_keywords.intersection(art_keywords)
        score = len(overlap)

        if art.get("category") == base_category:
            score += 1

        if score >= min_overlap:
            matched.append({
                **art,
                "similarity_score": score,
                "shared_keywords": list(overlap),
            })

    # Sort descending by match score
    matched.sort(key=lambda x: x["similarity_score"], reverse=True)
    return matched[:6]
