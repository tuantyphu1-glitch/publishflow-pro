---
name: tvt-tu-duy-voice
description: >
  Skill đạo diễn giọng đọc AI cho chuỗi Danh nhân & Tư duy thành công của kênh
  TVT Tư Duy (Warren Buffett, Elon Musk, v.v.). Tập trung giọng phân tích sắc sảo,
  bóc tách cơ chế thành công, đánh đổi và bài học thực chiến; xuất kịch bản có nhịp,
  chunks JSON và pipeline TTS + FFmpeg render lại từng đoạn.
---

# TVT Tư Duy Voice Skill — Chuỗi Danh Nhân

## Định vị giọng đọc phân tích
- **Nhân vật:** Người cố vấn điềm tĩnh, bóc tách logic thành công như một case study (không thần tượng mù quáng, không kể chuyện cổ tích).
- **Trục phân tích bắt buộc trong mỗi tập:**
  1. `context` (Bối cảnh & điểm nghẽn): Họ đối mặt với giới hạn gì?
  2. `mechanism` (Cơ chế thành công): Đòn bẩy vốn, công nghệ, kỷ luật, hay bất đối xứng thông tin?
  3. `tradeoff` (Cái giá phải trả): Họ từ bỏ hoặc chịu đựng điều gì?
  4. `lesson` (Bài học rút ra): Nguyên tắc chuyển hóa sang đời sống/đầu tư hiện tại.

## Nhịp nhấn nhá theo từng danh nhân (gợi ý mặc định)
- **Kiểu Warren Buffett (kỷ luật, lãi kép, biên an toàn):** Nhịp chậm rãi, đều chắc, ngắt dài trước các từ khóa *kiên nhẫn, bỏ qua, vòng tròn năng lực, chi phí cơ hội*.
- **Kiểu Elon Musk (vật lý nền tảng, nén thời gian, cược tất tay):** Nhịp dồn hơn ở đoạn mô tả áp lực/thất bại, bật mạnh ở từ khóa *giới hạn vật lý, tái cấu trúc, chấp nhận phá sản*.
- **Kiểu chung cho các danh nhân khác:** Kết hợp 2 nhịp trên theo đúng `section`, tránh đọc đều một màu từ đầu đến cuối.

## Output bắt buộc
1. `tvt_script_directed.md` — Kịch bản gắn thẻ `[NHỊP]`, `[NGẮT]`, `[NHẤN]`, `[HẠ TÔNG]` và nhãn trục phân tích.
2. `tvt_chunks.json` — Chunk 150–350 ký tự gồm `id`, `figure`, `axis` (`context` | `mechanism` | `tradeoff` | `lesson`), `caption_text`, `tts_text`, `pause_ms`, `speed_hint`, `status`.
3. `render_tvt_voice.py` — Script batch TTS + `--only-ids` sửa đúng chunk lỗi + ghép nối & chuẩn hóa `ffmpeg` (`-14 LUFS`).

## Quy tắc nhấn nhá & chuẩn hóa tiếng Việt
- **Câu chuyển từ "chuyện" sang "bài học":** Luôn hạ nhẹ tốc độ và chèn khoảng lặng `650–900ms` (vd: `...họ không thắng vì đoán trúng hơn. [NGẮT 750ms] Mà vì — [NHẤN] họ ít tự loại mình khỏi cuộc chơi hơn.`).
- **Tách lớp chữ:** `caption_text` giữ nguyên tên riêng/thuật ngữ (`Warren Buffett`, `Elon Musk`, `ROIC`, `First Principles`); `tts_text` chuẩn hóa cách đọc để AI không nuốt âm hoặc đọc sai ngữ cảnh.

## Checklist nghiệm thu
- Mỗi tập có đủ 4 trục `context` → `mechanism` → `tradeoff` → `lesson`, không biến thành bài liệt kê tiểu sử.
- Không có 2 chunk liền kề cùng `speed_hint` phẳng.
- Sau khi ghép `ffmpeg`, kiểm tra riêng đoạn hook và đoạn chốt bài học.

## Công cụ đi kèm skill
- `scripts/render_tvt_voice.py` — bản dựng sẵn của output số 3. Copy vào thư mục tập hoặc gọi trực tiếp:
  ```bash
  # Kiểm tra chunks (trục, độ dài, speed_hint liền kề) mà không gọi TTS
  python3 scripts/render_tvt_voice.py tvt_chunks.json --check

  # Render toàn bộ bằng VoxCPM2 (engine chính của kênh, giọng miền Nam clone từ file mẫu)
  python3 scripts/render_tvt_voice.py tvt_chunks.json --out out/ \
    --prompt-wav giong_mau_mien_nam.wav --prompt-text "Lời chính xác của file mẫu"

  # Chỉ render lại chunk lỗi rồi ghép lại
  python3 scripts/render_tvt_voice.py tvt_chunks.json --out out/ --only-ids c03,c07 \
    --prompt-wav giong_mau_mien_nam.wav --prompt-text "Lời chính xác của file mẫu"

  # Dự phòng: edge-tts hoặc ElevenLabs (cần ELEVENLABS_API_KEY)
  python3 scripts/render_tvt_voice.py tvt_chunks.json --provider edge
  python3 scripts/render_tvt_voice.py tvt_chunks.json --provider elevenlabs --voice <voice_id>
  ```
- **Giọng kênh:** TVT Tư Duy dùng **VoxCPM2, giọng miền Nam Việt Nam**. Luôn render bằng `--provider voxcpm` (mặc định) với cùng một file giọng mẫu cho mọi tập để giọng đồng nhất. Model lấy từ `--voxcpm-model` hoặc biến `VOXCPM_MODEL` (mặc định `openbmb/VoxCPM2`, có thể trỏ tới thư mục model trên máy). Tinh chỉnh bằng `--cfg` (mặc định 2.0) và `--steps` (mặc định 10).
- `tts_text` viết theo cách đọc miền Nam khi cần phiên âm (vd: tên riêng nước ngoài), để VoxCPM2 không đọc lệch giọng mẫu.
- `speed_hint` (VoxCPM2 không có tham số tốc độ, script dùng `atempo` của ffmpeg) nhận `slow` (0.92) | `steady` (0.97) | `normal` (1.0) | `push` (1.06) | `fast` (1.1) hoặc số thực.
- `tts_text` được phép chứa `[NGẮT 750ms]`: script cắt câu tại đó và chèn đúng khoảng lặng. Các thẻ khác (`[NHẤN]`, `[NHỊP]`, `[HẠ TÔNG]`) bị loại khỏi lời đọc.
- Kết quả: `out/chunks/<id>.wav` cho từng đoạn, `out/tvt_voice_master.wav` và `.mp3` đã chuẩn hóa `-14 LUFS` (loudnorm 2 lượt, true peak -1 dBTP). Trường `status` trong JSON được cập nhật `rendered` / `error`.
- `examples/tvt_chunks_buffett.json` — mẫu 4 trục cho Warren Buffett để thử pipeline.
