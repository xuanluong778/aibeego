/**
 * Anti-Copyright & Transformative Originality Guard for "Góc nhìn & Chính kiến".
 *
 * Ensures generated opinion posts and camera scripts ONLY use video/article content as
 * background inspiration for the author's own distinct perspective — never copying verbatim
 * voiceover lines, chronological retellings, or signature clauses that could trigger
 * social platform copyright / unoriginal-content / duplicate-content flags.
 */

export type OriginalityEvaluation = {
  /** 0–100 originality score compared against the raw source video/content (100 = 0% overlap) */
  score: number;
  /** Percentage (0–100, 1 decimal) of 7-syllable Vietnamese shingles overlapping with source */
  shingleOverlapPct: number;
  /** Longest contiguous verbatim syllable sequence shared with the source */
  maxVerbatimSyllables: number;
  /** Verbatim clauses (>= 12 syllables) detected as copied from the source */
  copiedPhrases: string[];
  /** True when overlap and verbatim run length are safely below copyright/reup thresholds */
  isCopyrightSafe: boolean;
  /** True if an automatic anti-copyright rewrite pass was triggered */
  autoRewritten?: boolean;
};

const INTERNAL_SOURCE_MARKERS = [
  /Nội dung chữ\/tiêu đề xuất hiện trong video\s*:/gi,
  /Lời kể\s*&\s*nội dung nói trong video\s*:/gi,
  /Bối cảnh hình ảnh trong video\s*:/gi,
  /Dòng trạng thái đăng kèm video\s*:/gi,
  /\[Transcript\]/gi,
];

/**
 * Strips internal extraction labels and breath marks so overlap measurement compares pure prose.
 */
export function stripSourceExtractionMarkers(raw?: string | null): string {
  let out = (raw ?? '').trim();
  if (!out) return '';
  for (const re of INTERNAL_SOURCE_MARKERS) {
    out = out.replace(re, ' ');
  }
  return out
    .replace(/\s*\/\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tokenizes Vietnamese text into normalized lowercase syllable/word tokens.
 */
export function tokenizeVietnamese(raw?: string | null): string[] {
  const cleaned = stripSourceExtractionMarkers(raw)
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned.split(' ').filter(Boolean);
}

/**
 * Evaluates how original `candidateText` is relative to `rawSourceText`.
 * - Uses 7-syllable Vietnamese shingles (~3.5–4 compound Vietnamese words).
 * - Flags any contiguous verbatim run >= 12 syllables (~6+ compound words) so proper names
 *   (e.g. "Học viện Kỹ thuật Quân sự", 6 syllables) are permitted as factual topic references,
 *   while any copied sentence/clause from a video voiceover is caught immediately.
 */
export function evaluateOriginalityAgainstSource(
  candidateText: string,
  rawSourceText?: string | null,
): OriginalityEvaluation {
  const sourceTokens = tokenizeVietnamese(rawSourceText);
  const candidateTokens = tokenizeVietnamese(candidateText);

  if (sourceTokens.length < 25 || candidateTokens.length < 15) {
    return {
      score: 100,
      shingleOverlapPct: 0,
      maxVerbatimSyllables: 0,
      copiedPhrases: [],
      isCopyrightSafe: true,
    };
  }

  const SHINGLE_LEN = 7;
  const VERBATIM_CLAUSE_MIN = 12;

  const sourceShingles = new Set<string>();
  for (let i = 0; i <= sourceTokens.length - SHINGLE_LEN; i++) {
    sourceShingles.add(sourceTokens.slice(i, i + SHINGLE_LEN).join(' '));
  }

  let totalCandidateShingles = 0;
  let matchedShingles = 0;
  for (let i = 0; i <= candidateTokens.length - SHINGLE_LEN; i++) {
    totalCandidateShingles += 1;
    const sh = candidateTokens.slice(i, i + SHINGLE_LEN).join(' ');
    if (sourceShingles.has(sh)) {
      matchedShingles += 1;
    }
  }

  const overlapRatio = totalCandidateShingles > 0 ? matchedShingles / totalCandidateShingles : 0;
  const shingleOverlapPct = Math.round(overlapRatio * 1000) / 10;

  // Find longest common contiguous runs using anchor lookup on 6-token prefixes
  const prefixIndex = new Map<string, number[]>();
  const ANCHOR = 6;
  for (let i = 0; i <= sourceTokens.length - ANCHOR; i++) {
    const key = sourceTokens.slice(i, i + ANCHOR).join(' ');
    const list = prefixIndex.get(key);
    if (list) {
      if (list.length < 12) list.push(i);
    } else {
      prefixIndex.set(key, [i]);
    }
  }

  let maxVerbatimSyllables = 0;
  const copiedSet = new Set<string>();

  let idx = 0;
  while (idx <= candidateTokens.length - ANCHOR) {
    const key = candidateTokens.slice(idx, idx + ANCHOR).join(' ');
    const positions = prefixIndex.get(key);
    if (!positions) {
      idx += 1;
      continue;
    }
    let bestLen = ANCHOR;
    for (const pos of positions) {
      let len = ANCHOR;
      while (
        idx + len < candidateTokens.length &&
        pos + len < sourceTokens.length &&
        candidateTokens[idx + len] === sourceTokens[pos + len]
      ) {
        len += 1;
      }
      if (len > bestLen) bestLen = len;
    }
    if (bestLen > maxVerbatimSyllables) {
      maxVerbatimSyllables = bestLen;
    }
    if (bestLen >= VERBATIM_CLAUSE_MIN) {
      copiedSet.add(candidateTokens.slice(idx, idx + Math.min(bestLen, 18)).join(' '));
      idx += bestLen;
    } else {
      idx += 1;
    }
  }

  const copiedPhrases = [...copiedSet].slice(0, 8);
  const runPenalty =
    maxVerbatimSyllables >= VERBATIM_CLAUSE_MIN
      ? (maxVerbatimSyllables - (VERBATIM_CLAUSE_MIN - 2)) * 3
      : 0;
  const rawScore = 100 - Math.round(overlapRatio * 180 + runPenalty);
  const score = Math.max(0, Math.min(100, rawScore));

  const isCopyrightSafe =
    shingleOverlapPct <= 8.0 &&
    maxVerbatimSyllables < VERBATIM_CLAUSE_MIN &&
    copiedPhrases.length === 0;

  return {
    score,
    shingleOverlapPct,
    maxVerbatimSyllables,
    copiedPhrases,
    isCopyrightSafe,
  };
}

/**
 * Combines evaluations of both `facebookPost` and `videoScript` (taking the stricter/lower bound)
 * so both written content and camera script are guaranteed copyright-safe.
 */
export function evaluatePairOriginality(
  pair: { facebookPost: string; videoScript: string },
  rawSourceText?: string | null,
): OriginalityEvaluation {
  const postEval = evaluateOriginalityAgainstSource(pair.facebookPost, rawSourceText);
  const scriptEval = evaluateOriginalityAgainstSource(pair.videoScript, rawSourceText);

  const mergedCopied = [...new Set([...postEval.copiedPhrases, ...scriptEval.copiedPhrases])].slice(
    0,
    8,
  );

  return {
    score: Math.min(postEval.score, scriptEval.score),
    shingleOverlapPct: Math.max(postEval.shingleOverlapPct, scriptEval.shingleOverlapPct),
    maxVerbatimSyllables: Math.max(postEval.maxVerbatimSyllables, scriptEval.maxVerbatimSyllables),
    copiedPhrases: mergedCopied,
    isCopyrightSafe: postEval.isCopyrightSafe && scriptEval.isCopyrightSafe,
  };
}

/**
 * Extracts signature clauses (9–14 syllables) from a long video transcript / source text
 * to show the LLM as explicit NEGATIVE EXAMPLES ("Forbidden verbatim phrases — do not copy").
 */
export function extractSignaturePhrasesToAvoid(
  rawSourceText?: string | null,
  maxItems = 8,
): string[] {
  const cleaned = stripSourceExtractionMarkers(rawSourceText);
  if (!cleaned) return [];

  const clauses = cleaned
    .split(/[.!?\n;]+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => {
      const words = s.split(' ').filter(Boolean);
      return words.length >= 9 && words.length <= 24;
    });

  const picked: string[] = [];
  const seen = new Set<string>();
  const step = Math.max(1, Math.floor(clauses.length / Math.max(1, maxItems)));

  for (let i = 0; i < clauses.length && picked.length < maxItems; i += step) {
    const words = clauses[i]!.split(' ').filter(Boolean);
    const snippet = words.slice(0, 14).join(' ');
    const key = snippet.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      picked.push(snippet);
    }
  }
  return picked;
}

/**
 * Prepares a de-scripted thematic context block for the writer prompt:
 * - Never dumps an 800-word verbatim video voiceover script into the generation prompt when a
 *   distilled summary exists (preventing the LLM from retelling or lifting sentences).
 * - If the user pasted raw long text directly without running `/analyze` first, abstracts only
 *   non-contiguous high-level context snippets instead of feeding the full script line-by-line.
 */
export function buildTransformativeContextForPrompt(params: {
  rawSourceText?: string;
  sourceSummary?: string;
  subtopic?: string;
}): {
  thematicContext: string;
  forbiddenSnippets: string[];
  isLongSource: boolean;
} {
  const rawClean = stripSourceExtractionMarkers(params.rawSourceText);
  const rawTokens = tokenizeVietnamese(rawClean);
  const summaryClean = stripSourceExtractionMarkers(params.sourceSummary);
  const isLongSource = rawTokens.length >= 75;

  const forbiddenSnippets = isLongSource ? extractSignaturePhrasesToAvoid(rawClean, 8) : [];

  // Case 1: Long video transcript or article with an analyzed summary -> feed ONLY the distilled summary!
  if (
    isLongSource &&
    summaryClean.length >= 40 &&
    summaryClean !== rawClean.slice(0, summaryClean.length)
  ) {
    return {
      thematicContext: summaryClean.slice(0, 900),
      forbiddenSnippets,
      isLongSource: true,
    };
  }

  // Case 2: User pasted a long article/transcript directly into "Dán nội dung chuyện" without /analyze
  if (isLongSource) {
    const sentences = rawClean
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 20);
    if (sentences.length >= 5) {
      const head = sentences[0] || '';
      const mid = sentences[Math.floor(sentences.length / 2)] || '';
      const tail = sentences[sentences.length - 1] || '';
      const condensed = [head, mid, tail].filter(Boolean).join(' ... ').slice(0, 900);
      return {
        thematicContext: condensed,
        forbiddenSnippets,
        isLongSource: true,
      };
    }
  }

  // Case 3: Short user-typed story / topic idea (< 75 tokens)
  return {
    thematicContext:
      rawClean || summaryClean || (params.subtopic || '').trim() || '(Chưa có ngữ cảnh)',
    forbiddenSnippets: [],
    isLongSource: false,
  };
}
