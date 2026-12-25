import fs from 'fs';

const API_KEY = process.env.GEMINI_API_KEY;
const FILE_PATH = './lessons.json';

async function run() {
  if (!API_KEY) {
    throw new Error('Thiếu GEMINI_API_KEY trong môi trường.');
  }

  const lessons = fs.existsSync(FILE_PATH)
    ? JSON.parse(fs.readFileSync(FILE_PATH, 'utf-8'))
    : [];

  const existing = lessons.map((l) => l.collocation).join(', ');

  const prompt = `
Bạn là huấn luyện viên tiếng Anh phỏng vấn Automation QA (trình độ B1-B2).
Hãy tạo đúng 5 collocations MỚI dùng trong phỏng vấn Automation QA đa chủ đề (API testing, shift-left testing, CI/CD & pipeline stability, test architecture & maintainability, root-cause analysis, test data & mocking, mobile/UI/regression, behavioral/stakeholder communication).
KHÔNG ĐƯỢC TRÙNG với các cụm đã có: ${existing}

Trả về DUY NHẤT một mảng JSON hợp lệ theo schema:
[
  {
    "id": "auto-${Date.now()}-1",
    "category": "Tên chủ đề",
    "collocation": "Cụm từ tiếng Anh",
    "ipa": "/phiên âm/",
    "meaning": "Nghĩa tiếng Việt ngắn gọn",
    "example": "1 câu trả lời phỏng vấn mẫu tiếng Anh (2-3 câu).",
    "commonMistake": "Lỗi người Việt hay sai -> Cách sửa đúng"
  }
]
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API lỗi ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const newItems = JSON.parse(rawText);

  if (!Array.isArray(newItems) || newItems.length === 0) {
    throw new Error('Phản hồi từ Gemini không phải mảng JSON hợp lệ.');
  }

  const updated = [...newItems, ...lessons];
  fs.writeFileSync(FILE_PATH, JSON.stringify(updated, null, 2), 'utf-8');
  console.log(`Đã thêm ${newItems.length} collocations mới.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
