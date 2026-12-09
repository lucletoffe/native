// Outlook / Word write some symbols as an ordinary letter in the Wingdings
// font: AutoCorrect turns ":)" into `<span style="font-family:Wingdings">J</span>`,
// and bullet lists use "§", "Ø" or "ü" in that font. On Windows the font draws
// the symbol; everywhere else (Android, iOS, macOS, Linux) there is no
// Wingdings and the reader sees a stray "J". The plain-text part of the same
// message already carries the real character (U+263A), which is why the list
// preview looks right while the opened message does not.
//
// The reader rewrites the text of every Wingdings run into the Unicode
// characters Unicode 7 encoded for the font. It does so in the WebView, on the
// DOM the engine itself parsed, and only by setting text nodes' nodeValue: no
// markup is produced or re-read, so the pass can't open a hole in the
// sanitiser (a string tokenizer would read some markup differently from the
// browser - review 2z0kMfJg).

/**
 * Wingdings code point (0x21..0xFF) → Unicode. Where the exact Unicode 7
 * character is rarely present in system fonts, a common look-alike is used
 * instead (the checks, crosses and arrows Outlook lists use), so the symbol
 * shows rather than a missing-glyph box. Nothing maps to ASCII.
 */
export const WINGDINGS: Readonly<Record<number, string>> = {
  0x21: '\u{1F589}', 0x22: '✂', 0x23: '✁', 0x24: '\u{1F453}', 0x25: '\u{1F56D}',
  0x26: '\u{1F56E}', 0x27: '\u{1F56F}', 0x28: '\u{1F57F}', 0x29: '✆', 0x2a: '\u{1F582}',
  0x2b: '\u{1F583}', 0x2c: '\u{1F4EA}', 0x2d: '\u{1F4EB}', 0x2e: '\u{1F4EC}', 0x2f: '\u{1F4ED}',
  0x30: '\u{1F5C0}', 0x31: '\u{1F5C1}', 0x32: '\u{1F5CE}', 0x33: '\u{1F5CF}', 0x34: '\u{1F5D0}',
  0x35: '\u{1F5C4}', 0x36: '⌛', 0x37: '\u{1F5AE}', 0x38: '\u{1F5B0}', 0x39: '\u{1F5B2}',
  0x3a: '\u{1F5B3}', 0x3b: '\u{1F5B4}', 0x3c: '\u{1F5AB}', 0x3d: '\u{1F5AC}', 0x3e: '✇',
  0x3f: '✍', 0x40: '\u{1F58E}', 0x41: '✌', 0x42: '\u{1F44C}', 0x43: '\u{1F44D}',
  0x44: '\u{1F44E}', 0x45: '☜', 0x46: '☞', 0x47: '☝', 0x48: '☟',
  0x49: '\u{1F590}',
  // J K L: the AutoCorrect smileys :) :| :(
  0x4a: '☺', 0x4b: '\u{1F610}', 0x4c: '☹',
  0x4d: '\u{1F4A3}', 0x4e: '☠', 0x4f: '\u{1F3F3}', 0x50: '\u{1F3F1}', 0x51: '✈',
  0x52: '☼', 0x53: '\u{1F4A7}', 0x54: '❄', 0x55: '\u{1F546}', 0x56: '✞',
  0x57: '\u{1F548}', 0x58: '✠', 0x59: '✡', 0x5a: '☪', 0x5b: '☯',
  0x5c: 'ॐ', 0x5d: '☸', 0x5e: '♈', 0x5f: '♉', 0x60: '♊',
  0x61: '♋', 0x62: '♌', 0x63: '♍', 0x64: '♎', 0x65: '♏',
  0x66: '♐', 0x67: '♑', 0x68: '♒', 0x69: '♓', 0x6a: '\u{1F670}',
  0x6b: '\u{1F675}', 0x6c: '●', 0x6d: '\u{1F53E}', 0x6e: '■', 0x6f: '□',
  0x70: '\u{1F790}', 0x71: '❑', 0x72: '❒', 0x73: '⬧', 0x74: '⧫',
  0x75: '◆', 0x76: '❖', 0x77: '⬥', 0x78: '⌧', 0x79: '⮹',
  0x7a: '⌘', 0x7b: '\u{1F3F5}', 0x7c: '\u{1F3F6}', 0x7d: '\u{1F676}', 0x7e: '\u{1F677}',
  0x80: '⓪', 0x81: '①', 0x82: '②', 0x83: '③', 0x84: '④',
  0x85: '⑤', 0x86: '⑥', 0x87: '⑦', 0x88: '⑧', 0x89: '⑨',
  0x8a: '⑩', 0x8b: '⓿', 0x8c: '❶', 0x8d: '❷', 0x8e: '❸',
  0x8f: '❹', 0x90: '❺', 0x91: '❻', 0x92: '❼', 0x93: '❽',
  0x94: '❾', 0x95: '❿', 0x96: '\u{1F662}', 0x97: '\u{1F660}', 0x98: '\u{1F661}',
  0x99: '\u{1F663}', 0x9a: '\u{1F65E}', 0x9b: '\u{1F65C}', 0x9c: '\u{1F65D}', 0x9d: '\u{1F65F}',
  0x9e: '·', 0x9f: '•', 0xa1: '⚪', 0xa2: '\u{1F786}', 0xa3: '\u{1F788}',
  0xa4: '◉', 0xa5: '◎', 0xa6: '\u{1F53F}', 0xa7: '▪', 0xa8: '◻',
  0xa9: '\u{1F7C2}', 0xaa: '✦', 0xab: '★', 0xac: '✶', 0xad: '✴',
  0xae: '✹', 0xaf: '✵', 0xb0: '⯐', 0xb1: '⌖', 0xb2: '⟡',
  0xb3: '⌑', 0xb4: '⯑', 0xb5: '✪', 0xb6: '✰',
  // 0xB7..0xC2: clock faces one o'clock .. twelve o'clock
  0xb7: '\u{1F550}', 0xb8: '\u{1F551}', 0xb9: '\u{1F552}', 0xba: '\u{1F553}', 0xbb: '\u{1F554}',
  0xbc: '\u{1F555}', 0xbd: '\u{1F556}', 0xbe: '\u{1F557}', 0xbf: '\u{1F558}', 0xc0: '\u{1F559}',
  0xc1: '\u{1F55A}', 0xc2: '\u{1F55B}',
  0xc3: '⮰', 0xc4: '⮱', 0xc5: '⮲', 0xc6: '⮳', 0xc7: '⮴',
  0xc8: '⮵', 0xc9: '⮶', 0xca: '⮷', 0xcb: '\u{1F66A}', 0xcc: '\u{1F66B}',
  0xcd: '\u{1F655}', 0xce: '\u{1F654}', 0xcf: '\u{1F657}', 0xd0: '\u{1F656}', 0xd1: '\u{1F650}',
  0xd2: '\u{1F651}', 0xd3: '\u{1F652}', 0xd4: '\u{1F653}', 0xd5: '⌫', 0xd6: '⌦',
  // 0xD7..0xDA: arrowheads; Ø (0xD8) is Outlook's "➢" list bullet
  0xd7: '⮘', 0xd8: '➢', 0xd9: '⮙', 0xda: '⮛',
  0xdb: '⮈', 0xdc: '⮊', 0xdd: '⮉', 0xde: '⮋',
  // 0xDF..0xEE: arrows; è (0xE8) is the "➔" Outlook offers for "->"
  0xdf: '←', 0xe0: '→', 0xe1: '↑', 0xe2: '↓', 0xe3: '↖',
  0xe4: '↗', 0xe5: '↙', 0xe6: '↘', 0xe7: '⬅', 0xe8: '➔',
  0xe9: '⬆', 0xea: '⬇', 0xeb: '⬉', 0xec: '⬈', 0xed: '⬋',
  0xee: '⬊', 0xef: '⇦', 0xf0: '⇨', 0xf1: '⇧', 0xf2: '⇩',
  0xf3: '⬄', 0xf4: '⇳', 0xf5: '⬀', 0xf6: '⬁', 0xf7: '⬃',
  0xf8: '⬂', 0xf9: '▭', 0xfa: '▫',
  // û ü ý þ: ballot x, light check mark, ballot box with x, with check
  0xfb: '✗', 0xfc: '✓', 0xfd: '☒', 0xfe: '☑',
};

/** What a Windows-1252 decoder made of the bytes 0x80..0x9F. */
export const CP1252_BYTES: Readonly<Record<string, number>> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85,
  '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a,
  '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92,
  '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
  '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c,
  'ž': 0x9e, 'Ÿ': 0x9f,
};

// The pass itself, as page source: it runs in the WebView (Hermes has no
// eval, and a function's source isn't kept in a release bundle, so it can't
// be a TypeScript function serialised at run time). Tests evaluate the same
// text against a fake DOM (wingdingsPageSource). ES5 plus for..of on
// strings, like the other injected passes.
//   T: WINGDINGS, CP: CP1252_BYTES.
const CORE_SOURCE = `
var HAS = Object.prototype.hasOwnProperty;
function wdByte(ch) {
  var cp = ch.codePointAt(0);
  // Symbol fonts are also addressed through the private use area F020..F0FF.
  if (cp >= 0xf021 && cp <= 0xf0ff) return cp - 0xf000;
  if (cp >= 0x21 && cp <= 0xff && cp !== 0xa0) return cp;
  return HAS.call(CP, ch) ? CP[ch] : null;
}
function wdText(s) {
  var out = '';
  for (var ch of s) {
    var b = wdByte(ch);
    out += b !== null && HAS.call(T, b) ? T[b] : ch;
  }
  return out;
}
function firstFamily(v) {
  var first = String(v).split(',')[0] || '';
  return first.replace(/!important/i, '').trim().replace(/^["']|["']$/g, '').trim().toLowerCase();
}
// The family list of a 'font' shorthand: what follows the size
// ("7.0pt \\"Times New Roman\\"", "bold 12px/1.2 Wingdings").
function shorthandFamily(v) {
  var m = String(v).match(/(?:^|\\s)[\\d.]+(?:px|pt|pc|em|rem|ex|ch|%|in|cm|mm|q|vw|vh|vmin|vmax)(?:\\/\\S+)?\\s+(\\S[\\s\\S]*)$/i);
  return m ? m[1] : null;
}
// true: the element's own font is Wingdings; false: another font; null: it
// says nothing, the parent's applies. Declarations apply in order; Word's
// symbol run (mso-char-type:symbol + mso-symbol-font-family) wins.
function fontOf(style, face) {
  var r = null;
  if (face != null && /\\S/.test(face)) r = firstFamily(face) === 'wingdings';
  if (!style) return r;
  var symbolType = false, symbolFont = null;
  var parts = String(style).split(';');
  for (var i = 0; i < parts.length; i++) {
    var at = parts[i].indexOf(':');
    if (at < 0) continue;
    var prop = parts[i].slice(0, at).trim().toLowerCase();
    var val = parts[i].slice(at + 1);
    if (prop === 'font-family') { var fam = firstFamily(val); r = /^(inherit|initial|unset|revert)$/.test(fam) ? null : fam === 'wingdings'; }
    else if (prop === 'font') { var f = shorthandFamily(val); if (f !== null) r = firstFamily(f) === 'wingdings'; }
    else if (prop === 'mso-char-type') symbolType = /\\bsymbol\\b/i.test(val);
    else if (prop === 'mso-symbol-font-family') symbolFont = val;
  }
  if (symbolType && symbolFont !== null) r = firstFamily(symbolFont) === 'wingdings';
  return r;
}
var SKIP = { STYLE: 1, SCRIPT: 1, TITLE: 1, TEXTAREA: 1, NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, MATH: 1 };
// One walk, no recursion (a deep mail can't overflow the stack): every text
// node whose nearest font declaration is Wingdings gets the symbols.
function convertTree(root) {
  var changed = 0;
  var stack = [root, false];
  while (stack.length) {
    var inherited = stack.pop();
    var el = stack.pop();
    var own = fontOf(el.getAttribute('style'), el.tagName === 'FONT' ? el.getAttribute('face') : null);
    var wd = own === null ? inherited : own;
    var kids = el.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.nodeType === 1) {
        if (!HAS.call(SKIP, String(k.tagName).toUpperCase())) stack.push(k, wd);
      } else if (k.nodeType === 3 && wd) {
        var v = k.nodeValue;
        var nv = wdText(v);
        if (nv !== v) { k.nodeValue = nv; changed++; }
      }
    }
  }
  return changed;
}
`;

function tableSource(): string {
  return `var T = ${JSON.stringify(WINGDINGS)};\nvar CP = ${JSON.stringify(CP1252_BYTES)};\n`;
}

/** Cheap gate: the pass only ships with a body that names the font. */
export function mentionsWingdings(html: string | null | undefined): boolean {
  return !!html && /wingdings/i.test(html);
}

/** The injected pass: rewrites the Wingdings runs of the shown body. */
export function buildWingdingsScript(): string {
  return `
(function () {
${tableSource()}${CORE_SOURCE}
  // The reader injects every pass again after load: a second run would read
  // the symbols "·" and "•" it wrote as Wingdings bytes 0xB7 and 0x95.
  if (document.__rnWingdingsDone) return;
  document.__rnWingdingsDone = true;
  try { if (document.body) convertTree(document.body); } catch (e) { /* leave the letters */ }
})();
`;
}

/** The pass's page source with its tables (the tests evaluate it in Node). */
export function wingdingsPageSource(): string {
  return `${tableSource()}${CORE_SOURCE}`;
}
