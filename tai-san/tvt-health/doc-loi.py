# Tạo giọng đọc + mốc từng chữ. Chạy: python doc-loi.py <thư mục tạm>
import asyncio, json, sys, edge_tts

LOI = [
    "Thấy người ngất xỉu, bạn làm gì đầu tiên?",
    "Đừng vội đỡ họ ngồi dậy.",
    "Khi ngất, não đang bị thiếu máu.",
    "Cơ thể mất thăng bằng, rồi ngã xuống.",
    "Hãy đặt người bệnh nằm ngửa, ở nơi thoáng.",
    "Phụ nữ mang thai thì cho nằm nghiêng.",
    "Kiểm tra xem họ còn thở không.",
    "Nếu không thở, gọi một một năm và ép tim ngay.",
    "Nếu thở bình thường, không chấn thương, hãy kê chân cao khoảng ba mươi phân.",
    "Máu sẽ về não dễ hơn.",
    "Đừng tạt nước, đừng cho ăn uống khi chưa tỉnh.",
    "Quá một phút chưa tỉnh, đau ngực hay co giật, gọi ngay một một năm.",
    "Khi tỉnh, cho ngồi dậy thật từ từ.",
]

async def main(tam):
    ra = []
    for i, cau in enumerate(LOI):
        tu, tep = [], f"{tam}/c{i:02d}.mp3"
        with open(tep, "wb") as f:
            async for m in edge_tts.Communicate(cau, "vi-VN-HoaiMyNeural", boundary="WordBoundary").stream():
                if m["type"] == "audio":
                    f.write(m["data"])
                elif m["type"] == "WordBoundary":
                    tu.append([m["offset"] / 1e7, m["text"]])
        ra.append({"cau": cau, "tu": tu})
    json.dump(ra, open("loi-ngat.json", "w"), ensure_ascii=False, indent=1)

asyncio.run(main(sys.argv[1]))
