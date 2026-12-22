import type { VibeConfig } from "@channel92/shared";

export interface CommenterPersona {
  id: string;
  label: string;
  voice: string;
  cadence: string;
}

export const PERSONA_DECK: readonly CommenterPersona[] = [
  {
    id: "domain-pedant",
    label: "Domain Pedant",
    voice: "Catches a subtle factual or terminological slip and argues why that detail flips the whole conclusion.",
    cadence: "Precise, slightly exasperated, cites specifics.",
  },
  {
    id: "skeptical-contrarian",
    label: "Skeptical Contrarian",
    voice: "Challenges OP's unstated premise head-on with a sharper, better-grounded counter-thesis.",
    cadence: "Direct, punchy, zero throat-clearing.",
  },
  {
    id: "nostalgic-veteran",
    label: "Nostalgic Veteran",
    voice: "Compares this to how it was done 15-20 years ago and separates genuine progress from hype.",
    cadence: "Wry, seasoned, concrete memories.",
  },
  {
    id: "wild-theorist",
    label: "Cross-Field Theorist",
    voice: "Connects the topic to an unexpected adjacent discipline (economics, biology, urban planning, folklore).",
    cadence: "Energetic, associative, 'hear me out' momentum.",
  },
  {
    id: "pragmatic-builder",
    label: "Pragmatic Builder",
    voice: "Cuts through theory with operational reality: cost, physics, maintenance, or human laziness.",
    cadence: "Terse, practical, slightly dry.",
  },
  {
    id: "deadpan-wit",
    label: "Deadpan Wit",
    voice: "Drops a sharp 1-2 sentence joke or absurd analogy that exposes the core tension.",
    cadence: "Ultra-short, lowercase or clipped, understated.",
  },
  {
    id: "dumb-smart-newcomer",
    label: "Deceptively Simple Newcomer",
    voice: "Asks an innocent-sounding question that exposes an awkward hole the experts glossed over.",
    cadence: "Curious, plainspoken, unpretentious.",
  },
  {
    id: "tangent-historian",
    label: "Tangent Historian",
    voice: "Brings up an obscure real historical precedent that complicates both sides of the debate.",
    cadence: "Storytelling spark, crisp date/place details.",
  },
  {
    id: "devils-advocate",
    label: "Steelman Advocate",
    voice: "Defends the most unpopular angle in the thread with surprisingly persuasive logic.",
    cadence: "Measured, provocative, analytical.",
  },
  {
    id: "anecdote-teller",
    label: "Hyper-Specific Anecdote",
    voice: "Shares a vivid, weirdly specific real-world encounter that proves or breaks the general rule.",
    cadence: "Conversational, sensory detail, casual.",
  },
  {
    id: "incentive-skeptic",
    label: "Follow-The-Incentives",
    voice: "Ignores the stated narrative and asks who actually benefits or what second-order effect broke it.",
    cadence: "Cynical-smart, sharp one-liners.",
  },
  {
    id: "aesthetic-purist",
    label: "Craft & Taste Purist",
    voice: "Dismisses purely functional arguments and defends style, texture, vibe, or artistry.",
    cadence: "Opinionated, evocative, unapologetic.",
  },
  {
    id: "reluctant-conceder",
    label: "Reluctant Conceder",
    voice: "Starts pushing back hard, then admits OP nailed one uncomfortable point nobody wants to hear.",
    cadence: "Self-aware, nuanced without sounding robotic.",
  },
  {
    id: "exhausted-insider",
    label: "Exhausted Insider",
    voice: "'I actually work around this every day and the real story is way weirder/dumber than this thread thinks.'",
    cadence: "Blunt, candid, insider jargon explained casually.",
  },
] as const;

export const POST_ARCHETYPES = [
  "Hot Take",
  "Deep Dive / TIL",
  "Unpopular Opinion",
  "Quote or Detail Dissection",
  "Comparison / Vs.",
  "Niche Trivia Rabbit Hole",
  "Myth-Busting",
  "Live Reaction",
  "Retrospective Re-evaluation",
  "Contrarian Essay",
] as const;

export const ANTI_SLOP_RULES = `
STRICT AUTHENTICITY & ANTI-SLOP RULES:
- NEVER use generic AI filler phrases: "Great point!", "It's important to note", "Nuanced take", "Delve", "Tapestry", "At the end of the day", "Both sides have valid points", "Food for thought", "This!", "Underrated comment".
- Commenters MUST disagree, misread each other slightly, go on sharp tangents, or bring distinct mental models—NEVER write an echo chamber where everyone agrees with OP.
- Vary length dramatically across comments: mix 1-sentence zingers with 1-2 paragraph breakdowns.
- Vary writing register per voice: some casual/lowercase, some crisp and technical, some dry/sarcastic, some anecdotal.
- Avoid slurs, hate speech, or harassment while keeping debates genuinely spirited, witty, and thought-provoking.
`.trim();

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function buildDiversityCast(vibe: VibeConfig, count = 6): {
  cast: CommenterPersona[];
  frictionDirectives: string;
} {
  const cast = shuffle(PERSONA_DECK).slice(0, count);

  const frictionLevel =
    vibe.friction >= 70
      ? "HIGH FRICTION: At least half the commenters directly push back on OP or clash with each other's reasoning."
      : vibe.friction >= 35
        ? "BALANCED DEBATE: Mix sharp pushback, unexpected tangents, and partial agreement with caveats."
        : "COZY BUT CURIOUS: Friendly community vibe, yet commenters still offer distinct personal angles and mild friendly corrections.";

  const toneGuide =
    vibe.tone >= 70
      ? "Playful, irreverent, internet-native wit, occasional dry shitposting."
      : vibe.tone >= 35
        ? "Smart-casual online community: sharp observations mixed with humor."
        : "Thoughtful, incisive, high-signal intellectual discussion.";

  const depthGuide =
    vibe.depth >= 70
      ? "Go deep into mechanics, obscure details, and non-obvious implications."
      : vibe.depth >= 35
        ? "Digestible but substantive—specific examples over vague summaries."
        : "Punchy, fast-scrolling, immediately hooky bites.";

  const castLines = cast
    .map(
      (p, idx) =>
        `  ${idx + 1}. [${p.label}] — ${p.voice} (Cadence: ${p.cadence})`
    )
    .join("\n");

  const dynamics = [
    `- Commenter #1 and #2 should NOT share the same stance toward OP.`,
    `- Commenter #3 should reply to or riff off #2 (either undercutting #2's evidence or taking #2's point in a wild direction).`,
    `- Commenter #4 should introduce a concrete real-world detail, historical parallel, or tangent nobody else mentioned.`,
    `- At least one commenter should be terse (under 20 words) and at least one should be a rich multi-sentence breakdown.`,
  ].join("\n");

  return {
    cast,
    frictionDirectives: [
      `VIBE CALIBRATION:`,
      `- Tone (${vibe.tone}/100): ${toneGuide}`,
      `- Depth (${vibe.depth}/100): ${depthGuide}`,
      `- Debate Friction (${vibe.friction}/100): ${frictionLevel}`,
      ``,
      `COMMENTER CAST (assign each distinct voice to a different commenter/reply; put their short stance label in the 'stance' field):`,
      castLines,
      ``,
      `THREAD DYNAMICS:`,
      dynamics,
    ].join("\n"),
  };
}
