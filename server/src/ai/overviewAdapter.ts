import type { InningsState, MatchDetail, MatchOverviewResponse } from '@guess-it/shared';
import { config } from '../config.js';
import { prisma } from '../db.js';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const memoryCache = new Map<string, { data: MatchOverviewResponse; expiresAt: number }>();

export interface StructuredMatchContext {
  title: string;
  teams: [string, string];
  venue: string;
  format: string;
  tournament: string;
  status: string;
  scoreLine: string | null;
  keyStat: string;
}

export function extractStructuredMatchContext(
  match: MatchDetail,
  inningsState: InningsState | null
): StructuredMatchContext {
  const deliveredCount = inningsState
    ? inningsState.completedOvers * 6 + inningsState.ballsInCurrentOver
    : 0;
  const delivered = match.balls.slice(0, deliveredCount);

  const boundaries = delivered.filter((b) => b.boundary === 4 || b.boundary === 6).length;
  const sixes = delivered.filter((b) => b.boundary === 6).length;

  let scoreLine: string | null = null;
  let keyStat = `Opening matchup: ${match.openingBatters[0]} facing ${match.openingBowler} in a ${match.totalOvers}-over contest`;

  if (match.status === 'live' && inningsState) {
    if (deliveredCount > 0) {
      scoreLine = `${inningsState.battingSide} ${inningsState.score}/${inningsState.wickets} (${inningsState.overs} overs, RR ${inningsState.runRate})`;
      keyStat = `${boundaries} boundaries (${sixes} sixes) scored so far; ${inningsState.currentBatter} at the crease against ${inningsState.currentBowler}`;
    } else {
      scoreLine = `${inningsState.battingSide} 0/0 (0.0 overs) — Play about to begin`;
    }
  } else if (match.status === 'completed' && match.balls.length > 0) {
    const totalRuns = match.balls.reduce((s, b) => s + b.runs + b.extras, 0);
    const totalWickets = match.balls.filter((b) => b.wicket).length;
    const totalBoundaries = match.balls.filter((b) => b.boundary !== null).length;
    scoreLine = `${match.teams[0]} finished on ${totalRuns}/${totalWickets} in ${match.totalOvers}.0 overs`;
    keyStat = `${totalBoundaries} boundaries struck across ${match.balls.length} deliveries`;
  } else if (match.status === 'upcoming') {
    keyStat = `Scheduled ${match.format} fixture featuring ${match.openingBatters[0]} and ${match.openingBowler}`;
  }

  return {
    title: match.title,
    teams: match.teams,
    venue: match.venue,
    format: match.format,
    tournament: match.tournament,
    status: match.status,
    scoreLine,
    keyStat,
  };
}

export function buildDeterministicOverview(ctx: StructuredMatchContext): string {
  const statusLabel =
    ctx.status === 'live'
      ? ctx.scoreLine
        ? `Live now: ${ctx.scoreLine}`
        : 'Live now'
      : ctx.status === 'completed'
      ? ctx.scoreLine
        ? `Final: ${ctx.scoreLine}`
        : 'Completed'
      : `Upcoming ${ctx.format} clash`;

  return `${ctx.teams[0]} vs ${ctx.teams[1]} at ${ctx.venue}. ${statusLabel}. Watch for ${ctx.keyStat}.`;
}

export interface LLMProviderAdapter {
  isConfigured(): boolean;
  generateText(systemPrompt: string, userPrompt: string): Promise<string | null>;
}

class EnvLLMProviderAdapter implements LLMProviderAdapter {
  isConfigured(): boolean {
    return Boolean(config.llm.apiKey && config.llm.provider);
  }

  async generateText(systemPrompt: string, userPrompt: string): Promise<string | null> {
    if (!this.isConfigured()) return null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      if (config.llm.provider === 'gemini') {
        const model = config.llm.model || 'gemini-3.5-flash-lite';
        const rawBase = (
          config.llm.baseUrl || 'https://generativelanguage.googleapis.com/v1beta'
        )
          .replace(/\/+$/, '')
          .replace(/\/openai$/i, '');
        const url = `${rawBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.llm.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 220 },
          }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          console.error(`[LLM] Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
          return null;
        }
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        return text || null;
      }

      // Default OpenAI-compatible provider
      const model = config.llm.model || 'gpt-4o-mini';
      const base = (config.llm.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.llm.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.6,
          max_tokens: 220,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error(`[LLM] OpenAI-compatible API error (${res.status}): ${errText.slice(0, 200)}`);
        return null;
      }
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      return text || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const llmAdapter: LLMProviderAdapter = new EnvLLMProviderAdapter();

export async function getMatchOverview(
  match: MatchDetail,
  inningsState: InningsState | null
): Promise<MatchOverviewResponse> {
  const now = Date.now();
  const cachedMem = memoryCache.get(match.id);
  if (cachedMem && cachedMem.expiresAt > now) {
    return { ...cachedMem.data, scoreStrip: inningsState };
  }

  const cachedDb = await prisma.matchOverviewCache.findUnique({
    where: { matchId: match.id },
  });
  if (cachedDb && now - cachedDb.generatedAt.getTime() < CACHE_TTL_MS) {
    const response: MatchOverviewResponse = {
      matchId: match.id,
      overview: cachedDb.overview,
      source: cachedDb.source === 'llm' ? 'llm' : 'template',
      generatedAt: cachedDb.generatedAt.toISOString(),
      scoreStrip: inningsState,
    };
    memoryCache.set(match.id, {
      data: response,
      expiresAt: cachedDb.generatedAt.getTime() + CACHE_TTL_MS,
    });
    return response;
  }

  const ctx = extractStructuredMatchContext(match, inningsState);
  let overview = buildDeterministicOverview(ctx);
  let source: 'llm' | 'template' = 'template';

  if (llmAdapter.isConfigured()) {
    const systemPrompt =
      'You are an energetic cricket broadcast commentator. Narrate ONLY the structured match fields provided by the user in 3 to 4 crisp sentences. Do not invent any statistics, players, scores, or results. Never mention gambling, betting, odds, or money.';
    const userPrompt = JSON.stringify({
      teams: ctx.teams,
      venue: ctx.venue,
      format: ctx.format,
      tournament: ctx.tournament,
      status: ctx.status,
      currentScore: ctx.scoreLine,
      keyStatFromFeed: ctx.keyStat,
    });

    const llmText = await llmAdapter.generateText(systemPrompt, userPrompt);
    if (llmText) {
      overview = llmText;
      source = 'llm';
    }
  }

  const generatedAt = new Date();
  await prisma.matchOverviewCache.upsert({
    where: { matchId: match.id },
    create: {
      matchId: match.id,
      overview,
      source,
      generatedAt,
    },
    update: {
      overview,
      source,
      generatedAt,
    },
  });

  const response: MatchOverviewResponse = {
    matchId: match.id,
    overview,
    source,
    generatedAt: generatedAt.toISOString(),
    scoreStrip: inningsState,
  };
  memoryCache.set(match.id, {
    data: response,
    expiresAt: now + CACHE_TTL_MS,
  });

  return response;
}
