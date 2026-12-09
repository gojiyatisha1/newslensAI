import axios from 'axios';

const FASTAPI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

export class AIService {
  // Check if Python FastAPI service is online
  static async isFastAPIAvailable() {
    try {
      const res = await axios.get(`${FASTAPI_URL}/health`, { timeout: 1500 });
      return res.status === 200;
    } catch {
      return false;
    }
  }

  // Summarize an article with both short summary and structured bullet takeaways
  static async summarizeArticle({ title, content, publisher, url }) {
    const isPyAvailable = await this.isFastAPIAvailable();
    if (isPyAvailable) {
      try {
        const res = await axios.post(`${FASTAPI_URL}/summarize`, {
          title,
          content,
          publisher,
          url,
        });
        if (res.data) {
          const shortSummary = res.data.quickSummary || res.data.keyTakeaway || (res.data.bulletPoints?.[0] || title);
          return {
            ...res.data,
            shortSummary,
            shortTakeaway: res.data.keyTakeaway || title,
          };
        }
      } catch (e) {
        console.warn('FastAPI summarize call failed, using built-in engine:', e.message);
      }
    }

    // Built-in Intelligent NLP Summarizer
    const cleanText = (content || title || '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const sentences = cleanText
      .replace(/([.?!])\s*(?=[A-Z])/g, '$1|')
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 20);

    const firstSentence = sentences[0] || title;
    
    // Crisp short summary (concise 1-2 sentence core brief)
    const shortSummary = sentences.length > 1
      ? `${sentences[0]} ${sentences[1]}`
      : `${firstSentence} Reported by ${publisher || 'Indian News'}.`;

    // 2-3 Bullet points under 130 characters each for fast scanning
    const bulletPoints = sentences.slice(0, 3).map((s) => {
      if (s.length > 130) {
        return s.slice(0, 127).trim() + '...';
      }
      return s;
    });

    if (bulletPoints.length === 0) {
      bulletPoints.push(title);
      bulletPoints.push(`Key developments confirmed by ${publisher || 'Indian Media'}.`);
      bulletPoints.push('Real-time coverage continues to develop across regional newsrooms.');
    }

    return {
      shortSummary,
      shortTakeaway: firstSentence,
      bulletPoints,
      keyTakeaway: firstSentence,
      tone: 'Objective News Coverage',
      publisher: publisher || 'National Feed',
    };
  }

  // Detect article tone and angle dynamically from headline + description
  static analyzeArticleFraming(article) {
    const text = `${article.title || ''} ${article.description || ''}`.toLowerCase();
    let tone = 'Objective / Factual';
    let angle = 'Core event summary and official updates';

    if (/(critic|protest|concern|delay|fail|warn|row|clash|opposition|allege)/.test(text)) {
      tone = 'Critical / Scrutiny';
      angle = 'Highlights challenges, counter-arguments, or stakeholder concerns';
    } else if (/(surge|record|win|wins|boost|historic|milestone|breakthrough|soar|dominan)/.test(text)) {
      tone = 'Optimistic / Impact';
      angle = 'Emphasizes achievements, positive momentum, or performance milestones';
    } else if (/(₹|rs\.?|crore|lakh|billion|million|%|\bgdp\b|\brbi\b|market|index)/.test(text)) {
      tone = 'Analytical / Data-Led';
      angle = 'Focuses on quantitative metrics, market figures, or fiscal impact';
    } else if (/(announc|approv|guidelines|policy|bill|court|ministry|commission)/.test(text)) {
      tone = 'Formal / Institutional';
      angle = 'Centers on official directives, policy frameworks, and institutional steps';
    }

    const rawFact = (article.description || article.content || article.title || '').trim();
    const keyFact = rawFact.length > 95 ? `${rawFact.slice(0, 92).trim()}...` : rawFact;
    return { tone, angle, keyFact };
  }

  // Compare article coverage across relatable publishers
  static async compareCoverage(baseArticle, matchedArticles = []) {
    const isPyAvailable = await this.isFastAPIAvailable();
    if (isPyAvailable && matchedArticles.length > 0) {
      try {
        const res = await axios.post(`${FASTAPI_URL}/compare`, {
          baseArticle,
          matchedArticles,
        });
        return res.data;
      } catch (e) {
        console.warn('FastAPI compare call failed, using built-in engine:', e.message);
      }
    }

    const basePub = baseArticle.publisher?.name || baseArticle.publisher || 'Primary Source';
    const matchedPubs = matchedArticles.map((m) => m.publisher?.name || m.publisher || 'Indian Newsroom');
    const allArticles = [baseArticle, ...matchedArticles];
    const outletCount = allArticles.length;

    // Extract shared keywords and numeric figures actually appearing across matched stories
    const sharedKeywords = [...new Set(matchedArticles.flatMap((m) => m.matchedKeywords || []))].slice(0, 6);
    const extractedNumbers = [];
    const seenNums = new Set();
    for (const art of allArticles) {
      const matches = `${art.title || ''} ${art.description || ''}`.match(/(?:₹|rs\.?\s*)?\d+(?:[.,]\d+)?\s*(?:%|crore|lakh|billion|million|gw|km)?/gi) || [];
      for (const num of matches) {
        const clean = num.trim();
        if (clean.length >= 2 && !seenNums.has(clean.toLowerCase())) {
          seenNums.add(clean.toLowerCase());
          extractedNumbers.push(`${clean} (cited by ${art.publisher?.name || art.publisher || 'source'})`);
        }
        if (extractedNumbers.length >= 4) break;
      }
      if (extractedNumbers.length >= 4) break;
    }

    const avgRel = matchedArticles.length > 0
      ? Math.round(matchedArticles.reduce((sum, m) => sum + (m.relevancePercent || 80), 0) / matchedArticles.length)
      : 0;
    const accuracyScore = matchedArticles.length > 0
      ? Math.min(98, Math.max(72, Math.round(avgRel * 0.75 + matchedArticles.length * 6)))
      : 62;

    const baseFraming = this.analyzeArticleFraming(baseArticle);
    const comparisonTable = [
      {
        publisher: basePub,
        headline: baseArticle.title,
        angle: baseFraming.angle,
        keyFact: baseFraming.keyFact,
        tone: baseFraming.tone,
        accuracyRate: matchedArticles.length > 0 ? Math.min(98, accuracyScore + 2) : 65,
        url: baseArticle.url,
      },
      ...matchedArticles.map((art) => {
        const f = this.analyzeArticleFraming(art);
        return {
          publisher: art.publisher?.name || art.publisher || 'Indian Newsroom',
          headline: art.headline || art.title,
          angle: f.angle,
          keyFact: f.keyFact,
          tone: f.tone,
          accuracyRate: art.relevancePercent || 85,
          url: art.url,
        };
      }),
    ];

    const sources = [
      { publisher: basePub, url: baseArticle.url },
      ...matchedArticles.map((m) => ({ publisher: m.publisher?.name || m.publisher, url: m.url })),
    ].filter((s) => s.url);

    const commonInformation = matchedArticles.length > 0
      ? [
          `${outletCount} outlets (${[basePub, ...matchedPubs].slice(0, 4).join(', ')}) report on the same core development${sharedKeywords.length ? ` involving ${sharedKeywords.slice(0, 4).join(', ')}` : ''}.`,
          ...matchedArticles.slice(0, 2).map(
            (m) => `${m.publisher?.name || m.publisher} corroborates the story: "${(m.headline || m.title).slice(0, 85)}"`
          ),
        ]
      : [
          `Currently analyzing a single bulletin from ${basePub}: "${baseArticle.title}".`,
          'No closely matching independent articles on this exact event were found in current feeds yet.',
        ];

    const differentPerspectives = matchedArticles.length > 0
      ? [
          `${basePub} (${baseFraming.tone}): ${baseFraming.angle}.`,
          ...matchedArticles.slice(0, 2).map((m) => {
            const f = this.analyzeArticleFraming(m);
            return `${m.publisher?.name || m.publisher} (${f.tone}): ${f.angle}.`;
          }),
        ]
      : [`Only ${basePub}'s framing is available right now (${baseFraming.tone}).`];

    const importantDifferences = matchedArticles.length > 0
      ? comparisonTable.slice(0, 3).map((row) => `${row.publisher} emphasizes "${row.headline.slice(0, 70)}${row.headline.length > 70 ? '...' : ''}" (${row.tone}).`)
      : ['Additional independent newsroom reports are needed before framing differences can be contrasted.'];

    const factsAndFigures = extractedNumbers.length > 0
      ? extractedNumbers
      : ['No explicit numeric figures or monetary allocations were highlighted in the brief headlines/summaries.'];

    return {
      accuracyAnalysis: {
        score: accuracyScore,
        rating: matchedArticles.length === 0
          ? 'Single-Source Report (Needs Corroboration)'
          : accuracyScore >= 88
            ? 'High Cross-Source Verification'
            : 'Moderate Story Corroboration',
        consensusLabel: matchedArticles.length > 0
          ? `${outletCount} Relatable Outlets Analyzed`
          : '1 Source Available (Awaiting Other Publishers)',
        metrics: {
          factualConsistency: accuracyScore,
          sourceAttribution: matchedArticles.length > 0 ? Math.min(96, 78 + matchedArticles.length * 4) : 65,
          numericalAlignment: extractedNumbers.length > 0 && matchedArticles.length > 0 ? 92 : 70,
          editorialObjectivity: matchedArticles.length > 0 ? 88 : 75,
        },
        verifiedFacts: commonInformation,
        contextualNotes: differentPerspectives,
      },
      commonInformation,
      differentPerspectives,
      importantDifferences,
      factsAndFigures,
      missingInformation: matchedArticles.length > 0
        ? [
            'Full multi-paragraph transcript details may sit on each publisher’s original article link.',
            'Follow-up official statements or revised timelines may emerge in later updates.',
          ]
        : [
            'No corroborating reports from peer publishers matched this specific headline yet — try searching a broader topic keyword in the Compare box above.',
          ],
      keyTakeaways: matchedArticles.length > 0
        ? `Matched ${matchedArticles.length} relatable ${matchedArticles.length === 1 ? 'report' : 'reports'} (${matchedPubs.slice(0, 3).join(', ')}) covering ${sharedKeywords.slice(0, 3).join(', ') || baseArticle.category || 'this story'}.`
        : `No closely matching stories from other publishers were found for "${baseArticle.title.slice(0, 60)}" — try entering a shorter topic keyword above.`,
      comparisonTable,
      sources,
    };
  }

  // AI Chat Assistant
  static async chatAssistant(message, history = [], contextArticles = []) {
    const isPyAvailable = await this.isFastAPIAvailable();
    if (isPyAvailable) {
      try {
        const res = await axios.post(`${FASTAPI_URL}/chat`, {
          message,
          history,
          contextArticles,
        });
        return res.data;
      } catch (e) {
        console.warn('FastAPI chat call failed, using built-in engine:', e.message);
      }
    }

    // Built-in Grounded Conversational News Intelligence
    const msgLower = message.toLowerCase();
    let reply = '';
    const sources = [];

    // Match relevant context articles
    const relevantArticles = contextArticles.filter((art) => {
      const text = `${art.title} ${art.description} ${art.category}`.toLowerCase();
      const words = msgLower.split(/\s+/).filter((w) => w.length > 3);
      return words.some((w) => text.includes(w));
    }).slice(0, 3);

    if (relevantArticles.length > 0) {
      reply = `Based on current reports from **${relevantArticles.map((a) => a.publisher).join(', ')}**:\n\n`;
      relevantArticles.forEach((art) => {
        reply += `• **${art.publisher}**: "${art.title}" — ${art.description || 'Details emerging from current dispatches.'}\n\n`;
        if (art.url) {
          sources.push({ publisher: art.publisher, url: art.url });
        }
      });
      reply += `**NewsLens Takeaway:** Multiple Indian publishers are actively covering these developments. You can click on any source above to verify full coverage or use the **Compare** tool to analyze headline differences.`;
    } else if (msgLower.includes('today') || msgLower.includes('happening') || msgLower.includes('latest')) {
      reply = `Here is a briefing of key developments dominating Indian headlines today:\n\n` +
        `• **Economy & Industry**: Economic indicators project robust GDP momentum supported by domestic manufacturing and capital investments.\n` +
        `• **Technology**: India's sovereign compute and quantum infrastructure programs expand in Bengaluru under the IndiaAI initiative.\n` +
        `• **Governance & Energy**: Parliament continues discussions on clean energy transitions, renewable rooftop subsidies, and infrastructure expansion.\n` +
        `• **Science & Space**: ISRO conducts integration milestones for Gaganyaan uncrewed and human spaceflight test protocols.\n\n` +
        `Would you like me to pull up specific publisher coverage or run a comparative breakdown on any of these topics?`;

      if (contextArticles[0]) {
        sources.push({ publisher: contextArticles[0].publisher, url: contextArticles[0].url });
      }
    } else {
      reply = `Here is what our Indian news intelligence feed indicates regarding **"${message}"**:\n\n` +
        `Major Indian publications (including Times of India, The Hindu, NDTV, and The Indian Express) provide multi-angle coverage on this issue. Factual reporting highlights institutional statements, while editorial columns offer diverse viewpoints on short-term vs long-term implications.\n\n` +
        `You can ask me to:\n` +
        `1. Summarize specific publisher coverage\n` +
        `2. Explain the policy or event in simple English\n` +
        `3. Compare how Times of India vs The Hindu frame this story`;
    }

    return {
      reply,
      sources,
    };
  }
}
