/**
 * Opens a print-ready A6 QR stand card (same visual language as the printed
 * menu PDF) in a new window and triggers the print dialog.
 */
const SUBTITLES: Record<string, string> = {
  menu: 'Scan for our full menu',
  review: 'Scan to rate us on Google',
  book: 'Scan to reserve your table',
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printQrCard({
  slug,
  title,
  qrSrc,
  stableUrl,
}: {
  slug: string;
  title: string;
  qrSrc: string;
  stableUrl: string;
}): boolean {
  const win = window.open('', '_blank', 'width=560,height=760');
  if (!win) return false;

  const subtitle = SUBTITLES[slug] || 'Scan to open';
  const logo = `${window.location.origin}/favicon.png`;

  win.document.write(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>QR Card - ${escapeHtml(title)}</title>
<style>
  @page { size: 105mm 148mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #efece4; }
  body { font-family: Georgia, 'Times New Roman', serif; display: flex; align-items: flex-start; justify-content: center; }
  .card {
    position: relative; width: 105mm; height: 148mm; overflow: hidden;
    background:
      radial-gradient(circle at 96% 4%, rgba(217,155,38,.16) 0 14mm, transparent 14.2mm),
      radial-gradient(circle at 2% 98%, rgba(200,50,38,.10) 0 16mm, transparent 16.2mm),
      #f9f6ee;
  }
  .frame { position: absolute; inset: 4.2mm; border: 0.35mm solid #661610; }
  .frame-inner { position: absolute; inset: 5.8mm; border: 0.15mm solid #af8328; }
  .corner { position: absolute; width: 2.6mm; height: 2.6mm; background: #661610; }
  .c-tl { top: 2.9mm; left: 2.9mm; } .c-tr { top: 2.9mm; right: 2.9mm; }
  .c-bl { bottom: 2.9mm; left: 2.9mm; } .c-br { bottom: 2.9mm; right: 2.9mm; }
  .content { position: absolute; inset: 8mm 10mm; display: flex; flex-direction: column; align-items: center; text-align: center; }
  .brand { width: 100%; background: #1e0f0d; border-radius: 3mm; padding: 3.4mm 3mm 3mm; }
  .brand img { width: 13mm; height: 13mm; border-radius: 50%; object-fit: cover; display: block; margin: 0 auto 1.6mm; }
  .brand-name { color: #d9ae47; font-size: 4.7mm; font-weight: 700; letter-spacing: .5mm; line-height: 1.15; }
  .brand-sub { color: #ece7df; font-family: 'Segoe UI', Arial, sans-serif; font-size: 1.9mm; letter-spacing: .45mm; margin-top: 1.1mm; }
  .title { margin-top: 4.6mm; color: #c83226; font-size: 7.6mm; font-weight: 700; line-height: 1.1; }
  .subtitle { margin-top: 1.2mm; color: #6b6156; font-style: italic; font-size: 2.7mm; }
  .qr-frame { margin-top: 3.6mm; width: 58mm; background: #fff; border: 0.3mm solid #661610; border-radius: 2.4mm; padding: 2.2mm; }
  .qr-frame img { width: 100%; display: block; }
  .scan-bar { width: 58mm; margin-top: 1.4mm; background: #1e0f0d; color: #fff; border-radius: 2.6mm; padding: 2.2mm 0; font-size: 4.4mm; font-weight: 700; letter-spacing: 1.3mm; text-indent: 1.3mm; }
  .stable { margin-top: 1.5mm; color: #6b6156; font-family: 'Segoe UI', Arial, sans-serif; font-size: 1.9mm; word-break: break-all; }
  .powered { margin-top: auto; padding-top: 2.4mm; }
  .powered-label { color: #6b6156; font-family: 'Segoe UI', Arial, sans-serif; font-size: 1.8mm; letter-spacing: .6mm; }
  .powered-name { color: #661610; font-family: 'Segoe UI', Arial, sans-serif; font-weight: 700; font-size: 2.7mm; letter-spacing: .5mm; margin-top: .6mm; }
  @media print { html, body { background: #fff; } }
</style>
</head>
<body>
  <div class="card">
    <div class="frame"></div>
    <div class="frame-inner"></div>
    <span class="corner c-tl"></span><span class="corner c-tr"></span>
    <span class="corner c-bl"></span><span class="corner c-br"></span>
    <div class="content">
      <div class="brand">
        <img src="${escapeHtml(logo)}" alt="Namaste Darbar logo" />
        <div class="brand-name">NAMASTE DARBAR</div>
        <div class="brand-sub">A COMPLETE FAMILY RESTAURANT</div>
      </div>
      <div class="title">${escapeHtml(title)}</div>
      <div class="subtitle">${escapeHtml(subtitle)}</div>
      <div class="qr-frame"><img src="${escapeHtml(qrSrc)}" alt="QR code" /></div>
      <div class="scan-bar">SCAN ME</div>
      <div class="stable">${escapeHtml(stableUrl)}</div>
      <div class="powered">
        <div class="powered-label">POWERED BY</div>
        <div class="powered-name">GHOSTCODE DYNAMICS</div>
      </div>
    </div>
  </div>
  <script>
    (function () {
      var img = document.querySelector('.qr-frame img');
      function go() { setTimeout(function () { window.print(); }, 250); }
      if (img && img.complete) go(); else if (img) img.onload = go;
    })();
  </script>
</body>
</html>`);
  win.document.close();
  return true;
}
