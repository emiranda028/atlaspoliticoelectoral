#!/usr/bin/env python3
"""Base musical propia (sin derechos de terceros): pad suave La m - Fa - Do - Sol con un arpegio leve.
Uso: python3 tools/video/musica.py <salida.wav> <duración en segundos>  (requiere numpy)"""
import sys, wave
import numpy as np
out_path, T = sys.argv[1], float(sys.argv[2]); sr = 44100; n = int(sr * T); t = np.arange(n) / sr
chords = [[110, 220, 261.63, 329.63], [87.31, 174.61, 220, 261.63], [130.81, 261.63, 329.63, 392], [98, 196, 246.94, 293.66]]
seg = T / 4; out = np.zeros(n)
for i, ch in enumerate(chords):
    s0 = i * seg; env = np.clip((t - (s0 - 1.2)) / 1.2, 0, 1) * np.clip(((s0 + seg + 1.2) - t) / 1.2, 0, 1)
    for j, f in enumerate(ch):
        a = 0.22 if j == 0 else 0.12
        for det in (-0.6, 0.6):
            out += a * env * np.sin(2 * np.pi * (f + det) * t) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * t + j))
    step = 60 / 96 / 2
    for k in range(int(seg / step)):
        st = s0 + k * step; f = ch[1 + (k % 3)] * 2; m = (t >= st) & (t < st + 0.6); tt = t[m] - st
        out[m] += 0.05 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6)
out *= np.clip(t / 2, 0, 1) * np.clip((T - t) / 2.5, 0, 1); out = out / np.max(np.abs(out)) * 0.6
with wave.open(out_path, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
