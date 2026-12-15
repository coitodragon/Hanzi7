#!/usr/bin/env python3
"""Live recordings for words, phrases and stories (Audio-CMN, Yue Tan, CC BY-SA 4.0).

Rule (the user's choice): a whole recording if Audio-CMN has the word; otherwise the recordings of its parts
by the same speaker, played one after another with no processing (greedy: longest recorded pieces first,
她是我妈妈 = 她+是+我+妈妈). No pitch shifting, no PSOLA. Only edge silence is cut and loudness evened out.

Usage:
  git clone --depth 1 --filter=blob:none --sparse https://github.com/hugolpz/audio-cmn /tmp/audio-cmn
  git -C /tmp/audio-cmn sparse-checkout set 96k/hsk
  python3 tools/build_audio.py /tmp/audio-cmn/96k/hsk [--force]
Makes only missing files (--force: all) and updates WREC / SREC at the end of src/data.js.
Then: node tools/check_audio.js, python3 tools/rebuild.py, bump CACHE in docs/sw.js.
"""
import json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, 'docs', 'audio')
SR = 22050
GAP_COMMA, GAP_STOP = 0.28, 0.55          # seconds of silence for ，/ 。！？ in stories
TARGET_RMS_DB = -16.0                      # loudness of the existing w_ files (mean ≈ −16 dB with peaks)
# Characters Audio-CMN has no single recording of: the same syllable and tone from another character, same speaker.
SAME_SOUND = {'父': '富', '石': '十', '明': '名', '林': '临'}   # fù, shí, míng, lín

def die(msg):
    print('ОШИБКА:', msg); sys.exit(1)

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def trim(x, db=-45.0, frame=220):
    """Cut only the silence at the edges (≥4 loud frames in a row count as the start, so clicks are ignored)."""
    n = len(x) // frame
    if n < 5: return x
    rms = np.sqrt(np.mean(x[:n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    loud = 20 * np.log10(rms / (rms.max() + 1e-12)) > db
    run = np.convolve(loud.astype(int), np.ones(4, int), 'valid') == 4
    idx = np.nonzero(run)[0]
    if not len(idx): return x
    a = max(0, idx[0] - 2) * frame
    b = min(n, idx[-1] + 4 + 3) * frame
    return x[a:b]

def save(x, name):
    rms = np.sqrt(np.mean(x ** 2) + 1e-12)
    x = x * (10 ** (TARGET_RMS_DB / 20) / rms)
    peak = np.abs(x).max()
    if peak > 0.95: x = x * (0.95 / peak)
    out = os.path.join(AUDIO, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', out],
                   input=x.astype(np.float32).tobytes(), check=True)

def hexname(t): return '-'.join('%x' % ord(c) for c in t)

class Bank:
    def __init__(self, hsk):
        self.dir = hsk
        self.have = {f[4:-4] for f in os.listdir(hsk) if f.startswith('cmn-') and f.endswith('.mp3')}
        self.cache = {}
    def rec(self, w):
        if w not in self.cache: self.cache[w] = trim(load(os.path.join(self.dir, 'cmn-' + w + '.mp3')))
        return self.cache[w]
    def split(self, t):
        """Greedy: the longest recorded piece at each position."""
        out, i = [], 0
        while i < len(t):
            for j in range(len(t), i, -1):
                if t[i:j] in self.have: out.append(t[i:j]); i = j; break
            else:
                if SAME_SOUND.get(t[i]) in self.have: out.append(SAME_SOUND[t[i]]); i += 1; continue
                die(f'в Audio-CMN нет записи для «{t[i]}» (в «{t}»)')
        return out
    def word(self, t):
        parts = self.split(t)
        return np.concatenate([self.rec(p) for p in parts]), parts

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    if not args or not os.path.isdir(args[0]): die('укажи папку audio-cmn/96k/hsk (см. начало файла)')
    bank = Bank(args[0])
    need = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools', 'check_audio.js'), ROOT, '--json'],
                                     capture_output=True, check=True, text=True).stdout)
    report = []
    for w in need['words']:
        name = 'w_' + hexname(w)
        if not force and os.path.exists(os.path.join(AUDIO, name + '.mp3')): continue
        x, parts = bank.word(w); save(x, name)
        report.append(f'{w}: ' + ('запись целиком' if len(parts) == 1 else ' + '.join(parts)))
    for st in need['stories']:
        name = 's_' + st['id']
        if not force and os.path.exists(os.path.join(AUDIO, name + '.mp3')): continue
        seq = []
        for line in st['lines']:
            for tok in line:
                if len(tok) < 2 and not re.match(r'[㐀-鿿]', tok):
                    seq.append(np.zeros(int(SR * (GAP_COMMA if tok in '，、,' else GAP_STOP)), np.float32))
                else:
                    seq.append(bank.word(tok)[0])
            if not line or len(line[-1]) != 1 or re.match(r'[㐀-鿿]', line[-1]):
                seq.append(np.zeros(int(SR * GAP_STOP), np.float32))
        while len(seq) > 1 and not seq[-1].any(): seq.pop()
        save(np.concatenate(seq), name)
        report.append(f'история {st["id"]}: {sum(len(l) for l in st["lines"])} кусков')
    # WREC / SREC in data.js: everything that now has a file
    words = [w for w in need['words'] if os.path.exists(os.path.join(AUDIO, 'w_' + hexname(w) + '.mp3'))]
    stories = [s['id'] for s in need['stories'] if os.path.exists(os.path.join(AUDIO, 's_' + s['id'] + '.mp3'))]
    p = os.path.join(ROOT, 'src', 'data.js'); src = open(p, encoding='utf-8').read()
    wrec = 'const WREC = new Set(' + json.dumps(words, ensure_ascii=False).replace('","', '", "') + ');'
    srec = 'const SREC = new Set(' + json.dumps(stories).replace('","', '", "') + ');'
    src = re.sub(r'const WREC = new Set\(\[.*?\]\);', lambda m: wrec, src, count=1, flags=re.S)
    if 'const SREC' in src: src = re.sub(r'const SREC = new Set\(\[.*?\]\);', lambda m: srec, src, count=1, flags=re.S)
    else: src = src.replace(wrec, wrec + '\n/* Recorded stories (Audio-CMN, Yue Tan, CC BY-SA 4.0): whole story read from audio/s_<id>.mp3, word recordings in a row. */\n' + srec, 1)
    open(p, 'w', encoding='utf-8').write(src)
    print('\n'.join(report) or 'всё уже есть')
    print(f'WREC: {len(words)}, SREC: {len(stories)}')

if __name__ == '__main__':
    main()
