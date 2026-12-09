import { describe, expect, it } from 'vitest';
import { buildWingdingsScript, CP1252_BYTES, mentionsWingdings, WINGDINGS, wingdingsPageSource } from '../wingdings';

// The pass runs in the WebView on the parsed DOM; here the same page source
// runs against a small fake DOM (elements, attributes, text nodes).

class FText {
  nodeType = 3;
  constructor(public nodeValue: string) {}
}

class FEl {
  nodeType = 1;
  tagName: string;
  childNodes: Array<FEl | FText> = [];
  constructor(tag: string, private attrs: Record<string, string> = {}, kids: Array<FEl | FText | string> = []) {
    this.tagName = tag.toUpperCase();
    this.childNodes = kids.map((k) => (typeof k === 'string' ? new FText(k) : k));
  }
  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
}

const el = (tag: string, attrs: Record<string, string>, ...kids: Array<FEl | FText | string>) => new FEl(tag, attrs, kids);
const span = (style: string, ...kids: Array<FEl | FText | string>) => el('span', { style }, ...kids);

function text(node: FEl | FText): string {
  return node instanceof FText ? node.nodeValue : node.childNodes.map(text).join('');
}

interface Core {
  wdText(s: string): string;
  fontOf(style: string | null, face?: string | null): boolean | null;
  convertTree(root: unknown): number;
}
// The page source evaluated in Node (the app never evaluates it: Hermes has no eval).
const core = new Function(`${wingdingsPageSource()}\nreturn { wdText: wdText, fontOf: fontOf, convertTree: convertTree };`)() as Core;

describe('wdText', () => {
  it('turns the AutoCorrect smileys into the symbols', () => {
    expect(core.wdText('JKL')).toBe('☺\u{1F610}☹');
  });

  it('turns Outlook list bullets, checks and arrows into symbols', () => {
    expect(core.wdText('§Øüûè')).toBe('▪➢✓✗➔');
  });

  it('reads the private-use and Windows-1252 forms of the same bytes', () => {
    expect(core.wdText('')).toBe('☺');
    expect(core.wdText('•')).toBe('❿'); // byte 0x95 decoded as cp1252
  });

  it('keeps spaces and nbsp', () => {
    expect(core.wdText('  \n')).toBe('  \n');
  });

  it('never yields ASCII, so no character the page could read as markup', () => {
    for (const out of Object.values(WINGDINGS)) {
      for (const ch of out) expect(ch.codePointAt(0)!).toBeGreaterThan(0x7f);
    }
    for (const byte of Object.values(CP1252_BYTES)) expect(byte).toBeGreaterThanOrEqual(0x80);
  });
});

describe('fontOf', () => {
  it('reads font-family, the font shorthand, the Word symbol run and <font face>', () => {
    expect(core.fontOf('font-family:Wingdings;color:#16314D')).toBe(true);
    expect(core.fontOf("font-family:'Wingdings', serif")).toBe(true);
    expect(core.fontOf('font-family:"Wingdings 2"')).toBe(false);
    expect(core.fontOf('font-family:Calibri')).toBe(false);
    expect(core.fontOf('color:red')).toBe(null);
    expect(core.fontOf('font:7.0pt "Times New Roman"')).toBe(false);
    expect(core.fontOf('font:bold 12px/1.2 Wingdings')).toBe(true);
    expect(core.fontOf('font:700 12px Wingdings')).toBe(true);
    expect(core.fontOf('font-family:inherit')).toBe(null);
    expect(core.fontOf('font-family:Wingdings;font:7pt Arial')).toBe(false);
    expect(core.fontOf('mso-char-type:symbol;mso-symbol-font-family:Wingdings')).toBe(true);
    expect(core.fontOf('font-family:Calibri;mso-char-type:symbol;mso-symbol-font-family:Wingdings')).toBe(true);
    expect(core.fontOf('mso-symbol-font-family:Wingdings')).toBe(null);
    expect(core.fontOf(null, 'Wingdings')).toBe(true);
  });
});

describe('convertTree', () => {
  it('shows the smiley of an Outlook reply', () => {
    // Outlook markup as received on 09/12/2026 (text anonymised).
    const p = el('p', { class: 'MsoNormal' },
      span('font-family:Calibri;color:#16314D;mso-fareast-language:EN-US', 'Merci !\n'),
      span('font-family:Wingdings;color:#16314D;mso-fareast-language:EN-US', 'J'),
      span('font-family:Calibri;color:#16314D', el('o:p', {})));
    const body = el('body', {}, el('div', { class: 'WordSection1' }, p));
    expect(core.convertTree(body)).toBe(1);
    expect(text(body)).toBe('Merci !\n☺');
  });

  it('converts an Outlook list bullet and leaves its spacing alone', () => {
    const li = el('p', { class: 'MsoListParagraph', style: 'mso-list:l0 level1 lfo1' },
      span('font-family:Wingdings;mso-fareast-font-family:Wingdings',
        span('mso-list:Ignore', '§', span('font:7.0pt "Times New Roman"', '  '))),
      'Point');
    core.convertTree(el('body', {}, li));
    expect(text(li)).toBe('▪  Point');
  });

  it('follows the Word symbol span and <font face>', () => {
    const body = el('body', {},
      span('mso-char-type:symbol;mso-symbol-font-family:Wingdings', 'J'),
      el('font', { face: 'Wingdings' }, 'J'), ' J');
    core.convertTree(body);
    expect(text(body)).toBe('☺☺ J');
  });

  it('stops at a child in another font and at the end of the run', () => {
    const body = el('body', {}, span('font-family:Wingdings', 'J', span('font-family:Calibri', 'Jean'), 'L'), 'Joie');
    core.convertTree(body);
    expect(text(body)).toBe('☺Jean☹Joie');
  });

  it('leaves Wingdings 2, style sheets and bodies without Wingdings untouched', () => {
    const body = el('body', {},
      span("font-family:'Wingdings 2'", 'P'),
      span('font-family:Wingdings', el('style', {}, 'p{color:red}'), el('title', {}, 'Just')),
      el('p', {}, 'Just text & more'));
    expect(core.convertTree(body)).toBe(0);
    expect(text(body)).toBe('Pp{color:red}JustJust text & more');
  });

  it('turns markup characters of a run into symbols only (the DOM keeps them text)', () => {
    const body = el('body', {}, span('font-family:Wingdings', '<&">'));
    core.convertTree(body);
    expect(text(body)).toBe('\u{1F5AB}\u{1F56E}✂✇');
  });

  it('walks a very deep or very wide body in linear time, without recursion', () => {
    let deep: FEl = span('font-family:Wingdings', 'J');
    for (let i = 0; i < 50_000; i++) deep = el('div', {}, deep);
    const wide = el('div', {}, ...Array.from({ length: 50_000 }, () => el('span', {}, 'x')));
    const t0 = Date.now();
    expect(core.convertTree(el('body', {}, deep, wide))).toBe(1);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});

describe('buildWingdingsScript', () => {
  it('ships the pass only for a body that names the font', () => {
    expect(mentionsWingdings('<span style="font-family:Wingdings">J</span>')).toBe(true);
    expect(mentionsWingdings('<p>Hello</p>')).toBe(false);
    expect(mentionsWingdings(null)).toBe(false);
  });

  it('is a self-contained page script that converts document.body', () => {
    const body = el('body', {}, span('font-family:Wingdings', 'J'));
    new Function('document', buildWingdingsScript())({ body });
    expect(text(body)).toBe('\u263A');
  });

  it('runs once: the reader injects every pass again after load', () => {
    // 0x9F gives "•", which is also the cp1252 form of byte 0x95 (❿).
    const body = el('body', {}, span('font-family:Wingdings', 'J\u0178\u009E'));
    const doc = { body };
    const run = new Function('document', buildWingdingsScript());
    run(doc);
    run(doc);
    expect(text(body)).toBe('\u263A\u2022\u00B7');
  });
});
