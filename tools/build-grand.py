#!/usr/bin/env python3
"""Baut die kompakten Flügel-Bänke für Musikwerkzeug aus Open Grand (Lune II).

Quelle (nicht im Repository, nie committen):
  .grand-src/layers.json, keys-18.mp3, keys-68.mp3, keys-115.mp3
  aus https://github.com/o-zhu/open_grand (CC BY 4.0, siehe sounds/grand/NOTICE.txt)

Ergebnis:
  sounds/grand/v1-18.mp3, v1-68.mp3, v1-115.mp3   Stereo, 48 kHz, CBR 128 kbit/s
  sounds/grand/v1.json  {"18":[{offset,duration,gain,levels[127]}, ... 33], "68":..., "115":...}

Auswahl: MIDI 33 bis 97 in Zweierschritten (33 Töne je Bank), Eintrag i = MIDI 33+2i.
Jeder Ton wird samplegenau mit seiner vollen Original-Dauer (komplettes Ausklingen)
übernommen, ohne Normalisierung, Fade oder Filter. Einzige Pegeländerung ist ein
für alle Töne konstanter Ausgleich des gemessenen LAME-Pegelverlusts (--trim-db,
mit ffmpeg 4.4/LAME 3.100 +0,446 dB). Zwischen den Tönen und
am Ende liegt digitale Stille (--gap). offset/duration gelten für das neue MP3 bei
gapless decoding (Encoder-Delay und Padding laut LAME-Header entfernt). gain und
levels sind unverändert aus layers.json übernommen.

Aufruf vom Projektstamm:
  python3 tools/build-grand.py                 # bauen und prüfen
  python3 tools/build-grand.py --check-only    # nur vorhandene Ausgabe prüfen
  python3 tools/build-grand.py --status sounds/grand/STATUS.md

Benötigt Python 3.8+ und ffmpeg/ffprobe mit libmp3lame. numpy wird genutzt, falls
vorhanden, sonst rechnet die Prüfung in reinem Python (langsamer, gleiches Ergebnis).
Exit-Code 0 nur, wenn alle Prüfungen bestanden sind.
"""
import argparse
import hashlib
import json
import math
import os
import subprocess
import sys
from array import array

try:
    import numpy as np
except ImportError:  # Prüfung funktioniert auch ohne numpy
    np = None

SR = 48000
CH = 2
FRAME = CH * 4  # f32le Stereo, Bytes pro Sample-Frame
LAYERS = (18, 68, 115)
MIDI = list(range(33, 98, 2))
FIRST_MIDI = 21
BITRATE = "128k"

# Grenzwerte der Prüfung
MIN_CORR = 0.985      # Pearson-Korrelation je Ton (Mitte L+R), MP3 -> MP3
MAX_LEVEL_DB = 0.2    # Abweichung RMS-Pegel je Ton
MAX_SIZE = 5_000_000  # Bytes je Bank, Plausibilitätsgrenze

assert len(MIDI) == 33 and MIDI[0] == 33 and MIDI[-1] == 97


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def run(cmd, data=None):
    p = subprocess.run(cmd, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if p.returncode:
        raise SystemExit("Fehler: %s\n%s" % (" ".join(cmd), p.stderr.decode(errors="replace")))
    return p.stdout


def probe(ffprobe, path):
    out = run([ffprobe, "-v", "error", "-select_streams", "a:0",
               "-show_entries", "stream=codec_name,sample_rate,channels,bit_rate",
               "-of", "json", path])
    return json.loads(out)["streams"][0]


def decode(ffmpeg, path, gapless=True):
    """Dekodiert zu f32le Stereo 48 kHz. gapless=False behält Encoder-Delay und Padding."""
    cmd = [ffmpeg, "-v", "error", "-nostdin"]
    if not gapless:
        cmd += ["-flags2", "+skip_manual"]
    cmd += ["-i", path, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le",
            "-ar", str(SR), "-ac", str(CH), "-"]
    return run(cmd)


def floats(buf):
    if np is not None:
        return np.frombuffer(buf, dtype="<f4").astype(np.float64)
    a = array("f")
    a.frombytes(buf)
    if sys.byteorder != "little":
        a.byteswap()
    return a


def mono(x):
    """Mitte (L+R)/2 aus interleavtem Stereo."""
    if np is not None:
        return (x[0::2] + x[1::2]) * 0.5
    return array("d", ((l + r) * 0.5 for l, r in zip(x[0::2], x[1::2])))


def side(x):
    if np is not None:
        return (x[0::2] - x[1::2]) * 0.5
    return array("d", ((l - r) * 0.5 for l, r in zip(x[0::2], x[1::2])))


def corr(a, b):
    n = min(len(a), len(b))
    if n == 0:
        return float("nan")
    if np is not None:
        a, b = a[:n], b[:n]
        a = a - a.mean()
        b = b - b.mean()
        d = math.sqrt(float(a @ a) * float(b @ b))
        return float(a @ b) / d if d else float("nan")
    sa = sb = saa = sbb = sab = 0.0
    for x, y in zip(a[:n], b[:n]):
        sa += x
        sb += y
        saa += x * x
        sbb += y * y
        sab += x * y
    cov = sab - sa * sb / n
    va = saa - sa * sa / n
    vb = sbb - sb * sb / n
    return cov / math.sqrt(va * vb) if va > 0 and vb > 0 else float("nan")


def rms(a):
    if len(a) == 0:
        return 0.0
    if np is not None:
        return math.sqrt(float(a @ a) / len(a))
    return math.sqrt(sum(x * x for x in a) / len(a))


def peak(a):
    if len(a) == 0:
        return 0.0
    if np is not None:
        return float(np.abs(a).max())
    return max(abs(x) for x in a)


def db(v):
    return 20 * math.log10(v) if v > 0 else -math.inf


def best_lag(ref, sig, center, radius, n):
    """Lag (Samples) mit maximaler Korrelation von sig[center+lag:] zu ref[:n]."""
    best = (-2.0, 0)
    for lag in range(-radius, radius + 1):
        s = center + lag
        if s < 0 or s + n > len(sig):
            continue
        c = corr(ref[:n], sig[s:s + n])
        if c == c and c > best[0]:
            best = (c, lag)
    return best[1], best[0]


def onset(x, thresh):
    for i, v in enumerate(x):
        if abs(v) > thresh:
            return i
    return -1


def pick_layer(layers, velocity):
    for layer in layers:
        if layer[0].get("velocity") == velocity:
            return layer
    raise SystemExit("Fehler: keine Schicht mit velocity %d in layers.json" % velocity)


def build_bank(args, layer, velocity):
    src = os.path.join(args.src, "keys-%d.mp3" % velocity)
    info = probe(args.ffprobe, src)
    if int(info["sample_rate"]) != SR or int(info["channels"]) != CH:
        raise SystemExit("Fehler: %s ist nicht 48 kHz Stereo: %s" % (src, info))
    raw = decode(args.ffmpeg, src)
    frames = len(raw) // FRAME
    end = max(k["offset"] + k["duration"] for k in layer)
    if frames < round(end * SR):
        raise SystemExit("Fehler: %s dekodiert %d Samples, layers.json braucht %d"
                         % (src, frames, round(end * SR)))

    gap = round(args.gap * SR)
    parts, entries, segs, pos = [], [], [], 0
    for m in MIDI:
        key = layer[m - FIRST_MIDI]
        a = round(key["offset"] * SR)
        n = round(key["duration"] * SR)
        if abs(a - key["offset"] * SR) > 0.01 or abs(n - key["duration"] * SR) > 0.01:
            log("Hinweis: MIDI %d offset/duration nicht samplegenau, gerundet" % m)
        if len(key["levels"]) != 127:
            raise SystemExit("Fehler: MIDI %d hat %d levels" % (m, len(key["levels"])))
        seg = raw[a * FRAME:(a + n) * FRAME]
        parts += [seg, bytes(gap * FRAME)]
        segs.append((m, pos, n, a))
        entries.append({
            "offset": round(pos / SR, 6),
            "duration": round(n / SR, 6),
            "gain": key["gain"],
            "levels": key["levels"],
        })
        pos += n + gap
    pcm = b"".join(parts)
    return src, raw, pcm, entries, segs


def encode(ffmpeg, pcm, out, trim_db=0.0):
    """CBR-MP3 mit LAME-Header (Delay/Padding). trim_db ist eine für die ganze Datei
    konstante Verstärkung, die nur den Pegelverlust des Encoders ausgleicht."""
    tmp = out + ".tmp.mp3"
    af = ["-af", "volume=%.4fdB:precision=float" % trim_db] if trim_db else []
    run([ffmpeg, "-v", "error", "-nostdin", "-y",
         "-f", "f32le", "-ar", str(SR), "-ac", str(CH), "-i", "-"] + af + [
         "-c:a", "libmp3lame", "-b:a", BITRATE, "-ar", str(SR), "-ac", str(CH),
         "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact",
         tmp], data=pcm)
    os.replace(tmp, out)


def codec_loss(args, velocity, src_raw, entries, out):
    """Median der Pegeldifferenz neu - Quelle über alle Töne einer Bank in dB."""
    new = floats(decode(args.ffmpeg, out))
    src = floats(src_raw)
    diffs = []
    for i, e in enumerate(entries):
        a_new = round(e["offset"] * SR)
        n = round(e["duration"] * SR)
        a_src = round(args._layer[velocity][MIDI[i] - FIRST_MIDI]["offset"] * SR)
        diffs.append(db(rms(new[a_new * CH:(a_new + n) * CH])) - db(rms(src[a_src * CH:(a_src + n) * CH])))
    diffs.sort()
    return diffs[len(diffs) // 2]


def verify_bank(args, velocity, src_raw, entries, out):
    """Vergleicht das neue MP3 (gapless dekodiert) Ton für Ton mit der Quelle."""
    res = {"velocity": velocity, "file": out, "bytes": os.path.getsize(out), "ok": True,
           "problems": []}
    info = probe(args.ffprobe, out)
    res["probe"] = info
    if int(info["sample_rate"]) != SR or int(info["channels"]) != CH:
        res["problems"].append("nicht 48 kHz Stereo")
    new_raw = decode(args.ffmpeg, out)
    full_raw = decode(args.ffmpeg, out, gapless=False)
    gap = round(args.gap * SR)
    expect = sum(round(e["duration"] * SR) + gap for e in entries)
    got = len(new_raw) // FRAME
    res["samples"] = got
    res["expect"] = expect
    res["seconds"] = got / SR
    res["kbps"] = res["bytes"] * 8 / (got / SR) / 1000
    if got != expect:
        res["problems"].append("Länge gapless %d statt %d Samples" % (got, expect))

    new = floats(new_raw)
    src = floats(src_raw)
    full = floats(full_raw)
    new_m = mono(new)
    full_m = mono(full)

    # Encoder-Delay: Lage des ersten Einsatzes ohne vs. mit Gapless-Trim
    pk = peak(new_m[:SR])
    t = pk * 0.05
    o1, o2 = onset(new_m[:SR], t), onset(full_m[:2 * SR], t)
    lag, c = best_lag(new_m[o1:], full_m, o2, 16, 4800) if o1 >= 0 and o2 >= 0 else (0, 0)
    res["delay"] = (o2 + lag - o1) if o1 >= 0 and o2 >= 0 else None
    res["padding"] = (len(full_raw) - len(new_raw)) // FRAME - (res["delay"] or 0)

    notes, gaps = [], []
    for i, e in enumerate(entries):
        m = MIDI[i]
        a_new = round(e["offset"] * SR)
        n = round(e["duration"] * SR)
        # Quelle: gleiche Original-Position wie im Build
        layer_key = args._layer[velocity][m - FIRST_MIDI]
        a_src = round(layer_key["offset"] * SR)
        s = src[a_src * CH:(a_src + n) * CH]
        d = new[a_new * CH:(a_new + n) * CH]
        sm, dm = mono(s), mono(d)
        ss, ds = side(s), side(d)
        c_mid = corr(sm, dm)
        c_l, c_r = corr(s[0::2], d[0::2]), corr(s[1::2], d[1::2])
        c_side = corr(ss, ds)
        lvl = db(rms(dm)) - db(rms(sm))
        win = min(n, SR // 4) - 16
        lag, _ = best_lag(sm[8:8 + win], dm, 8, 4, win) if win > 0 else (0, 0)
        tail = db(rms(sm[-SR // 100:])) - db(peak(sm))
        width_src = db(rms(ss)) - db(rms(sm))
        width_new = db(rms(ds)) - db(rms(dm))
        notes.append({"midi": m, "corr": c_mid, "corrL": c_l, "corrR": c_r, "corrSide": c_side,
                      "levelDb": lvl, "lag": lag, "peak": db(peak(d)), "tailDb": tail,
                      "widthSrc": width_src, "widthNew": width_new})
        g = new[(a_new + n) * CH:(a_new + n + gap) * CH]
        gaps.append(db(peak(g)))
        if not (c_mid >= MIN_CORR):
            res["problems"].append("MIDI %d Korrelation %.4f" % (m, c_mid))
        if abs(lvl) > MAX_LEVEL_DB:
            res["problems"].append("MIDI %d Pegel %+.2f dB" % (m, lvl))
        if lag != 0:
            res["problems"].append("MIDI %d Versatz %d Samples" % (m, lag))

    res["notes"] = notes
    res["gapPeakDb"] = max(gaps)
    res["peakDb"] = db(peak(new))
    if res["peakDb"] >= 0:
        res["problems"].append("Clipping im dekodierten MP3 (%.2f dBFS)" % res["peakDb"])
    if res["bytes"] > MAX_SIZE:
        res["problems"].append("Datei größer als %d Bytes" % MAX_SIZE)
    res["ok"] = not res["problems"]
    return res


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def report(results, args):
    L = ["# STATUS Grand-Bänke v1", ""]
    ok = all(r["ok"] for r in results)
    trim = getattr(args, "applied_trim", None)
    L.append("**%s** · numpy: %s · gap %.3f s · %s CBR · %d Töne je Bank (MIDI 33–97, Schritt 2) · "
             "Encoder-Pegelausgleich %s"
             % ("Alle Prüfungen bestanden" if ok else "PRÜFUNG FEHLGESCHLAGEN",
                "ja" if np is not None else "nein", args.gap, BITRATE, len(MIDI),
                "%+.3f dB" % trim if trim is not None else "unbekannt (--check-only)"))
    L.append("")
    L.append("| Bank | Bytes | Dauer s | kbit/s | Delay | Padding | Korr. min (Mitte) | Korr. min L/R | "
             "Korr. min Seite | Pegel max dB | Peak dBFS | Lücke Peak dBFS | Ausklang min dB |")
    L.append("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    for r in results:
        ns = r["notes"]
        L.append("| %d | %d | %.3f | %.1f | %s | %s | %.4f | %.4f | %.3f | %+.3f | %.2f | %.1f | %.1f |" % (
            r["velocity"], r["bytes"], r["seconds"], r["kbps"],
            r["delay"], r["padding"],
            min(n["corr"] for n in ns),
            min(min(n["corrL"], n["corrR"]) for n in ns),
            min(n["corrSide"] for n in ns),
            max((n["levelDb"] for n in ns), key=abs),
            r["peakDb"], r["gapPeakDb"],
            max(n["tailDb"] for n in ns)))
    L.append("")
    L.append("Delay/Padding in Samples bei 48 kHz (ohne Gapless-Trim). Ausklang = RMS der letzten 10 ms "
             "relativ zum Ton-Peak (Quelle), schlechtester Ton. Lücke = lautester Wert in den Stillen "
             "nach den Tönen (MP3-Nachhall der Kodierung).")
    for r in results:
        if r["problems"]:
            L.append("")
            L.append("Probleme Bank %d: %s" % (r["velocity"], "; ".join(r["problems"])))
    L.append("")
    L.append("SHA-256:")
    for r in results:
        L.append("- `%s` %s" % (os.path.basename(r["file"]), sha(r["file"])))
    L.append("- `v1.json` %s" % sha(os.path.join(args.out, "v1.json")))
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", default=".grand-src")
    ap.add_argument("--out", default=os.path.join("sounds", "grand"))
    ap.add_argument("--gap", type=float, default=0.06, help="Stille zwischen Tönen in s")
    ap.add_argument("--ffmpeg", default="ffmpeg")
    ap.add_argument("--ffprobe", default="ffprobe")
    ap.add_argument("--trim-db", default="auto",
                    help="konstanter Encoder-Pegelausgleich in dB, 'auto' misst ihn (Standard), 0 = aus")
    ap.add_argument("--check-only", action="store_true")
    ap.add_argument("--status", help="Markdown-Bericht zusätzlich in diese Datei schreiben")
    ap.add_argument("--details", action="store_true", help="Werte je Ton ausgeben")
    args = ap.parse_args()

    with open(os.path.join(args.src, "layers.json")) as f:
        layers = json.load(f)
    args._layer = {v: pick_layer(layers, v) for v in LAYERS}
    for v, layer in args._layer.items():
        if len(layer) != 88:
            raise SystemExit("Fehler: Schicht %d hat %d Tasten" % (v, len(layer)))
    os.makedirs(args.out, exist_ok=True)
    json_path = os.path.join(args.out, "v1.json")

    bank, srcs = {}, {}
    trim = None if args.trim_db == "auto" else float(args.trim_db)
    for v in LAYERS:
        log("Bank %d: dekodieren und zusammensetzen" % v)
        src, raw, pcm, entries, _ = build_bank(args, args._layer[v], v)
        srcs[v] = raw
        bank[str(v)] = entries
        out = os.path.join(args.out, "v1-%d.mp3" % v)
        if not args.check_only:
            if trim is None:
                # Einmalig kalibrieren: LAME senkt den Pegel breitbandig (gemessen
                # mit ffmpeg 4.4/LAME 3.100: -0,445 dB, auch beim reinen Sinus).
                # Eine konstante Gegenverstärkung für alle Töne und Bänke hält den
                # Originalpegel, damit gain/levels aus layers.json unverändert gelten.
                encode(args.ffmpeg, pcm, out)
                trim = round(-codec_loss(args, v, raw, entries, out), 3)
                log("Encoder-Pegelausgleich %+.3f dB" % trim)
            log("Bank %d: kodieren %.1f s" % (v, len(pcm) / FRAME / SR))
            encode(args.ffmpeg, pcm, out, trim)
    args.applied_trim = trim
    if args.check_only:
        with open(json_path) as f:
            if json.load(f) != json.loads(json.dumps(bank)):
                raise SystemExit("Fehler: %s passt nicht zur Quelle/Parametern" % json_path)
    else:
        tmp = json_path + ".tmp"
        with open(tmp, "w") as f:
            json.dump(bank, f, separators=(",", ":"))
            f.write("\n")
        os.replace(tmp, json_path)

    results = []
    for v in LAYERS:
        log("Bank %d: prüfen" % v)
        r = verify_bank(args, v, srcs[v], bank[str(v)], os.path.join(args.out, "v1-%d.mp3" % v))
        results.append(r)
        if args.details:
            for n in r["notes"]:
                log("  %d MIDI %d corr %.5f L %.5f R %.5f S %.4f lvl %+.3f lag %d peak %.1f tail %.1f width %.1f/%.1f"
                    % (v, n["midi"], n["corr"], n["corrL"], n["corrR"], n["corrSide"], n["levelDb"],
                       n["lag"], n["peak"], n["tailDb"], n["widthSrc"], n["widthNew"]))
        srcs[v] = None

    text = report(results, args)
    print(text)
    if args.status:
        with open(args.status, "w") as f:
            f.write(text)
    sys.exit(0 if all(r["ok"] for r in results) else 1)


if __name__ == "__main__":
    main()
