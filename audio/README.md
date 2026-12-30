# Recorded voices — Tone Perfect

Syllable recordings used by Hanzi7 for single characters (119 syllables × 4 voices: FV1, FV2, MV1, MV2).

Source and citation:

- Catherine Ryu, Mandarin Tone Perception & Production Team, and Michigan State University Libraries. *Tone Perfect: Multimodal Database for Mandarin Chinese.* https://tone.lib.msu.edu/
- Tone Perfect MP3 Dataset. Michigan State University Libraries. East Lansing, MI. https://listings.lib.msu.edu/toneperfect/ (accessed December 15, 2026).

License: Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0), https://creativecommons.org/licenses/by-nc-sa/4.0/. These files stay under that license.
Used with the authors' permission (December 2026) in a free, non-commercial app without ads or purchases.

Changes: converted from 320 kbit/s stereo MP3 to mono 24 kHz MP3 at 48 kbit/s; metadata removed; file names shortened (`ma1_FV1_MP3.mp3` → `ma1_FV1.mp3`).

## Words, phrases and stories (`w_*.mp3`, `s_*.mp3`)

Files `w_<hex codepoints joined by ->.mp3` (e.g. `w_4f60-597d.mp3` = 你好) are recordings of words and phrases by Yue Tan from Audio-CMN; files `s_<story id>.mp3` are whole stories made of the same recordings:

> Audio-CMN (CCBYSA-4.0, 2015), Yue Tan, Nicolas Vion, Hugo Pierre Lopez — https://github.com/hugolpz/audio-cmn

License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Changes: converted to mono MP3 48 kbit/s; phrases without a whole-phrase recording are the word/character recordings played one after another (no other processing). 19 of 42 items are whole-word recordings.

Stories and phrases without a whole recording are the word/character recordings played one after another with short pauses at punctuation (no other processing). Four characters with no single recording in Audio-CMN use another character with the same syllable and tone: 父→富 fù, 石→十 shí, 明→名 míng, 林→临 lín. Made by `tools/build_audio.py`; `tools/check_audio.js` fails the build if any word, story or character has no recording.
