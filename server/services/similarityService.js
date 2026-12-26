import Bug from '../models/Bug.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
  'not', 'but', 'have', 'has', 'had', 'when', 'while', 'does', 'into', 'your',
  'our', 'their', 'there', 'here', 'been', 'will', 'would', 'should', 'could',
  'cannot', 'page', 'app', 'user', 'users', 'bug', 'issue', 'error', 'problem',
]);

export function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STOP_WORDS.has(tok));
}

export function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function cosineSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, countA] of freqA) {
    magA += countA * countA;
    if (freqB.has(term)) dot += countA * freqB.get(term);
  }
  for (const countB of freqB.values()) {
    magB += countB * countB;
  }

  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export function computeTextSimilarity(textA, textB) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  const cosine = cosineSimilarity(tokensA, tokensB);
  const jaccard = jaccardSimilarity(tokensA, tokensB);
  // Weighted blend favoring cosine for longer reports while retaining Jaccard overlap
  return Math.round((cosine * 0.65 + jaccard * 0.35) * 100);
}

export async function findSimilarBugs({
  projectId,
  title = '',
  description = '',
  excludeBugId = null,
  minScore = 25,
  limit = 5,
}) {
  const candidateText = `${title} ${description}`.trim();
  if (tokenize(candidateText).length < 2) {
    return [];
  }

  const filter = { project: projectId };
  if (excludeBugId) {
    filter._id = { $ne: excludeBugId };
  }

  const existing = await Bug.find(filter)
    .select('bugId title description status priority category createdAt')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const matches = [];
  for (const bug of existing) {
    const score = computeTextSimilarity(
      candidateText,
      `${bug.title} ${bug.description}`
    );
    if (score >= minScore) {
      matches.push({
        _id: bug._id,
        bugId: bug.bugId,
        title: bug.title,
        status: bug.status,
        priority: bug.priority,
        category: bug.category,
        similarityScore: score,
        createdAt: bug.createdAt,
      });
    }
  }

  return matches
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit);
}
