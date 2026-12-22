// On-device word prediction. No network request is made and nothing the person
// types leaves the browser or is stored.
//
// Two cases:
//   - the text ends mid-word: complete it from WORDS (ordered most useful first)
//   - the text ends with a space: suggest a likely next word from NEXT
//
// This is a small fixed vocabulary, not a language model. It replaces the
// /api/predict route, which was never deployed (2026-12-22).

// Ordered roughly by how often the word is useful here: everyday English first,
// with care and comfort words mixed in early because of who uses this.
const WORDS = (
  'I you the to a and it is in that have for not on with he she as do at this but ' +
  'me my we can please help need want yes no thank thanks you\'re I\'m don\'t can\'t ' +
  'what when where who why how which there here now later today tomorrow tonight ' +
  'water drink eat food hungry thirsty tired pain hurt hurts bathroom toilet bed ' +
  'chair pillow blanket cold hot warm cool light dark loud quiet more less again ' +
  'stop go come wait up down in out on off open close turn move sit stand lie ' +
  'doctor nurse medicine pill pills medication sleep rest awake home hospital room ' +
  'door window phone tablet TV television music radio book glasses hearing ' +
  'are was were be been being has had will would could should may might must ' +
  'am an of or if so then than too very just about all also any back because ' +
  'before after better best good bad well okay ok fine great sorry love like ' +
  'know think feel see hear say tell ask call give take get make let put bring ' +
  'look find use try keep leave start finish done ready wrong right left ' +
  'they them their his her him our your its from by into over under around ' +
  'some one two three four five many much little bit lot few every each other ' +
  'time day night morning afternoon evening week minute hour soon late early ' +
  'head neck back chest stomach arm arms leg legs hand hands foot feet mouth ' +
  'throat eyes ears nose skin breathing breathe dizzy nausea sick itchy sore ' +
  'uncomfortable comfortable position higher lower closer away near far ' +
  'mom dad wife husband son daughter brother sister friend family everyone someone ' +
  'coffee tea juice milk soup bread snack breakfast lunch dinner ice straw spoon ' +
  'shower bath wash teeth brush clothes shirt socks shoes change clean dry wet ' +
  'happy sad scared worried angry lonely bored confused frustrated calm ' +
  'really maybe always never sometimes still already only even enough ' +
  'talk listen read write watch play walk outside inside visit stay hold hug ' +
  'question answer problem idea thing something anything nothing everything ' +
  'understand remember forget mean explain repeat slower louder'
).split(' ');

// Likely next words, keyed by the previous word (lower case).
const NEXT: Record<string, string[]> = {
  '': ['I', 'Can', 'Please'],
  i: ['need', 'want', 'am'],
  'i\'m': ['tired', 'okay', 'cold'],
  am: ['tired', 'okay', 'not'],
  need: ['help', 'to', 'water'],
  want: ['to', 'water', 'more'],
  can: ['you', 'I', 'we'],
  could: ['you', 'I', 'we'],
  would: ['you', 'like', 'be'],
  you: ['please', 'help', 'are'],
  please: ['help', 'call', 'turn'],
  help: ['me', 'please', 'with'],
  thank: ['you'],
  to: ['the', 'go', 'eat'],
  go: ['to', 'home', 'outside'],
  the: ['bathroom', 'light', 'TV'],
  my: ['back', 'head', 'pillow'],
  it: ['hurts', 'is', 'was'],
  is: ['it', 'the', 'there'],
  are: ['you', 'we', 'they'],
  do: ['you', 'not', 'it'],
  'don\'t': ['want', 'know', 'like'],
  'can\'t': ['hear', 'see', 'sleep'],
  not: ['now', 'yet', 'that'],
  what: ['time', 'is', 'did'],
  where: ['is', 'are', 'did'],
  when: ['is', 'can', 'will'],
  how: ['are', 'long', 'much'],
  turn: ['on', 'off', 'me'],
  call: ['the', 'my', 'someone'],
  more: ['water', 'please', 'time'],
  too: ['hot', 'cold', 'loud'],
  feel: ['sick', 'tired', 'better'],
  love: ['you'],
  with: ['me', 'you', 'the'],
  a: ['drink', 'blanket', 'minute'],
  some: ['water', 'help', 'food'],
  me: ['up', 'please', 'to'],
  have: ['to', 'pain', 'a'],
  that: ['hurts', 'is', 'was'],
  on: ['the', 'my'],
  off: ['the', 'please'],
};

const COUNT = 3;

function matchCase(word: string, partial: string, sentenceStart: boolean): string {
  if (partial && partial === partial.toUpperCase() && partial.length > 1) return word.toUpperCase();
  const upperFirst = sentenceStart || (partial && partial[0] !== partial[0].toLowerCase());
  return upperFirst ? word[0].toUpperCase() + word.slice(1) : word;
}

export function predict(text: string): string[] {
  if (!text.trim()) return [];
  const endsWithSpace = /\s$/.test(text);
  const words = text.trim().split(/\s+/);
  const sentenceStart = endsWithSpace
    ? /[.!?]$/.test(words[words.length - 1])
    : words.length === 1 || /[.!?]$/.test(words[words.length - 2] || '');

  if (endsWithSpace) {
    if (sentenceStart) return NEXT[''].slice(0, COUNT);
    const prev = words[words.length - 1].toLowerCase().replace(/[^a-z']/g, '');
    return (NEXT[prev] || []).slice(0, COUNT);
  }

  const partial = words[words.length - 1];
  const lower = partial.toLowerCase();
  const out: string[] = [];
  const seen = new Set<string>();
  for (const w of WORDS) {
    const wl = w.toLowerCase();
    if (wl.length > lower.length && wl.startsWith(lower) && !seen.has(wl)) {
      seen.add(wl);
      // Words stored with a capital (I, TV, I'm) keep it.
      out.push(w[0] !== w[0].toLowerCase() ? w : matchCase(w, partial, sentenceStart));
      if (out.length === COUNT) break;
    }
  }
  return out;
}
