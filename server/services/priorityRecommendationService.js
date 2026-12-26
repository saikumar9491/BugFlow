const RULES = [
  {
    priority: 'Critical',
    patterns: [
      /\bcrash(es|ed|ing)?\b/i,
      /\ball users\b/i,
      /\bdata loss\b/i,
      /\bsecurity (breach|vuln|vulnerability|exploit)\b/i,
      /\bsql injection\b/i,
      /\bxss\b/i,
      /\bpayment(s)? fail(s|ed|ing)?\b/i,
      /\bdouble charge\b/i,
      /\bproduction down\b/i,
      /\boutage\b/i,
      /\bunable to access app\b/i,
    ],
    reason: 'Potential system outage, crash affecting users, security exposure, or payment failure.',
  },
  {
    priority: 'High',
    patterns: [
      /\blogin\b.*\b(fail|broken|unavailable|error|not working)\b/i,
      /\bsign\s?in\b.*\b(fail|broken|unavailable|not working)\b/i,
      /\bauthentication\b/i,
      /\b500\b/,
      /\binternal server error\b/i,
      /\bcannot (submit|save|checkout|register)\b/i,
      /\bblocked\b/i,
      /\btimeout\b/i,
      /\bundefined\b.*\bmap\b/i,
    ],
    reason: 'Core user flow or backend endpoint appears unavailable or failing.',
  },
  {
    priority: 'Medium',
    patterns: [
      /\bsearch\b/i,
      /\bfilter\b/i,
      /\bsort(ing)?\b/i,
      /\bpagination\b/i,
      /\bvalidation\b/i,
      /\bexport\b/i,
      /\bslow\b/i,
      /\bwrong (data|result|count)\b/i,
    ],
    reason: 'Secondary feature behavior or performance issue with likely workaround.',
  },
  {
    priority: 'Low',
    patterns: [
      /\btypo\b/i,
      /\balignment\b/i,
      /\bmisalign(ed)?\b/i,
      /\bspacing\b/i,
      /\bcolor\b/i,
      /\bfont\b/i,
      /\bcosmetic\b/i,
      /\bminor\b/i,
      /\btooltip\b/i,
      /\bpadding\b/i,
    ],
    reason: 'Minor cosmetic or text-layout issue with low functional impact.',
  },
];

export function recommendPriority({
  title = '',
  description = '',
  errorMessage = '',
  category = '',
}) {
  const combined = `${title} ${description} ${errorMessage}`.trim();

  if (category === 'Security Bug' || category === 'Payment Bug') {
    return {
      recommendedPriority: 'Critical',
      reason: `${category} category carries high security or financial risk.`,
      source: 'rule-based',
    };
  }

  for (const rule of RULES) {
    if (rule.patterns.some((re) => re.test(combined))) {
      return {
        recommendedPriority: rule.priority,
        reason: rule.reason,
        source: 'rule-based',
      };
    }
  }

  if (category === 'Authentication Bug') {
    return {
      recommendedPriority: 'High',
      reason: 'Authentication issues frequently block core user access.',
      source: 'rule-based',
    };
  }

  if (category === 'UI/UX Bug') {
    return {
      recommendedPriority: 'Low',
      reason: 'UI/UX bugs are typically lower functional impact unless blocking interaction.',
      source: 'rule-based',
    };
  }

  return {
    recommendedPriority: 'Medium',
    reason: 'Default baseline priority when no high-severity or cosmetic keywords matched.',
    source: 'rule-based',
  };
}
