
import { AppState, AudienceType, PresentationStyle } from '../types';

export const generatePresentationHTML = (state: AppState) => {
  const slides = state.slides;
  const audience = state.audience || AudienceType.ADULT;
  const style = state.style || PresentationStyle.STEVE_JOBS;

  const presets: Record<AudienceType, any> = {
    [AudienceType.CHILDREN]: { font: 'Nanum Gothic', bg: '#fffbeb', accent: '#f59e0b', text: '#7c2d12' },
    [AudienceType.YOUTH]: { font: 'Inter', bg: '#f9fafb', accent: '#10b981', text: '#111827' },
    [AudienceType.YOUNG_ADULT]: { font: 'Inter', bg: '#ffffff', accent: '#2563eb', text: '#0f172a' },
    [AudienceType.ADULT]: { font: 'Nanum Myeongjo', bg: '#f8fafc', accent: '#4338ca', text: '#1e293b' }
  };

  const p = presets[audience];

  const slidesHtml = slides.map((s, idx) => `
    <section class="page" id="page-${idx + 1}">
      <div class="page-content">
        <div class="visual-area">
          ${s.imageUrl ? `<img src="${s.imageUrl}" alt="Slide Visual">` : '<div class="placeholder">Visual Placeholder</div>'}
        </div>
        <div class="text-area">
          <div class="slide-num">${idx + 1} / ${slides.length}</div>
          <h1 class="title">${s.title}</h1>
          ${s.type === 1 ? `
            <div class="description">${s.description || ''}</div>
          ` : `
            <div class="sub-list">
              ${(s.subtitles || []).map(sub => `
                <div class="sub-item">
                  <div class="sub-title">${sub.subtitle}</div>
                  <div class="sub-desc">${sub.desc}</div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    </section>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>Sermon Deck - ${style}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Nanum+Myeongjo:wght@400;700&family=Noto+Sans+KR:wght@300;500;700&display=swap" rel="stylesheet">
  <style>
    body {
      background-color: #f1f5f9;
      font-family: '${p.font}', 'Noto Sans KR', sans-serif;
      margin: 0;
      color: ${p.text};
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .page {
      background: #ffffff;
      width: 100%;
      aspect-ratio: 16 / 9;
      margin-bottom: 40px;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      position: relative;
      page-break-after: always;
    }
    .page-content {
      display: flex;
      width: 100%;
      height: 100%;
    }
    .visual-area {
      flex: 1.2;
      background: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .visual-area img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .text-area {
      flex: 1;
      padding: 4rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      position: relative;
      background: ${p.bg};
    }
    .slide-num {
      position: absolute;
      top: 2rem;
      right: 2rem;
      font-size: 0.8rem;
      font-weight: bold;
      color: ${p.accent};
      opacity: 0.5;
    }
    .title {
      font-size: 3rem;
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 2rem;
      color: ${p.accent};
    }
    .description {
      font-size: 1.2rem;
      line-height: 1.6;
      opacity: 0.9;
    }
    .sub-list {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .sub-title {
      font-weight: 700;
      font-size: 1.3rem;
      margin-bottom: 0.2rem;
      color: ${p.accent};
    }
    .sub-desc {
      font-size: 1rem;
      opacity: 0.8;
    }

    @media print {
      body { background: none; }
      .container { padding: 0; max-width: none; }
      .page { box-shadow: none; margin-bottom: 0; border-radius: 0; }
    }
    
    /* Style Specific Overrides */
    ${style === PresentationStyle.STEVE_JOBS ? `
      .page-content { flex-direction: column; }
      .visual-area { flex: 2; }
      .text-area { flex: 1; align-items: center; text-align: center; }
      .title { font-size: 4rem; }
    ` : ''}

    ${style === PresentationStyle.BRUTALISM ? `
      .page { border: 4px solid #000; border-radius: 0; box-shadow: 10px 10px 0 #000; }
      .title { text-transform: uppercase; font-weight: 900; }
    ` : ''}
  </style>
</head>
<body>
  <div class="container">
    <div class="mb-8 flex justify-between items-end print:hidden">
      <div>
        <h1 class="text-2xl font-bold text-slate-800">Sermon Deck: ${state.sourceText.slice(0, 20)}...</h1>
        <p class="text-slate-500 text-sm">Target: ${audience} | Style: ${style}</p>
      </div>
      <button onclick="window.print()" class="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold shadow hover:bg-indigo-700 transition">PDF로 저장 / 인쇄</button>
    </div>
    ${slidesHtml}
  </div>
</body>
</html>
  `;
};
