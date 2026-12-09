import re
from typing import List

STOPWORDS = {
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'been', 'will',
    'are', 'was', 'were', 'about', 'over', 'into', 'under', 'amid', 'which',
    'their', 'there', 'what', 'when', 'where', 'while', 'after', 'before', 'says',
    'said', 'also', 'more', 'than', 'them', 'these', 'those', 'some', 'such'
}

def extract_keywords(text: str, max_keywords: int = 10) -> List[str]:
    """
    Extract high-value topical keywords and named entities from article content.
    """
    if not text:
        return []

    # Clean punctuation and find capitalized phrases or notable tokens
    clean = re.sub(r'[^a-zA-Z0-9\s]', ' ', text)
    tokens = clean.split()

    frequency = {}
    for word in tokens:
        w_lower = word.lower()
        if len(w_lower) > 3 and w_lower not in STOPWORDS:
            frequency[w_lower] = frequency.get(w_lower, 0) + 1

    # Sort tokens by frequency
    sorted_keywords = sorted(frequency.items(), key=lambda x: x[1], reverse=True)
    return [kw[0].capitalize() for kw in sorted_keywords[:max_keywords]]
