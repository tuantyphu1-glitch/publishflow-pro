#!/usr/bin/env python3
"""Batch TTS + FFmpeg pipeline cho chuỗi Danh nhân kênh TVT Tư Duy.

- Đọc tvt_chunks.json, kiểm tra theo checklist của skill tvt-tu-duy-voice.
- Render từng chunk bằng TTS (voxcpm | edge-tts | elevenlabs | dummy), áp speed_hint,
  hỗ trợ thẻ [NGẮT 750ms] ngay trong tts_text.
- --only-ids render lại đúng chunk lỗi, sau đó ghép toàn bộ & chuẩn hóa -14 LUFS.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

AXES = ("context", "mechanism", "tradeoff", "lesson")
SPEED_PRESETS = {"slow": 0.92, "steady": 0.97, "normal": 1.0, "push": 1.06, "fast": 1.1}
FLAT_HINTS = {"normal", "steady", "1", "1.0", ""}
SR = 48000
PAUSE_TAG = re.compile(r"\[\s*NGẮT\s*(\d+)\s*ms\s*\]", re.IGNORECASE)
OTHER_TAG = re.compile(r"\[[^\]]*\]")


# ---------------------------------------------------------------- helpers
def run(cmd: list[str]) -> subprocess.CompletedProcess:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Lệnh lỗi: {' '.join(cmd[:4])}...\n{res.stderr[-1500:]}")
    return res


def speed_value(hint) -> float:
    if hint is None or hint == "":
        return 1.0
    if isinstance(hint, (int, float)):
        return float(hint)
    s = str(hint).strip().lower()
    if s in SPEED_PRESETS:
        return SPEED_PRESETS[s]
    try:
        return float(s)
    except ValueError:
        raise ValueError(f"speed_hint không hợp lệ: {hint!r}")


def split_segments(tts_text: str) -> list[tuple[str, int]]:
    """Tách tts_text theo [NGẮT Nms] -> [(câu, pause_sau_ms), ...]."""
    out, pos = [], 0
    for m in PAUSE_TAG.finditer(tts_text):
        out.append((tts_text[pos:m.start()], int(m.group(1))))
        pos = m.end()
    out.append((tts_text[pos:], 0))
    cleaned = []
    for text, pause in out:
        text = re.sub(r"\s+", " ", OTHER_TAG.sub(" ", text)).strip()
        if text:
            cleaned.append((text, pause))
        elif cleaned:  # thẻ ngắt đứng liền nhau -> cộng dồn
            cleaned[-1] = (cleaned[-1][0], cleaned[-1][1] + pause)
    return cleaned


# ---------------------------------------------------------------- validation
def validate(chunks: list[dict]) -> list[str]:
    issues, ids = [], set()
    for i, c in enumerate(chunks):
        cid = c.get("id", f"#{i}")
        for key in ("id", "figure", "axis", "caption_text", "tts_text"):
            if not c.get(key):
                issues.append(f"[{cid}] thiếu trường `{key}`")
        if cid in ids:
            issues.append(f"[{cid}] trùng id")
        ids.add(cid)
        if c.get("axis") and c["axis"] not in AXES:
            issues.append(f"[{cid}] axis `{c['axis']}` không thuộc {AXES}")
        n = len(c.get("caption_text", ""))
        if n and not 150 <= n <= 350:
            issues.append(f"[{cid}] caption_text {n} ký tự (chuẩn 150–350)")
        try:
            speed_value(c.get("speed_hint"))
        except ValueError as e:
            issues.append(f"[{cid}] {e}")
    for a, b in zip(chunks, chunks[1:]):
        ha, hb = str(a.get("speed_hint", "")).lower(), str(b.get("speed_hint", "")).lower()
        if ha == hb and ha in FLAT_HINTS:
            issues.append(f"[{a.get('id')}→{b.get('id')}] 2 chunk liền kề cùng speed_hint phẳng `{ha or 'trống'}`")
    present = [c.get("axis") for c in chunks]
    for ax in AXES:
        if ax not in present:
            issues.append(f"Tập thiếu trục `{ax}`")
    order = [AXES.index(a) for a in present if a in AXES]
    if order != sorted(order):
        issues.append("Thứ tự trục chưa theo context → mechanism → tradeoff → lesson")
    return issues


# ---------------------------------------------------------------- TTS providers
_VOX = None


def tts_voxcpm(text: str, out_wav: Path, args) -> None:
    """VoxCPM2 — engine giọng chính của kênh (clone giọng miền Nam từ file mẫu)."""
    global _VOX
    try:
        from voxcpm import VoxCPM
        import soundfile as sf
    except ImportError:
        raise RuntimeError("Chưa có voxcpm. Cài: pip install voxcpm soundfile")
    if _VOX is None:
        print(f"  … nạp model {args.voxcpm_model} (lần đầu sẽ hơi lâu)")
        _VOX = VoxCPM.from_pretrained(args.voxcpm_model)
    kw = dict(text=text, cfg_value=args.cfg, inference_timesteps=args.steps)
    if args.prompt_wav:
        kw.update(prompt_wav_path=str(args.prompt_wav), prompt_text=args.prompt_text)
    wav = _VOX.generate(**kw)
    sr = getattr(getattr(_VOX, "tts_model", None), "sample_rate", 16000)
    sf.write(str(out_wav), wav, sr)


def tts_edge(text: str, out_mp3: Path, voice: str, rate_pct: int) -> None:
    exe = shutil.which("edge-tts")
    if not exe:
        raise RuntimeError("Chưa có edge-tts. Cài: pip install edge-tts")
    run([exe, "--voice", voice, f"--rate={rate_pct:+d}%", "--text", text, "--write-media", str(out_mp3)])


def tts_elevenlabs(text: str, out_mp3: Path, voice: str, model: str) -> None:
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        raise RuntimeError("Thiếu biến môi trường ELEVENLABS_API_KEY")
    if not voice:
        raise RuntimeError("ElevenLabs cần --voice <voice_id>")
    body = json.dumps({
        "text": text,
        "model_id": model,
        "voice_settings": {"stability": 0.55, "similarity_boost": 0.8, "style": 0.25},
    }).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
        data=body,
        headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        out_mp3.write_bytes(r.read())


def tts_dummy(text: str, out_mp3: Path) -> None:
    """Tạo tiếng bíp dài theo số chữ — để thử pipeline khi chưa có TTS."""
    dur = max(1.0, len(text.split()) * 0.32)
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
         f"sine=frequency=180:duration={dur:.2f}", "-ar", str(SR), str(out_mp3)])


# ---------------------------------------------------------------- audio
def silence(path: Path, ms: int) -> None:
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
         f"anullsrc=r={SR}:cl=mono", "-t", f"{ms / 1000:.3f}", "-c:a", "pcm_s16le", str(path)])


def to_wav(src: Path, dst: Path, atempo: float) -> None:
    filt = f"aresample={SR}"
    if abs(atempo - 1.0) > 1e-3:
        filt += f",atempo={atempo:.3f}"
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", filt,
         "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)])


def concat(wavs: list[Path], dst: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        for w in wavs:
            f.write(f"file '{w.resolve().as_posix()}'\n")
        lst = f.name
    try:
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
             "-c:a", "pcm_s16le", str(dst)])
    finally:
        os.unlink(lst)


def loudnorm(src: Path, dst_wav: Path, dst_mp3: Path, lufs: float) -> dict:
    base = f"loudnorm=I={lufs}:TP=-1.0:LRA=11"
    res = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af",
                          base + ":print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", res.stderr, re.S)
    if not m:
        raise RuntimeError("Không đo được loudness:\n" + res.stderr[-800:])
    s = json.loads(m.group(0))
    second = (f"{base}:measured_I={s['input_i']}:measured_TP={s['input_tp']}"
              f":measured_LRA={s['input_lra']}:measured_thresh={s['input_thresh']}"
              f":offset={s['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", second,
         "-ar", str(SR), "-c:a", "pcm_s16le", str(dst_wav)])
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(dst_wav), "-c:a", "libmp3lame",
         "-b:a", "192k", str(dst_mp3)])
    return s


# ---------------------------------------------------------------- main flow
def render_chunk(c: dict, args, chunk_dir: Path, tmp: Path) -> Path:
    tempo = speed_value(c.get("speed_hint"))
    parts = []
    for k, (text, pause) in enumerate(split_segments(c["tts_text"])):
        raw = tmp / f"{c['id']}_{k}_raw.{'wav' if args.provider == 'voxcpm' else 'mp3'}"
        if args.provider == "voxcpm":
            tts_voxcpm(text, raw, args)
            seg_tempo = tempo
        elif args.provider == "edge":
            # edge-tts tự đổi tốc độ, không cần atempo
            tts_edge(text, raw, args.voice or "vi-VN-NamMinhNeural", round((tempo - 1) * 100))
            seg_tempo = 1.0
        elif args.provider == "elevenlabs":
            tts_elevenlabs(text, raw, args.voice, args.model)
            seg_tempo = tempo
        else:
            tts_dummy(text, raw)
            seg_tempo = tempo
        wav = tmp / f"{c['id']}_{k}.wav"
        to_wav(raw, wav, seg_tempo)
        parts.append(wav)
        if pause:
            sil = tmp / f"{c['id']}_{k}_sil.wav"
            silence(sil, pause)
            parts.append(sil)
    out = chunk_dir / f"{c['id']}.wav"
    concat(parts, out)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("chunks", type=Path, help="đường dẫn tvt_chunks.json")
    ap.add_argument("--out", type=Path, default=Path("out"))
    ap.add_argument("--provider", choices=("voxcpm", "edge", "elevenlabs", "dummy"), default="voxcpm")
    ap.add_argument("--prompt-wav", type=Path, default=None, help="voxcpm: file giọng mẫu miền Nam (wav 5–20 giây)")
    ap.add_argument("--prompt-text", default="", help="voxcpm: lời chính xác của file giọng mẫu")
    ap.add_argument("--voxcpm-model", default=os.environ.get("VOXCPM_MODEL", "openbmb/VoxCPM2"),
                    help="voxcpm: id HuggingFace hoặc thư mục model trên máy")
    ap.add_argument("--cfg", type=float, default=2.0, help="voxcpm: cfg_value")
    ap.add_argument("--steps", type=int, default=10, help="voxcpm: inference_timesteps")
    ap.add_argument("--voice", default="", help="edge: tên giọng (mặc định vi-VN-NamMinhNeural); elevenlabs: voice_id")
    ap.add_argument("--model", default="eleven_multilingual_v2", help="model ElevenLabs")
    ap.add_argument("--only-ids", default="", help="danh sách id cách nhau dấu phẩy, chỉ render lại các chunk này")
    ap.add_argument("--lufs", type=float, default=-14.0)
    ap.add_argument("--check", action="store_true", help="chỉ kiểm tra chunks, không render")
    ap.add_argument("--strict", action="store_true", help="dừng nếu checklist có lỗi")
    args = ap.parse_args()

    if not shutil.which("ffmpeg"):
        print("Thiếu ffmpeg trong PATH.", file=sys.stderr)
        return 2
    if args.provider == "voxcpm" and not args.check:
        if not args.prompt_wav or not args.prompt_text:
            print("VoxCPM cần --prompt-wav và --prompt-text để giữ đúng giọng miền Nam của kênh.", file=sys.stderr)
            return 2
        if not args.prompt_wav.exists():
            print(f"Không thấy file giọng mẫu: {args.prompt_wav}", file=sys.stderr)
            return 2
    data = json.loads(args.chunks.read_text(encoding="utf-8"))
    chunks = data["chunks"] if isinstance(data, dict) else data

    issues = validate(chunks)
    print(f"Checklist: {len(issues)} vấn đề" if issues else "Checklist: đạt")
    for msg in issues:
        print("  -", msg)
    if args.check:
        return 1 if issues else 0
    if issues and args.strict:
        return 1

    only = {x.strip() for x in args.only_ids.split(",") if x.strip()}
    unknown = only - {c["id"] for c in chunks}
    if unknown:
        print(f"Không tìm thấy id: {', '.join(sorted(unknown))}", file=sys.stderr)
        return 2

    chunk_dir = args.out / "chunks"
    chunk_dir.mkdir(parents=True, exist_ok=True)
    failed = []
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        for c in chunks:
            target = chunk_dir / f"{c['id']}.wav"
            if only and c["id"] not in only and target.exists():
                continue
            try:
                render_chunk(c, args, chunk_dir, tmp)
                c["status"] = "rendered"
                print(f"  ✓ {c['id']} ({c.get('axis')}, speed={c.get('speed_hint')})")
            except Exception as e:  # noqa: BLE001
                c["status"] = "error"
                failed.append(c["id"])
                print(f"  ✗ {c['id']}: {e}", file=sys.stderr)
        args.chunks.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        if failed:
            print(f"\nChunk lỗi: {','.join(failed)} — sửa rồi chạy lại với --only-ids {','.join(failed)}")
            return 1

        seq = []
        for c in chunks:
            seq.append(chunk_dir / f"{c['id']}.wav")
            if int(c.get("pause_ms") or 0) > 0:
                sil = tmp / f"pause_{c['id']}.wav"
                silence(sil, int(c["pause_ms"]))
                seq.append(sil)
        raw = tmp / "raw_master.wav"
        concat(seq, raw)
        stats = loudnorm(raw, args.out / "tvt_voice_master.wav", args.out / "tvt_voice_master.mp3", args.lufs)

    print(f"\nXong: {args.out / 'tvt_voice_master.mp3'}")
    print(f"Loudness gốc {stats['input_i']} LUFS → mục tiêu {args.lufs} LUFS")
    print("Nhớ nghe riêng đoạn hook (chunk đầu) và đoạn chốt bài học (chunk `lesson` cuối).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
