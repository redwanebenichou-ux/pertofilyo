/* Red1 Studio invoice PDF generator.
   Renders a professional A4 invoice on canvas (so Arabic shaping and RTL
   layout are handled by the browser), stamps it with the Red1 Studio seal,
   then wraps the rendered pages in a real downloadable PDF file.
   No third-party library and no invoice data leaves the browser. */
(function () {
  'use strict';

  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const MARGIN = 88;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const RED = '#d1001f';
  const INK = '#171310';
  const MUTED = '#6f6259';
  const LINE = '#e8ddd4';
  const SOFT = '#faf7f4';

  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const text = (v) => String(v ?? '').trim();

  function roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapLines(ctx, value, maxWidth, maxLines) {
    const words = text(value).split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const lines = [];
    let line = '';
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !line) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    });
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = `${kept[maxLines - 1].replace(/…?$/, '')}…`;
      return kept;
    }
    return lines;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawLogo(ctx, img, x, y, size) {
    ctx.save();
    roundedRect(ctx, x, y, size, size, 22);
    ctx.fillStyle = '#100d0b';
    ctx.fill();
    ctx.clip();
    if (img) {
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#fff';
      ctx.font = '800 42px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('R1', x + size / 2, y + size / 2 + 2);
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(x + size / 2 + 34, y + size / 2 + 18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    roundedRect(ctx, x, y, size, size, 22);
    ctx.strokeStyle = 'rgba(23,19,16,.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawStamp(ctx, cx, cy, data, rtl) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = RED;
    ctx.fillStyle = RED;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 104, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'ltr';
    ctx.font = '800 31px "Playpen Sans Arabic", Arial, sans-serif';
    ctx.fillText('RED1', 0, -48);
    ctx.font = '800 24px "Playpen Sans Arabic", Arial, sans-serif';
    ctx.fillText('STUDIO', 0, -18);

    ctx.save();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, 18);
    ctx.lineTo(-8, 38);
    ctx.lineTo(34, -2);
    ctx.stroke();
    ctx.restore();

    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.font = '700 20px "Playpen Sans Arabic", Arial, sans-serif';
    ctx.fillText(data.labels.stamp || (rtl ? 'فاتورة معتمدة' : 'Approved invoice'), 0, 58);
    if (data.invoiceNumber) {
      ctx.direction = 'ltr';
      ctx.font = '700 16px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(String(data.invoiceNumber).slice(0, 24), 0, 86);
    }

    // Small ink imperfections make the seal read as a stamp, not a badge.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#fff';
    [[-72, -42, 18], [58, 34, 24], [12, -92, 14], [-34, 82, 20]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function makePage() {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    return { canvas, ctx };
  }

  function drawHeader(ctx, data, logo, rtl, compact) {
    const startX = rtl ? PAGE_W - MARGIN : MARGIN;
    const align = rtl ? 'right' : 'left';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'alphabetic';

    if (!compact) {
      ctx.fillStyle = '#100d0b';
      ctx.fillRect(0, 0, PAGE_W, 18);
      ctx.fillStyle = RED;
      ctx.fillRect(0, 18, PAGE_W, 7);
    }

    const logoSize = compact ? 64 : 92;
    const logoX = rtl ? PAGE_W - MARGIN - logoSize : MARGIN;
    const logoY = compact ? 54 : 72;
    drawLogo(ctx, logo, logoX, logoY, logoSize);

    const brandX = rtl ? PAGE_W - MARGIN - logoSize - 24 : MARGIN + logoSize + 24;
    ctx.textAlign = align;
    ctx.fillStyle = INK;
    ctx.font = `800 ${compact ? 34 : 44}px "Playpen Sans Arabic", Arial, sans-serif`;
    ctx.fillText(data.brand || 'Red1 Studio', brandX, logoY + (compact ? 38 : 48));
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${compact ? 20 : 23}px "Playpen Sans Arabic", Arial, sans-serif`;
    const sub = [data.tagline, data.contact].filter(Boolean).join('  ·  ');
    if (sub) {
      const lines = wrapLines(ctx, sub, 560, 2);
      lines.forEach((line, i) => ctx.fillText(line, brandX, logoY + (compact ? 68 : 82) + i * 28));
    }

    const titleX = rtl ? MARGIN : PAGE_W - MARGIN;
    ctx.textAlign = rtl ? 'left' : 'right';
    ctx.fillStyle = INK;
    ctx.font = `800 ${compact ? 38 : 54}px "Playpen Sans Arabic", Arial, sans-serif`;
    ctx.fillText(data.labels.invoice, titleX, logoY + (compact ? 42 : 54));
    if (data.invoiceNumber) {
      ctx.direction = 'ltr';
      ctx.fillStyle = RED;
      ctx.font = '800 27px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(`#${data.invoiceNumber}`, titleX, logoY + (compact ? 76 : 94));
      ctx.direction = rtl ? 'rtl' : 'ltr';
    }
    if (data.statusLabel && !compact) {
      ctx.font = '700 21px "Playpen Sans Arabic", Arial, sans-serif';
      const w = Math.max(150, ctx.measureText(data.statusLabel).width + 44);
      const x = rtl ? MARGIN : PAGE_W - MARGIN - w;
      const y = logoY + 112;
      roundedRect(ctx, x, y, w, 42, 21);
      ctx.fillStyle = data.remaining <= 0 && data.total > 0 ? '#e6f4ea' : '#fff1f3';
      ctx.fill();
      ctx.fillStyle = data.remaining <= 0 && data.total > 0 ? '#137333' : RED;
      ctx.textAlign = 'center';
      ctx.fillText(data.statusLabel, x + w / 2, y + 29);
    }

    const ruleY = compact ? 150 : 258;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN, ruleY);
    ctx.lineTo(PAGE_W - MARGIN, ruleY);
    ctx.stroke();
    ctx.fillStyle = RED;
    ctx.fillRect(rtl ? PAGE_W - MARGIN - 150 : MARGIN, ruleY - 2, 150, 5);
    return ruleY + 42;
  }

  function drawMeta(ctx, data, rtl, y) {
    const cards = [
      [data.labels.client, data.clientName, data.clientEmail],
      [data.labels.project, data.projectTitle, ''],
      [data.labels.issued, data.issued, data.due ? `${data.labels.due}: ${data.due}` : '']
    ].filter((card) => text(card[1]) || text(card[2]));
    if (!cards.length) return y;
    const gap = 18;
    const w = (CONTENT_W - gap * (cards.length - 1)) / cards.length;
    cards.forEach((card, index) => {
      const logicalIndex = rtl ? cards.length - 1 - index : index;
      const x = MARGIN + logicalIndex * (w + gap);
      roundedRect(ctx, x, y, w, 118, 20);
      ctx.fillStyle = SOFT;
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      ctx.stroke();
      const tx = rtl ? x + w - 22 : x + 22;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = MUTED;
      ctx.font = '700 20px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(card[0], tx, y + 36);
      ctx.fillStyle = INK;
      ctx.font = '800 25px "Playpen Sans Arabic", Arial, sans-serif';
      wrapLines(ctx, card[1], w - 44, 1).forEach((line) => ctx.fillText(line, tx, y + 72));
      if (card[2]) {
        ctx.fillStyle = MUTED;
        ctx.font = '500 20px "Playpen Sans Arabic", Arial, sans-serif';
        wrapLines(ctx, card[2], w - 44, 1).forEach((line) => ctx.fillText(line, tx, y + 101));
      }
    });
    return y + 150;
  }

  function columns(rtl) {
    // Logical columns: description, quantity, unit price, line total.
    const widths = [560, 120, 190, 194];
    const cols = [];
    let x = MARGIN;
    const order = rtl ? [3, 2, 1, 0] : [0, 1, 2, 3];
    order.forEach((logical) => {
      cols[logical] = { x, w: widths[logical] };
      x += widths[logical];
    });
    return cols;
  }

  function drawTableHeader(ctx, data, rtl, y) {
    const cols = columns(rtl);
    roundedRect(ctx, MARGIN, y, CONTENT_W, 58, 14);
    ctx.fillStyle = '#100d0b';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 22px "Playpen Sans Arabic", Arial, sans-serif';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    const labels = [data.labels.item, data.labels.qty, data.labels.price, data.labels.total];
    labels.forEach((label, i) => {
      const col = cols[i];
      ctx.textAlign = i === 0 ? (rtl ? 'right' : 'left') : 'center';
      const tx = i === 0 ? (rtl ? col.x + col.w - 20 : col.x + 20) : col.x + col.w / 2;
      ctx.fillText(label, tx, y + 38);
    });
    return y + 58;
  }

  function drawFooter(ctx, data, rtl, pageNumber, pageCount) {
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN, PAGE_H - 92);
    ctx.lineTo(PAGE_W - MARGIN, PAGE_H - 92);
    ctx.stroke();
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillStyle = MUTED;
    ctx.font = '500 20px "Playpen Sans Arabic", Arial, sans-serif';
    ctx.fillText(data.labels.thanks, rtl ? PAGE_W - MARGIN : MARGIN, PAGE_H - 52);
    ctx.direction = 'ltr';
    ctx.textAlign = rtl ? 'left' : 'right';
    ctx.fillText(`${data.brand || 'Red1 Studio'}  ·  ${pageNumber}/${pageCount}`, rtl ? MARGIN : PAGE_W - MARGIN, PAGE_H - 52);
  }

  async function renderPages(raw) {
    const data = {
      lang: raw.lang || 'ar',
      brand: text(raw.brand) || 'Red1 Studio',
      tagline: text(raw.tagline),
      contact: text(raw.contact),
      logoUrl: text(raw.logoUrl),
      invoiceNumber: text(raw.invoiceNumber),
      clientName: text(raw.clientName),
      clientEmail: text(raw.clientEmail),
      projectTitle: text(raw.projectTitle),
      issued: text(raw.issued),
      due: text(raw.due),
      statusLabel: text(raw.statusLabel),
      items: Array.isArray(raw.items) ? raw.items : [],
      total: Math.max(num(raw.total), 0),
      paid: Math.max(num(raw.paid), 0),
      remaining: Math.max(num(raw.remaining), 0),
      currency: raw.currency || 'DZD',
      notes: text(raw.notes),
      paymentLink: text(raw.paymentLink),
      money: typeof raw.money === 'function' ? raw.money : (v) => `${num(v).toLocaleString()} ${raw.currency || 'DZD'}`,
      labels: Object.assign({
        invoice: 'فاتورة', client: 'العميل', project: 'المشروع', issued: 'تاريخ الإصدار',
        due: 'تاريخ الاستحقاق', item: 'البند', qty: 'الكمية', price: 'السعر', total: 'الإجمالي',
        paid: 'المدفوع', remaining: 'المتبقي', stamp: 'فاتورة معتمدة',
        thanks: 'شكرًا لثقتكم بـ Red1 Studio.'
      }, raw.labels || {})
    };
    const rtl = data.lang === 'ar';
    const logo = await loadImage(data.logoUrl);
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch {}
    }

    const items = data.items.length ? data.items : [{
      description: data.projectTitle || data.labels.invoice,
      qty: 1,
      price: data.total
    }];

    const pages = [];
    let page = makePage();
    pages.push(page);
    let y = drawHeader(page.ctx, data, logo, rtl, false);
    y = drawMeta(page.ctx, data, rtl, y);
    y = drawTableHeader(page.ctx, data, rtl, y + 8);
    const cols = columns(rtl);

    items.forEach((item, index) => {
      const qty = num(item.qty ?? item.quantity ?? 1) || 1;
      const price = num(item.price ?? item.unit_price ?? item.amount);
      const description = text(item.description || item.title || item.name) || data.labels.item;
      page.ctx.font = '600 23px "Playpen Sans Arabic", Arial, sans-serif';
      const lines = wrapLines(page.ctx, description, cols[0].w - 40, 4);
      const rowH = Math.max(64, lines.length * 32 + 28);
      if (y + rowH > PAGE_H - 470) {
        page = makePage();
        pages.push(page);
        y = drawHeader(page.ctx, data, logo, rtl, true);
        y = drawTableHeader(page.ctx, data, rtl, y + 8);
      }
      const ctx = page.ctx;
      if (index % 2 === 1) {
        ctx.fillStyle = SOFT;
        ctx.fillRect(MARGIN, y, CONTENT_W, rowH);
      }
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN, y + rowH);
      ctx.lineTo(PAGE_W - MARGIN, y + rowH);
      ctx.stroke();

      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.fillStyle = INK;
      ctx.font = '600 23px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.textAlign = rtl ? 'right' : 'left';
      const descX = rtl ? cols[0].x + cols[0].w - 20 : cols[0].x + 20;
      lines.forEach((line, i) => ctx.fillText(line, descX, y + 40 + i * 32));

      ctx.textAlign = 'center';
      ctx.font = '700 23px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(String(qty), cols[1].x + cols[1].w / 2, y + 40);
      ctx.font = '600 22px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(data.money(price, data.currency), cols[2].x + cols[2].w / 2, y + 40);
      ctx.font = '800 23px "Playpen Sans Arabic", Arial, sans-serif';
      ctx.fillText(data.money(qty * price, data.currency), cols[3].x + cols[3].w / 2, y + 40);
      y += rowH;
    });

    const extraText = [data.notes, data.paymentLink].filter(Boolean).join('\n');
    const totalsH = 218;
    const notesH = extraText ? 112 : 0;
    if (y + 34 + totalsH + notesH > PAGE_H - 130) {
      page = makePage();
      pages.push(page);
      y = drawHeader(page.ctx, data, logo, rtl, true);
    }
    const ctx = page.ctx;
    y += 34;

    if (extraText) {
      roundedRect(ctx, MARGIN, y, CONTENT_W, 88, 18);
      ctx.fillStyle = SOFT;
      ctx.fill();
      ctx.fillStyle = RED;
      ctx.fillRect(rtl ? PAGE_W - MARGIN - 6 : MARGIN, y, 6, 88);
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = '#453a33';
      ctx.font = '500 21px "Playpen Sans Arabic", Arial, sans-serif';
      wrapLines(ctx, extraText, CONTENT_W - 52, 2)
        .forEach((line, i) => ctx.fillText(line, rtl ? PAGE_W - MARGIN - 26 : MARGIN + 26, y + 38 + i * 30));
      y += 112;
    }

    const boxW = 470;
    const boxX = rtl ? MARGIN : PAGE_W - MARGIN - boxW;
    roundedRect(ctx, boxX, y, boxW, totalsH, 22);
    ctx.fillStyle = '#100d0b';
    ctx.fill();
    const rows = [
      [data.labels.total, data.money(data.total, data.currency), true],
      [data.labels.paid, data.money(data.paid, data.currency), false],
      [data.labels.remaining, data.money(data.remaining, data.currency), false]
    ];
    rows.forEach(([label, value, grand], i) => {
      const ry = y + 58 + i * 62;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(boxX + 26, ry - 38);
        ctx.lineTo(boxX + boxW - 26, ry - 38);
        ctx.stroke();
      }
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = grand ? '#ffffff' : 'rgba(255,255,255,.72)';
      ctx.font = `${grand ? '800' : '600'} ${grand ? 27 : 23}px "Playpen Sans Arabic", Arial, sans-serif`;
      ctx.fillText(label, rtl ? boxX + boxW - 28 : boxX + 28, ry);
      ctx.textAlign = rtl ? 'left' : 'right';
      ctx.fillStyle = i === 2 && data.remaining > 0 ? '#ff5c73' : '#ffffff';
      ctx.font = `800 ${grand ? 28 : 24}px "Playpen Sans Arabic", Arial, sans-serif`;
      ctx.fillText(value, rtl ? boxX + 28 : boxX + boxW - 28, ry);
    });

    const stampCx = rtl ? PAGE_W - MARGIN - 190 : MARGIN + 190;
    drawStamp(ctx, stampCx, y + 104, data, rtl);

    pages.forEach((p, i) => drawFooter(p.ctx, data, rtl, i + 1, pages.length));
    return pages.map((p) => p.canvas);
  }

  function canvasToJpeg(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) { reject(new Error('invoice-render-failed')); return; }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      }, 'image/jpeg', 0.92);
    });
  }

  function buildPdfFromJpegs(jpegs) {
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;
    const push = (chunk) => {
      const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
      chunks.push(bytes);
      length += bytes.length;
    };
    const object = (id, body) => {
      offsets[id] = length;
      push(`${id} 0 obj\n`);
      if (Array.isArray(body)) body.forEach(push);
      else push(body);
      push('\nendobj\n');
    };

    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const pageIds = jpegs.map((_, i) => 3 + i * 3);
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${jpegs.length} >>`);
    jpegs.forEach((jpeg, i) => {
      const pageId = 3 + i * 3;
      const contentId = pageId + 1;
      const imageId = pageId + 2;
      const content = `q 595.28 0 0 841.89 0 0 cm /Im${i} Do Q\n`;
      object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
      object(contentId, [`<< /Length ${encoder.encode(content).length} >>\nstream\n`, content, 'endstream']);
      object(imageId, [
        `<< /Type /XObject /Subtype /Image /Width ${PAGE_W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
        jpeg,
        '\nendstream'
      ]);
    });
    const xref = length;
    const count = 3 + jpegs.length * 3;
    push(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let id = 1; id < count; id += 1) {
      push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }
    push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function createBlob(data) {
    const canvases = await renderPages(data || {});
    const jpegs = [];
    for (const canvas of canvases) jpegs.push(await canvasToJpeg(canvas));
    return buildPdfFromJpegs(jpegs);
  }

  function safeFilename(value) {
    return text(value).replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '') || 'invoice';
  }

  async function downloadBlob(blob, invoiceNumber) {
    const filename = `Red1-Studio-${safeFilename(invoiceNumber)}.pdf`;
    // Phones: the share sheet is the reliable save path (Files, Drive,
    // WhatsApp...). iOS Safari largely ignores a[download] for blob PDFs,
    // and some Android/in-app browsers drop the download if the blob URL
    // is revoked too quickly.
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return blob;
      }
    } catch (error) {
      if (error && error.name === 'AbortError') throw error;
      // fall through to the anchor/open path
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Give mobile download managers time to read the blob before revoking.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return blob;
  }

  async function download(data) {
    const blob = await createBlob(data);
    return downloadBlob(blob, data && data.invoiceNumber);
  }

  const api = { createBlob, download, downloadBlob, buildPdfFromJpegs, renderPages };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Red1InvoicePDF = api;
})();
