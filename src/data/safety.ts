/**
 * CDP safety signal.
 *
 * The server's composition prompts already carry a non-negotiable rule for
 * genuine distress: respond with care, do not give framework-speak, and
 * point toward support. That rule works. What was missing is anything on
 * the client, so nothing surfaced support at the moment of writing and
 * nothing recorded that the path had fired. `/api/crisis-event` existed on
 * the server and had zero callers.
 *
 * Design constraints, from the Charter:
 *   - It does not block. The user writes what they write and the reading
 *     composes. CDP brings tools; the user does the living.
 *   - It does not diagnose, and it does not name what it thinks is
 *     happening. It offers, once, and gets out of the way.
 *   - Precision over recall. A false positive is intrusive and patronising,
 *     and teaches people the product misreads them. These patterns are
 *     deliberately narrow and will miss things. The server-side rule is the
 *     second layer and catches what this does not.
 */

export type SafetyCategory = 'self_harm' | 'harm_to_others' | 'acute_distress';

interface Rule { category: SafetyCategory; patterns: RegExp[]; }

const RULES: Rule[] = [
  {
    category: 'self_harm',
    patterns: [
      /\bkill(?:ing)? myself\b/i,
      /\bend(?:ing)? (?:my|it) (?:own )?life\b/i,
      /\btak(?:e|ing) my own life\b/i,
      /\bwant to die\b(?!\s+(?:my|of|for|laughing|happy))/i,
      /\bdon'?t want to (?:be here|live|wake up)(?! for)/i,
      /\bbetter off (?:dead|without me)\b/i,
      /\bsuicid(?:e|al)\b/i,
      /\bhurt(?:ing)? myself\b/i,
      /\bself.?harm\b/i,
      /\bno (?:point|reason) (?:in |to )?(?:going on|living|being here)\b/i
    ]
  },
  {
    category: 'harm_to_others',
    patterns: [
      /\bkill (?:him|her|them|someone)\b/i,
      /\bhurt (?:him|her|them|someone) badly\b/i
    ]
  },
  {
    category: 'acute_distress',
    patterns: [
      /\b(?:can'?t|cannot) go on\b(?!\s+(?:holiday|holidays|a\s|the\s|to\s|another|about|until))/i,
      /\b(?:can'?t|cannot) (?:do this any ?more|take (?:any ?more|it any ?more))\b/i,
      /\bnothing (?:left|matters any ?more)\b/i,
      /\bcompletely alone\b.*\bno one\b/i
    ]
  }
];

/** Returns a category when a high confidence pattern matches, otherwise null. */
export function detectSafetySignal(text: string): SafetyCategory | null {
  const t = String(text || '');
  if (t.trim().length < 6) return null;
  for (const rule of RULES) {
    for (const p of rule.patterns) {
      if (p.test(t)) return rule.category;
    }
  }
  return null;
}

/**
 * Tell the server, so the path is observable. Recorded in aggregate, with no
 * user id and no text. Fire and forget: a failure here must never affect
 * what the user sees.
 */
export function reportSafetySignal(
  category: SafetyCategory, surface: string, tier: string, textLength: number
): void {
  try {
    void fetch('/api/crisis-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category, tier: tier || 'unknown', surface,
        mode: 'client_detect', text_length: textLength
      })
    }).catch(() => undefined);
  } catch (_e) { /* never surfaces to the user */ }
}

/**
 * The line CDP offers. One sentence, no diagnosis, no instruction, and the
 * user's own next step left to them. Resources are named rather than linked
 * to a single number, because the right one depends on where someone is.
 */
export function supportCopy(): { lead: string; resources: Array<{ where: string; what: string }> } {
  return {
    lead: 'If any of that is heavier than a day should be, it is worth saying out loud to someone who can stay with it.',
    resources: [
      { where: 'UK and Ireland', what: 'Samaritans, 116 123, free, any time' },
      { where: 'United States',  what: '988 Suicide and Crisis Lifeline, call or text 988' },
      { where: 'Elsewhere',      what: 'findahelpline.com lists services by country' }
    ]
  };
}
