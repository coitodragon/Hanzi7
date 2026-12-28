#!/usr/bin/env python3
"""Builds docs/data/msu.js: the characters of the MSU textbook "Elementary Chinese I" (Wenying Zhou, MSU Libraries, CC BY-NC 4.0)
lesson by lesson, plus the textbook characters that are not in the course (data for class lessons).

Usage:
  python3 tools/build_msu.py <makemeahanzi dir> <tone_perfect_all_mp3.zip | -> <lessons I.json> <lessons II.json>
Books: Elementary Chinese I (lessons 1–7) and II (lessons 8–13), both CC BY-NC 4.0. lessons.json: [{"title": "Lesson 1 Dialogue 1: ...", "voc": [[chinese, pinyin, english], ...]}, ...] taken from the textbook EPUB
(tables "Chinese | Pinyin | English"). Text of the extra characters: tools/msu_chars.txt (char|ru|en|hint ru|hint en).
With the Tone Perfect zip, missing syllable recordings are added to docs/audio (mono 24 kHz, 48 kbit/s, FV1 FV2 MV1 MV2).
Only character lists go into the app; the textbook's dialogues and glosses are not copied.
"""
import json, os, re, subprocess, sys, zipfile
sys.argv, ARGS = sys.argv[:1], sys.argv[1:]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'tools/build_more.py'), encoding='utf8').read().replace('\nmain()\n', '\n')
B = {'__file__': os.path.join(ROOT, 'tools/build_more.py')}; exec(compile(src, 'build_more.py', 'exec'), B)   # reuse PARTN, num(), bare(), final()

BOOK = [('msu1', 'MSU · Elementary Chinese I', 'Wenying Zhou, Michigan State University Libraries (CC BY-NC 4.0)'),
        ('msu2', 'MSU · Elementary Chinese II', 'Wenying Zhou, Michigan State University Libraries (CC BY-NC 4.0)')]
LESSON_T = [('Знакомство', 'First Contact'), ('Семья и профессии', 'Family and Occupations'), ('Я угощаю', 'My Treat'),
            ('Хобби', 'Hobbies'), ('Еда и напитки', 'Eating and Drinking'), ('Звонок по телефону', 'Making Phone Calls'),
            ('Учим китайский', 'Learning Chinese'), ('Новый семестр', 'New Semester'), ('Транспорт', 'Transportation'),
            ('Покупки', 'Shopping'), ('Погода и климат', 'Weather and Climate'), ('Еда в кампусе и в городе', 'Eating on Campus and Outside'),
            ('Как пройти', 'Locations and Directions')]
READ = {'乐': 'yuè', '只': 'zhǐ', '空': 'kòng', '漂': 'piào', '喂': 'wèi', '便': 'biàn', '片': 'piàn', '拜': 'bài', '宿': 'sù', '舍': 'shè', '哦': 'ò', '发': 'fā', '合': 'hé', '匙': 'chí', '头': 'tóu'}
NEUTRAL = {'呀', '啊', '嗯'}
VOICES = ['FV1', 'FV2', 'MV1', 'MV2']

def main():
    mmah, tp, books_json = ARGS[0], (ARGS[1] if ARGS[1] != '-' else None), ARGS[2:]
    D, G = {}, {}
    for l in open(os.path.join(mmah, 'dictionary.txt'), encoding='utf8'):
        j = json.loads(l); D[j['character']] = j
    course = B['course_chars']()
    more = open(os.path.join(ROOT, 'docs/data/more.js'), encoding='utf8').read()
    course |= {it[0] for d in json.loads(re.search(r'const days = (\[.*?\]);\n', more).group(1)) for it in d['items']}
    text = {}
    for l in open(os.path.join(ROOT, 'tools/msu_chars.txt'), encoding='utf8'):
        f = l.rstrip('\n').split('|')
        if len(f) == 5: text[f[0]] = f[1:]
    hz = lambda s: [c for c in s if '\u4e00' <= c <= '\u9fff']
    seen, lessons, lbook = set(), {}, {}
    for bi, f in enumerate(books_json):
        L = json.load(open(f, encoding='utf8'))
        L.sort(key=lambda l: (int(re.search(r'Lesson (\d+)', l['title']).group(1)), l['title']))
        for l in L:
            n = int(re.search(r'Lesson (\d+)', l['title']).group(1))
            lessons.setdefault(n, ''); lbook[n] = bi
            for r in l['voc']:
                for c in hz(r[0].split('/')[0]):
                    if c not in seen: seen.add(c); lessons[n] += c
    extra = [c for n in sorted(lessons) for c in lessons[n] if c not in course]
    miss = [c for c in extra if c not in text]
    if miss: sys.exit('нет текста в msu_chars.txt: ' + ''.join(miss))
    allc = course | set(extra)
    for l in open(os.path.join(mmah, 'graphics.txt'), encoding='utf8'):
        j = json.loads(l)
        if j['character'] in extra: G[j['character']] = [j['strokes'], j['medians']]
    items, en_items, syl, sound, strokes, partn = [], {}, {}, {}, {}, {}
    old_partn = json.loads(re.search(r'window\.PARTN = (\{.*?\});', more).group(1))
    for ch in extra:
        ru, en, hru, hen = text[ch]
        py = READ.get(ch, D[ch]['pinyin'][0])
        parts = None
        m = re.fullmatch(r'[⿰⿱⿸⿺⿹⿵⿴⿷⿶⿻](.)(.)', D[ch].get('decomposition') or '')
        ety = D[ch].get('etymology') or {}
        ph = ety.get('phonetic') if ety.get('type') == 'pictophonetic' else None
        if m and '？' not in m.groups():
            a, b = m.groups()
            if all(c in allc or c in B['PARTN'] or c == ph for c in (a, b)) and not any(0x2E80 <= ord(c) <= 0x2FFF for c in (a, b)):
                parts = [a, b]
        if parts and ph in parts and ph in D:
            pp = D[ph]['pinyin'][0]
            if B['bare'](pp) == B['bare'](py) or (B['final'](B['bare'](pp)) == B['final'](B['bare'](py)) and len(B['final'](B['bare'](py))) > 1):
                sound[ch] = [ph, pp]
        if parts:
            for c in parts:
                if c not in allc and c not in old_partn and c not in partn:
                    partn[c] = B['PARTN'].get(c) or [D[c]['pinyin'][0]] * 2
        items.append([ch, py, ru, hru, None, parts])
        en_items[ch] = [en, hen]
        if ch not in NEUTRAL: syl[ch] = B['num'](py).replace('ü', 'v')
        if ch in G: strokes[ch] = G[ch]
    # recordings
    audio = os.path.join(ROOT, 'docs/audio')
    need = sorted({s for s in syl.values() for v in VOICES if not os.path.exists(os.path.join(audio, f'{s}_{v}.mp3'))})
    made = 0
    if need and tp:
        z = zipfile.ZipFile(tp)
        names = set(z.namelist())
        for s in need:
            for v in VOICES:
                out = os.path.join(audio, f'{s}_{v}.mp3')
                n = f'tone_perfect/{s}_{v}_MP3.mp3'
                if os.path.exists(out) or n not in names: continue
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ac', '1', '-ar', '24000', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', out],
                               input=z.read(n), check=True)
                made += 1
    lost = [c for c, s in syl.items() if not all(os.path.exists(os.path.join(audio, f'{s}_{v}.mp3')) for v in VOICES)]
    for c in lost: del syl[c]
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    books = [{'id': b[0], 't': [b[1], b[1]], 'by': b[2], 'lessons': [{'n': n, 't': [f'Урок {n} · {LESSON_T[n - 1][0]}', f'Lesson {n} · {LESSON_T[n - 1][1]}'], 'c': lessons[n]}
              for n in sorted(lessons) if lbook[n] == bi]} for bi, b in enumerate(BOOK[:len(books_json)])]
    out = f"""/* Class lessons by textbook. MSU "Elementary Chinese I and II" (Wenying Zhou, Michigan State University Libraries, 2022, CC BY-NC 4.0):
   new characters of each lesson, in textbook order. Only the character lists are used.
   XTRA: {len(extra)} textbook characters that are not in the course (parts, sound hints, strokes: Make Me a Hanzi, Arphic Public License).
   Built by tools/build_msu.py. Loaded after more.js and before app.js. */
(function () {{
  const items = {J(items)};
  const en = {J(en_items)};
  if (LANG === 'en') items.forEach(a => {{ const e = en[a[0]]; a[2] = e[0]; a[3] = e[1]; }});
  window.XTRA = items;
  window.BOOKS = {J(books)};
  Object.assign(SYL, {J(syl)});
  Object.assign(SOUND, {J(sound)});
  Object.assign(PARTN, {J(partn)});
  Object.assign(STROKES, {J(strokes)});
}})();
"""
    open(os.path.join(ROOT, 'docs/data/msu.js'), 'w', encoding='utf8').write(out)
    print(f'docs/data/msu.js: уроков {len(lessons)}, знаков {sum(map(len, lessons.values()))}, новых для курса {len(extra)}, с деталями {sum(1 for i in items if i[5])}, '
          f'звук {len(syl)} (новых файлов {made}, без записи: {"".join(lost) or "—"}), черт {len(strokes)}, {len(out) // 1024} КБ')

main()
