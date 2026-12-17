# Builds the drum kit recordings in sounds/ from "Big Rusty Drums" and the cowbell of "Swirly Drums" (both Karoryfer Samples, CC0).
# Usage: python3 build.py <big-rusty-drums dir> <swirly-drums dir> <out dir>
import sys, os, subprocess, numpy as np
SR = 48000
BR, SW, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
def dec(path):
    raw = subprocess.run(['ffmpeg', '-v', '0', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
# piece: (folder, file stem, {mic: gain}, {velocity label: recorded layer}, takes, seconds)
KIT = {
  'kick':  ('kick_24/kick',       'k',         {'kick': 1, 'oh': 0.5},              {45: 5, 85: 9, 127: 13},           2, 0.7),
  'snare': ('snare_14/center',    'sn_center', {'top': 1, 'btm': 0.2, 'oh': 0.5},   {30: 2, 60: 5, 95: 8, 127: 10},    2, 0.9),
  'rim':   ('snare_14/sidestick', 'sn_ss',     {'top': 1, 'btm': 0.2, 'oh': 0.6},   {50: 2, 90: 3, 127: 4},            2, 0.45),
  'hat':   ('hihat_14/tc',        'ht_tc',     {'cl': 1, 'oh': 0.6},                {35: 2, 60: 4, 95: 6, 127: 8},     2, 0.35),
  'pedal': ('hihat_14/chik',      'ht_chik',   {'cl': 1, 'oh': 0.6},                {60: 2, 127: 4},                   2, 0.35),
  'open':  ('hihat_14/ho',        'ht_ho',     {'cl': 1, 'oh': 0.6},                {127: 3},                          2, 0.8),
  'ride':  ('ride_22/rd',         'rd',        {'cl': 1, 'oh': 0.7},                {50: 3, 90: 5, 127: 8},            2, 2.4),
  # brushes (swing): the same ride and snare, played with wire brushes
  'rideb': ('ride_22/brush',      'rd_b',      {'cl': 1, 'oh': 0.7},                {60: 2, 90: 3, 127: 4},            2, 2.0),
  'brush': ('snare_14/brush',     'sn_b',      {'top': 1, 'btm': 0.2, 'oh': 0.5},   {50: 3, 90: 5, 127: 7},            2, 0.6),
}
def peak(x, f, gain_db, q):   # peaking EQ (RBJ biquad)
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); b, a = b / a[0], a / a[0]
    y = np.zeros(len(x)); x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
    return y
def shape(x, secs):
    pk = np.max(np.abs(x)); on = int(np.argmax(np.abs(x) > pk * 0.03))
    x = x[max(0, on - 48):][:int(SR * secs)].copy()
    n = len(x); f = int(n * 0.35); x[n - f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2   # soft ending
    a = min(24, n); x[:a] *= np.linspace(0, 1, a)
    return x * (0.89 / np.max(np.abs(x)))
def save(name, x):
    p = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', '0', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', p], input=x.astype(np.float32).tobytes(), check=True)
    print(name, '%.2fs' % (len(x) / SR), os.path.getsize(p))
for k, (folder, stem, mics, layers, takes, secs) in KIT.items():
    for v, vl in layers.items():
        for n in range(1, takes + 1):
            parts = [g * dec(f'{BR}/Samples/{folder}/{m}/{stem}_vl{vl}_rr{n}.flac') for m, g in mics.items()]
            L = min(len(p) for p in parts)
            x = sum(p[:L] for p in parts)
            # phone speakers play almost nothing below 300 Hz: a bit more beater and body keeps the bass drum audible there
            if k == 'kick': x = peak(peak(peak(x, 2800, 9, 0.7), 180, 3, 1.0), 55, -4, 0.8)
            save(f'{k}-{v}-{n}', shape(x, secs))
for v, vl in {85: 5, 127: 8}.items():
    for n in (1, 2): save(f'bell-{v}-{n}', shape(dec(f'{SW}/Samples/cowbell/cowbell_vl{vl}_rr{n}.wav'), 0.6))
# brush sweep: pieces of the recorded stirring on the snare head, each shaped into one sweep (swell and release)
n = 0
for dl, rr, start in [(2, 1, 1.0), (2, 2, 3.0), (3, 1, 2.0), (3, 2, 5.0)]:
    parts = [g * dec(f'{BR}/Samples/snare_14/bstir/{m}/sn_stir_dl{dl}_rr{rr}.wav') for m, g in {'top': 1, 'btm': 0.2, 'oh': 0.5}.items()]
    x = sum(p[int(SR * start):int(SR * (start + 0.9))] for p in parts)
    t = np.linspace(0, 1, len(x)); x = x * np.sin(np.pi * t ** 0.7) ** 2
    n += 1; save(f'swish-100-{n}', x * (0.89 / np.max(np.abs(x))))
