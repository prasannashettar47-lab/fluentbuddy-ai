const USER_ID_KEY = 'fluentbuddy_user_id';
const MISTAKES_KEY = 'fluentbuddy_mistakes';
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function getOrCreateUserId() {
  if (typeof window === 'undefined') return 'anon-server';
  let userId = localStorage.getItem(USER_ID_KEY);
  if (!userId) {
    userId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `fb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(USER_ID_KEY, userId);
  }
  return userId;
}

export function getAllMistakes() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Saves an extracted mistake to localStorage (`fluentbuddy_mistakes`)
 * and provides a drop-in hook for Supabase persistence later.
 */
export async function saveMistake(mistakeObj) {
  if (
    !mistakeObj ||
    !mistakeObj.original ||
    !mistakeObj.corrected ||
    !mistakeObj.mistake_type
  ) {
    return null;
  }

  const userId = getOrCreateUserId();
  const record = {
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    original: String(mistakeObj.original).trim(),
    corrected: String(mistakeObj.corrected).trim(),
    mistake_type: String(mistakeObj.mistake_type).trim(),
    explanation: String(mistakeObj.explanation || '').trim(),
    created_at: new Date().toISOString()
  };

  const existing = getAllMistakes();
  const updated = [record, ...existing].slice(0, 200);
  localStorage.setItem(MISTAKES_KEY, JSON.stringify(updated));

  // TODO (Supabase integration):
  // await supabase.from('mistakes').insert([record]);

  return record;
}

export function getTopMistakesThisWeek(limit = 3) {
  const cutoff = Date.now() - ONE_WEEK_MS;
  const recent = getAllMistakes().filter((item) => {
    const ts = new Date(item.created_at).getTime();
    return !Number.isNaN(ts) && ts >= cutoff;
  });

  const grouped = {};
  for (const item of recent) {
    const key = item.mistake_type || 'Grammar';
    if (!grouped[key]) {
      grouped[key] = {
        mistake_type: key,
        count: 0,
        examples: []
      };
    }
    grouped[key].count += 1;
    if (grouped[key].examples.length < 3) {
      grouped[key].examples.push({
        original: item.original,
        corrected: item.corrected
      });
    }
  }

  return Object.values(grouped)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}