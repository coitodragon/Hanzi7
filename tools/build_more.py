#!/usr/bin/env python3
"""Builds docs/data/more.js: 20 more sets of 12 characters (HSK 3.0 elementary list), loaded after data.js.

Usage:
  git clone --depth 1 https://github.com/skishore/makemeahanzi /tmp/mmah
  python3 tools/build_more.py /tmp/mmah
Text (meaning, memory hint, words) lives in tools/more_packs.txt:
  #PACK|title ru|title en|intro ru|intro en
  char|meaning ru|meaning en|hint ru|hint en
  @WORD|word|pinyin|ru|en
Parts, the sound hint and stroke order come from Make Me a Hanzi (Arphic Public License).
Then: python3 tools/build_audio.py <audio-cmn 96k/hsk> (new words), node tools/check_audio.js, rebuild.py, CACHE in docs/sw.js.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MMAH = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mmah'

# Main reading when Make Me a Hanzi lists several or a rarer one first.
READ = {'长': 'cháng', '得': 'dé', '地': 'dì', '了': 'le', '呢': 'ne', '着': 'zhe', '觉': 'jué', '行': 'xíng', '还': 'hái',
        '都': 'dōu', '干': 'gàn', '吧': 'ba', '么': 'me', '谁': 'shéi', '和': 'hé', '为': 'wèi', '应': 'yīng', '教': 'jiāo',
        '假': 'jià', '几': 'jǐ', '兴': 'xìng', '场': 'chǎng', '差': 'chà', '分': 'fēn', '当': 'dāng', '要': 'yào', '系': 'xì'}
NEUTRAL = {'吧', '了', '么', '呢', '着'}   # light tone only: the phone voice reads them
NO_SOUND = {'教', '在'}                     # the sound part is not visible today or is not the real phonetic (checked by a Chinese teacher)
PARTS = {'真': ['直', '八']}                # decomposition fixed by hand
PY_PART = {'艮': 'gèn'}                     # main reading of a sound part

# Names of parts that are not course characters: [ru, en]. A part with no name here and no sound role is not shown.
PARTN = {
 '讠': ['речь', 'speech'], '亻': ['человек', 'person'], '辶': ['движение', 'movement'], '氵': ['вода', 'water'],
 '囗': ['ограда', 'enclosure'], '夕': ['вечер', 'evening'], '冫': ['лёд', 'ice'], '刂': ['нож', 'knife'],
 '匕': ['ложка', 'spoon'], '隹': ['птица', 'bird'], '寸': ['рука', 'hand'], '王': ['нефрит', 'jade'],
 '灬': ['огонь', 'fire'], '斤': ['топор', 'axe'], '欠': ['зевок', 'yawn'], '扌': ['рука', 'hand'],
 '忄': ['сердце', 'heart'], '饣': ['еда', 'food'], '艹': ['трава', 'grass'], '立': ['стоять', 'stand'],
 '户': ['дверь', 'door'], '阝': ['город, холм', 'town, hill'], '巾': ['ткань', 'cloth'], '攵': ['рука с палкой', 'hand with a stick'],
 '纟': ['нить', 'thread'], '钅': ['металл', 'metal'], '糸': ['нить', 'thread'], '矢': ['стрела', 'arrow'],
 '耂': ['старик', 'old man'], '疒': ['болезнь', 'sickness'], '广': ['навес', 'shelter'], '礻': ['алтарь', 'altar'],
 '彳': ['шаг', 'step'], '夂': ['идти', 'go'], '勹': ['обёртка', 'wrap'], '禾': ['колос', 'grain'],
 '冖': ['крышка', 'cover'], '覀': ['крышка', 'cover'], '刀': ['нож', 'knife'], '示': ['алтарь', 'altar'],
 '戈': ['копьё', 'spear'], '首': ['голова', 'head'], '音': ['звук', 'sound'], '至': ['дойти', 'reach'],
 '京': ['столица', 'capital'], '舌': ['язык', 'tongue'], '合': ['соединить', 'join'], '元': ['начало', 'origin'],
 '亡': ['исчезать', 'vanish'], '云': ['облако', 'cloud'], '直': ['прямой', 'straight'], '止': ['нога, стоп', 'foot, stop'],
 '主': ['хозяин', 'host'], '求': ['просить', 'ask for'], '化': ['превращаться', 'change'], '井': ['колодец', 'well'],
 '青': ['зелёный', 'green'], '只': ['только', 'only'], '此': ['это', 'this'], '者': ['тот, кто', 'one who'],
 '寺': ['храм', 'temple'], '采': ['срывать', 'pick'], '反': ['обратно', 'reverse'], '免': ['избежать', 'avoid'],
 '其': ['его', 'its'], '己': ['сам', 'self'], '白': ['белый', 'white'], '令': ['приказ', 'order'],
 '昔': ['прошлое', 'past'], '另': ['другой', 'other'], '故': ['причина', 'cause'], '召': ['звать', 'summon'],
 '弟': ['младший брат', 'younger brother'], '穴': ['пещера', 'cave'], '争': ['спорить', 'compete'], '垂': ['свисать', 'hang down'],
 '射': ['стрелять', 'shoot'], '式': ['образец', 'model'], '斥': ['ругать', 'scold'], '各': ['каждый', 'each'],
 '头': ['голова', 'head'], '邦': ['страна', 'country'], '孝': ['почтение', 'respect'], '玉': ['нефрит', 'jade'],
 '酉': ['кувшин', 'jar'], '执': ['держать', 'hold'], '卜': ['гадание', 'divination'], '冉': ['медленно', 'slowly'],
 '尤': ['особенно', 'especially'], '壴': ['барабан', 'drum'], '冂': ['рамка', 'frame'], '与': ['давать', 'give'],
 '勿': ['не', 'not'], '曰': ['говорить', 'say'], '廾': ['две руки', 'two hands'], '亲': ['родной', 'kin'],
 '巳': ['младенец', 'baby'], '殳': ['палица', 'club'], '疋': ['нога', 'foot'], '仌': ['лёд', 'ice'],
 '彐': ['рыло', 'snout'], '亥': ['свинья', 'pig'], '丁': ['гвоздь', 'nail'], '夬': ['решать', 'decide'],
 '尚': ['ещё', 'still'], '匸': ['ящик', 'box'], '且': ['и ещё', 'and also'], '乃': ['и вот', 'so'],
 '尼': ['монахиня', 'nun'], '占': ['занять', 'occupy'], '乍': ['вдруг', 'suddenly'], '巴': ['ба', 'ba'],
}

TM = {'ā': 'a1', 'á': 'a2', 'ǎ': 'a3', 'à': 'a4', 'ē': 'e1', 'é': 'e2', 'ě': 'e3', 'è': 'e4', 'ī': 'i1', 'í': 'i2', 'ǐ': 'i3', 'ì': 'i4',
      'ō': 'o1', 'ó': 'o2', 'ǒ': 'o3', 'ò': 'o4', 'ū': 'u1', 'ú': 'u2', 'ǔ': 'u3', 'ù': 'u4', 'ǖ': 'v1', 'ǘ': 'v2', 'ǚ': 'v3', 'ǜ': 'v4', 'ü': 'v0'}
def num(p):
    t, o = '', ''
    for ch in p:
        if ch in TM: o += TM[ch][0]; t = TM[ch][1] if TM[ch][1] != '0' else t
        else: o += ch
    return o + t
def bare(p): return re.sub(r'\d', '', num(p))
def final(s):
    for i in ('zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'):
        if s.startswith(i): return s[len(i):]
    return s

def course_chars():
    src = open(os.path.join(ROOT, 'src/data.js'), encoding='utf8').read()
    days = src[src.index('const DAYS'):src.index('const WORDS')]
    return set(re.findall(r"^\s*\['(.)', '", days, re.M))

def main():
    D, G = {}, {}
    for l in open(os.path.join(MMAH, 'dictionary.txt'), encoding='utf8'):
        j = json.loads(l); D[j['character']] = j
    packs = []
    for l in open(os.path.join(ROOT, 'tools/more_packs.txt'), encoding='utf8'):
        l = l.rstrip('\n')
        if not l.strip(): continue
        f = l.split('|')
        if f[0] == '#PACK': packs.append({'t': f[1:5], 'items': [], 'words': []})
        elif f[0] == '@WORD': packs[-1]['words'].append(f[1:5])
        else: packs[-1]['items'].append(f)
    old = course_chars()
    new = [it[0] for p in packs for it in p['items']]
    dup = [c for c in new if c in old or new.count(c) > 1]
    if dup: sys.exit('повтор знаков: ' + ''.join(sorted(set(dup))))
    allc = old | set(new)
    want = set(new)
    for l in open(os.path.join(MMAH, 'graphics.txt'), encoding='utf8'):
        j = json.loads(l)
        if j['character'] in want: G[j['character']] = [j['strokes'], j['medians']]
    days, en_days, en_items, syl, sound, strokes, words, en_words, partn = [], [], {}, {}, {}, {}, [], {}, {}
    for p in packs:
        items = []
        for ch, ru, en, hru, hen in p['items']:
            py = READ.get(ch, D[ch]['pinyin'][0])
            parts = None
            m = re.fullmatch(r'[⿰⿱⿸⿺⿹⿵⿴⿷⿶⿻](.)(.)', D[ch].get('decomposition') or '')
            ety = D[ch].get('etymology') or {}
            ph = ety.get('phonetic') if ety.get('type') == 'pictophonetic' else None
            if m and '？' not in m.groups():
                a, b = m.groups()
                ok = all(c in allc or c in PARTN or c == ph for c in (a, b)) and not any(0x2E80 <= ord(c) <= 0x2FFF for c in (a, b))
                if ok: parts = [a, b]
            if ch in PARTS: parts = PARTS[ch]
            if parts and ph in parts and ph in D and ch not in NO_SOUND:
                pp = PY_PART.get(ph, D[ph]['pinyin'][0])
                if bare(pp) == bare(py) or (final(bare(pp)) == final(bare(py)) and len(final(bare(py))) > 1):
                    sound[ch] = [ph, pp]
            if parts:
                for c in parts:
                    if c not in allc and c not in partn:
                        partn[c] = PARTN.get(c) or [PY_PART.get(c, D[c]['pinyin'][0])] * 2
            items.append([ch, py, ru, hru, None, parts])
            en_items[ch] = [en, hen]
            if ch not in NEUTRAL: syl[ch] = num(py).replace('ü', 'v')
            if ch in G: strokes[ch] = G[ch]
        days.append({'title': p['t'][0], 'intro': p['t'][2], 'items': items})
        en_days.append([p['t'][1], p['t'][3]])
        for w, py, ru, en in p['words']:
            bad = [c for c in w if c not in allc]
            if bad: sys.exit(f'слово {w}: знаков нет в курсе: {"".join(bad)}')
            words.append([w, py, ru]); en_words[w] = en
    # How often each course character appears in everyday text (parts per million, mean of SUBTLEX-CH films and BCC blogs/news/books).
    freq = json.load(open(os.path.join(ROOT, 'tools/freq_ppm.json'), encoding='utf8'))
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    out = f"""/* More sets after the first week: {len(new)} characters of the HSK 3.0 elementary list in {len(days)} sets of 12.
   Built by tools/build_more.py from tools/more_packs.txt and Make Me a Hanzi (parts, sound hints, strokes: Arphic Public License).
   Loaded after data.js and before app.js; a set opens when 80% of the previous set is learned. */
(function () {{
  const days = {J(days)};
  const enDays = {J(en_days)}, enItems = {J(en_items)};
  const words = {J(words)}, enWords = {J(en_words)};
  if (LANG === 'en') {{
    days.forEach((d, i) => {{ d.title = enDays[i][0]; d.intro = enDays[i][1]; d.items.forEach(a => {{ const e = enItems[a[0]]; a[2] = e[0]; a[3] = e[1]; }}); }});
    words.forEach(w => {{ w[2] = enWords[w[0]]; }});
  }}
  window.WEEK1 = DAYS.length;
  days.forEach(d => DAYS.push(d));
  words.forEach(w => WORDS.push(w));
  Object.assign(SYL, {J(syl)});
  Object.assign(SOUND, {J(sound)});
  window.PARTN = {J(partn)};
  Object.assign(STROKES, {J(strokes)});
  window.FREQ = {J(freq)};   // share of everyday text, ppm (SUBTLEX-CH + BCC): "you can read X% of text"
}})();
"""
    os.makedirs(os.path.join(ROOT, 'docs/data'), exist_ok=True)
    open(os.path.join(ROOT, 'docs/data/more.js'), 'w', encoding='utf8').write(out)
    np_ = sum(1 for d in days for it in d['items'] if it[5])
    print(f'docs/data/more.js: {len(new)} знаков, {len(days)} наборов, {len(words)} слов, с деталями {np_}, подсказок звука {len(sound)}, черт {len(strokes)}, {len(out)//1024} КБ')

main()
