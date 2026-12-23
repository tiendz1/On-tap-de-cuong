import type { StudyDeck } from '../types';
import { renderRichTextToHtml } from './mathRenderer';

export type PdfExportMode = 'exam' | 'answer_key';

function esc(str = ''): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function collectKatexStyles(): string {
  // Reuse loaded KaTeX CSS rules directly from the running app so offline/GitHub Pages print works 100%
  const chunks: string[] = [];
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | null = null;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        const txt = rule.cssText;
        if (txt.includes('.katex') || txt.includes('@font-face') && txt.includes('KaTeX')) {
          chunks.push(txt);
        }
      }
    }
  } catch {
    // Fallback to CDN link below
  }
  return chunks.join('\n');
}

function buildQuickKeyTables(deck: StudyDeck): string {
  const sections: string[] = [];

  if (deck.mcq.length > 0) {
    const rows: string[] = [];
    for (let i = 0; i < deck.mcq.length; i += 10) {
      const slice = deck.mcq.slice(i, i + 10);
      rows.push(`
        <tr>
          <th style="width:68px">Câu</th>
          ${slice.map((q) => `<th>${q.number}</th>`).join('')}
        </tr>
        <tr>
          <th>Đáp án</th>
          ${slice.map((q) => `<td class="key-ans">${esc(q.correctKey)}</td>`).join('')}
        </tr>
      `);
    }
    sections.push(`
      <div class="sub-h">Phần I. Trắc nghiệm nhiều phương án lựa chọn (${deck.mcq.length} câu)</div>
      <table class="key-table">${rows.join('')}</table>
    `);
  }

  if (deck.trueFalse.length > 0) {
    sections.push(`
      <div class="sub-h">Phần II. Trắc nghiệm Đúng / Sai (${deck.trueFalse.length} câu)</div>
      <table class="key-table">
        <tr>
          <th style="width:86px">Câu</th>
          <th>Ý a)</th>
          <th>Ý b)</th>
          <th>Ý c)</th>
          <th>Ý d)</th>
        </tr>
        ${deck.trueFalse
          .map(
            (q) => `
          <tr>
            <th>Câu ${q.number}</th>
            ${q.statements
              .map(
                (s) =>
                  `<td class="${s.isTrue ? 'tf-true' : 'tf-false'}">${s.isTrue ? 'Đúng' : 'Sai'}</td>`
              )
              .join('')}
          </tr>`
          )
          .join('')}
      </table>
    `);
  }

  if (deck.shortAnswer.length > 0) {
    const rows: string[] = [];
    for (let i = 0; i < deck.shortAnswer.length; i += 6) {
      const slice = deck.shortAnswer.slice(i, i + 6);
      rows.push(`
        <tr>
          <th style="width:86px">Câu</th>
          ${slice.map((q) => `<th>Câu ${q.number}</th>`).join('')}
        </tr>
        <tr>
          <th>Đáp án</th>
          ${slice
            .map((q) => `<td class="key-ans">${renderRichTextToHtml(q.acceptedAnswers[0] || '')}</td>`)
            .join('')}
        </tr>
      `);
    }
    sections.push(`
      <div class="sub-h">Phần III. Trả lời ngắn (${deck.shortAnswer.length} câu)</div>
      <table class="key-table">${rows.join('')}</table>
    `);
  }

  if (sections.length === 0) return '';
  return `<div class="section-title">BẢNG ĐÁP ÁN TRA CỨU NHANH</div>${sections.join('')}`;
}

function buildPrintableHtml(deck: StudyDeck, mode: PdfExportMode): string {
  const isKey = mode === 'answer_key';
  const katexCss = collectKatexStyles();

  const mcqHtml =
    deck.mcq.length > 0
      ? `
      <div class="section-title">PHẦN I. CÂU TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (${deck.mcq.length} câu)</div>
      ${deck.mcq
        .map(
          (q) => `
        <div class="q-block">
          <div class="q-prompt"><strong>Câu ${q.number}.</strong> ${renderRichTextToHtml(q.prompt)}</div>
          ${
            q.imageUrl
              ? `<div class="q-img"><img src="${q.imageUrl}" alt="Hình minh họa" />${
                  q.imageCaption ? `<div class="q-cap">${esc(q.imageCaption)}</div>` : ''
                }</div>`
              : ''
          }
          <div class="opt-grid">
            ${q.options
              .map((o) => {
                const highlight = isKey && o.key === q.correctKey;
                return `<div class="opt-item ${highlight ? 'opt-correct' : ''}"><strong>${o.key}.</strong> ${renderRichTextToHtml(o.text)}</div>`;
              })
              .join('')}
          </div>
          ${
            isKey && q.explanation
              ? `<div class="q-exp"><strong>Giải thích:</strong> ${renderRichTextToHtml(q.explanation)}</div>`
              : ''
          }
        </div>`
        )
        .join('')}
    `
      : '';

  const tfHtml =
    deck.trueFalse.length > 0
      ? `
      <div class="section-title">PHẦN II. CÂU TRẮC NGHIỆM ĐÚNG / SAI (${deck.trueFalse.length} câu)</div>
      ${deck.trueFalse
        .map(
          (q) => `
        <div class="q-block">
          <div class="q-prompt"><strong>Câu ${q.number}.</strong> ${renderRichTextToHtml(q.prompt)}</div>
          ${
            q.imageUrl
              ? `<div class="q-img"><img src="${q.imageUrl}" alt="Hình minh họa" />${
                  q.imageCaption ? `<div class="q-cap">${esc(q.imageCaption)}</div>` : ''
                }</div>`
              : ''
          }
          ${
            q.passage
              ? `<blockquote class="passage">${renderRichTextToHtml(q.passage, true)}${
                  q.source ? `<div class="passage-src">(${esc(q.source)})</div>` : ''
                }</blockquote>`
              : ''
          }
          <div class="tf-list">
            ${q.statements
              .map(
                (s) => `
              <div class="tf-row">
                <div class="tf-line">
                  ${
                    isKey
                      ? `<span class="tf-badge ${s.isTrue ? 'badge-true' : 'badge-false'}">${
                          s.isTrue ? 'ĐÚNG' : 'SAI'
                        }</span>`
                      : `<span class="tf-blank">[ Đ / S ]</span>`
                  }
                  <span><strong>${s.key})</strong> ${renderRichTextToHtml(s.text)}</span>
                </div>
                ${
                  isKey && s.explanation
                    ? `<div class="tf-exp">→ ${renderRichTextToHtml(s.explanation)}</div>`
                    : ''
                }
              </div>`
              )
              .join('')}
          </div>
        </div>`
        )
        .join('')}
    `
      : '';

  const saHtml =
    deck.shortAnswer.length > 0
      ? `
      <div class="section-title">PHẦN III. CÂU HỎI TRẢ LỜI NGẮN (${deck.shortAnswer.length} câu)</div>
      ${deck.shortAnswer
        .map(
          (q) => `
        <div class="q-block">
          <div class="q-prompt"><strong>Câu ${q.number}.</strong> ${renderRichTextToHtml(q.prompt)}</div>
          ${
            q.imageUrl
              ? `<div class="q-img"><img src="${q.imageUrl}" alt="Hình minh họa" />${
                  q.imageCaption ? `<div class="q-cap">${esc(q.imageCaption)}</div>` : ''
                }</div>`
              : ''
          }
          ${
            isKey
              ? `<div class="sa-ans"><strong>Đáp án:</strong> ${renderRichTextToHtml(
                  q.acceptedAnswers[0] || ''
                )}${
                  q.acceptedAnswers.length > 1
                    ? ` <span class="sa-alt">(Các cách viết khác: ${esc(
                        q.acceptedAnswers.slice(1).join(', ')
                      )})</span>`
                    : ''
                }</div>${
                  q.explanation
                    ? `<div class="q-exp"><strong>Hướng dẫn:</strong> ${renderRichTextToHtml(q.explanation)}</div>`
                    : ''
                }`
              : `<div class="answer-line">Trả lời: ....................................................................................</div>`
          }
        </div>`
        )
        .join('')}
    `
      : '';

  const essayHtml =
    deck.essay.length > 0
      ? `
      <div class="section-title">PHẦN IV. TỰ LUẬN (${deck.essay.length} câu)</div>
      ${deck.essay
        .map(
          (q) => `
        <div class="q-block">
          <div class="q-prompt"><strong>Câu ${q.number} (${q.maxPoints} điểm).</strong> ${renderRichTextToHtml(q.prompt)}</div>
          ${
            q.imageUrl
              ? `<div class="q-img"><img src="${q.imageUrl}" alt="Hình minh họa" />${
                  q.imageCaption ? `<div class="q-cap">${esc(q.imageCaption)}</div>` : ''
                }</div>`
              : ''
          }
          ${
            isKey
              ? `<div class="essay-key"><strong>Hướng dẫn trả lời:</strong><div class="essay-body">${renderRichTextToHtml(
                  q.modelAnswer,
                  true
                )}</div></div>`
              : `<div class="essay-lines"><div></div><div></div><div></div><div></div><div></div></div>`
          }
        </div>`
        )
        .join('')}
    `
      : '';

  const docTitle = isKey
    ? `ĐÁP ÁN & HƯỚNG DẪN GIẢI — ${deck.title}`
    : `ĐỀ ÔN TẬP — ${deck.title}`;

  const baseHref =
    typeof window !== 'undefined'
      ? `${window.location.origin}${
          import.meta.env.BASE_URL && import.meta.env.BASE_URL !== './'
            ? import.meta.env.BASE_URL
            : '/'
        }`
      : '/';

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<base href="${esc(baseHref)}" />
<title>${esc(docTitle)}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 15mm 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Be Vietnam Pro", "Segoe UI", Arial, sans-serif;
    font-size: 10.5pt;
    line-height: 1.5;
    color: #0f172a;
    margin: 0;
  }
  .doc-header {
    border-bottom: 2px solid #0f5c4e;
    padding-bottom: 10px;
    margin-bottom: 12px;
    text-align: center;
  }
  .doc-sub {
    font-size: 9.2pt;
    color: #475569;
    font-weight: 700;
    text-transform: uppercase;
  }
  .doc-title {
    font-size: 14.5pt;
    font-weight: 800;
    color: #0f5c4e;
    margin: 4px 0 3px;
  }
  .doc-meta {
    font-size: 9.5pt;
    color: #334155;
  }
  .student-info {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    font-size: 10pt;
    margin: 8px 0 12px;
    padding: 6px 10px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
  }
  .section-title {
    font-size: 11pt;
    font-weight: 800;
    color: #0f5c4e;
    background: #eaf5f2;
    border-left: 4px solid #0f5c4e;
    padding: 5px 10px;
    margin: 14px 0 8px;
    page-break-after: avoid;
  }
  .sub-h {
    font-size: 9.8pt;
    font-weight: 700;
    margin: 8px 0 4px;
    color: #1e293b;
  }
  .key-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
    font-size: 9.3pt;
  }
  .key-table th, .key-table td {
    border: 1px solid #cbd5e1;
    padding: 4px 6px;
    text-align: center;
  }
  .key-table th { background: #f1f5f9; font-weight: 700; }
  .key-ans { font-weight: 800; color: #0f5c4e; background: #f0fdf9; }
  .tf-true { font-weight: 700; color: #15803d; background: #f0fdf4; }
  .tf-false { font-weight: 700; color: #b91c1c; background: #fef2f2; }
  .q-block {
    break-inside: avoid;
    page-break-inside: avoid;
    border-bottom: 1px dashed #e2e8f0;
    padding: 7px 0 9px;
  }
  .q-prompt { margin-bottom: 5px; }
  .q-img { text-align: center; margin: 6px 0; }
  .q-img img {
    max-width: 90%;
    max-height: 220px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 4px;
    background: #fff;
  }
  .q-cap { font-size: 8.8pt; color: #475569; font-style: italic; margin-top: 2px; }
  .passage {
    margin: 6px 0 8px;
    padding: 7px 11px;
    background: #f8fafc;
    border-left: 3px solid #64748b;
    font-size: 10pt;
  }
  .passage-src { text-align: right; font-style: italic; font-size: 9pt; color: #475569; margin-top: 4px; }
  .opt-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    margin-bottom: 4px;
  }
  .opt-item { padding: 2px 6px; border-radius: 4px; }
  .opt-correct {
    background: #dcfce7;
    color: #14532d;
    font-weight: 700;
    border: 1px solid #86efac;
  }
  .q-exp {
    font-size: 9.4pt;
    color: #334155;
    background: #f8fafc;
    padding: 4px 8px;
    border-radius: 4px;
    margin-top: 4px;
  }
  .tf-list { display: flex; flex-direction: column; gap: 5px; }
  .tf-row { padding: 3px 6px; background: #fafafa; border-radius: 4px; }
  .tf-line { display: flex; align-items: flex-start; gap: 6px; }
  .tf-badge {
    display: inline-block;
    min-width: 44px;
    text-align: center;
    font-size: 8.4pt;
    font-weight: 800;
    padding: 1px 5px;
    border-radius: 4px;
    margin-top: 2px;
  }
  .tf-blank {
    display: inline-block;
    min-width: 48px;
    text-align: center;
    font-size: 8.5pt;
    color: #64748b;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    padding: 1px 4px;
    margin-top: 1px;
  }
  .badge-true { background: #dcfce7; color: #15803d; border: 1px solid #86efac; }
  .badge-false { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
  .tf-exp { font-size: 9.2pt; color: #475569; margin-left: 50px; margin-top: 2px; }
  .sa-ans {
    font-size: 10pt;
    color: #14532d;
    background: #dcfce7;
    border: 1px solid #86efac;
    display: inline-block;
    padding: 3px 9px;
    border-radius: 5px;
    margin: 4px 0;
  }
  .sa-alt { font-size: 9pt; color: #334155; font-weight: 400; }
  .answer-line { margin-top: 6px; font-size: 10pt; color: #475569; }
  .essay-key {
    margin-top: 6px;
    background: #f0fdf9;
    border: 1px solid #99f6e4;
    border-radius: 6px;
    padding: 7px 10px;
    font-size: 9.8pt;
  }
  .essay-body { margin-top: 4px; }
  .essay-lines div {
    height: 22px;
    border-bottom: 1px dotted #94a3b8;
  }
  .math-display { display: block; text-align: center; margin: 6px 0; }
  ${katexCss}
</style>
</head>
<body>
  <div class="doc-header">
    <div class="doc-sub">${esc(deck.institution || 'HỆ THỐNG ÔN ĐỀ CƯƠNG')}</div>
    <div class="doc-title">${esc(docTitle)}</div>
    <div class="doc-meta">${esc(deck.subject)}${deck.scope ? ` · ${esc(deck.scope)}` : ''}</div>
  </div>

  ${
    !isKey
      ? `<div class="student-info">
          <span><strong>Họ và tên:</strong> ........................................................</span>
          <span><strong>Lớp:</strong> ..............</span>
          <span><strong>Điểm:</strong> ..............</span>
        </div>`
      : ''
  }

  ${isKey ? buildQuickKeyTables(deck) : ''}
  ${mcqHtml}
  ${tfHtml}
  ${saHtml}
  ${essayHtml}

  <div style="text-align:center;margin-top:14px;font-size:9.5pt;color:#475569;">
    ———————— HẾT ————————
  </div>
</body>
</html>`;
}

/**
 * Opens a clean A4 print-to-PDF sheet via a hidden iframe (avoids browser popup blockers)
 * so students or admins can immediately Save as PDF or print a blank exam or detailed answer key.
 */
export function exportDeckToPdf(deck: StudyDeck, mode: PdfExportMode): void {
  const html = buildPrintableHtml(deck, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 2500);
    }
  };

  // Wait briefly for embedded images/fonts to settle before opening the Print/Save-as-PDF dialog
  const imgs = Array.from(doc.images || []);
  if (imgs.length === 0 || imgs.every((img) => img.complete)) {
    window.setTimeout(triggerPrint, 200);
  } else {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.setTimeout(triggerPrint, 180);
    };
    let loaded = 0;
    imgs.forEach((img) => {
      img.onload = img.onerror = () => {
        loaded++;
        if (loaded >= imgs.length) finish();
      };
    });
    window.setTimeout(finish, 1800);
  }
}
