/* Draws a QR code on a canvas (uses vendor/qrcode.js) and handles download/share. */
(function () {
  "use strict";

  function makeCanvas(text, size) {
    const qr = qrcode(0, "M");   // auto size, medium error correction
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount(), quiet = 3, cells = n + quiet * 2;
    const scale = Math.max(2, Math.floor((size || 720) / cells));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = scale * cells;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#123B36";
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    return canvas;
  }

  function toBlob(canvas) {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  async function download(canvas, filename) {
    const blob = await toBlob(canvas);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Phones can share the QR image straight to WhatsApp (the sender picks the chat).
  async function canShareImage(canvas) {
    if (!navigator.canShare || !navigator.share) return false;
    const blob = await toBlob(canvas);
    return navigator.canShare({ files: [new File([blob], "plan-qr.png", { type: "image/png" })] });
  }
  async function shareImage(canvas, text) {
    const blob = await toBlob(canvas);
    const file = new File([blob], "plan-qr.png", { type: "image/png" });
    await navigator.share({ files: [file], text });
  }

  window.VPQR = { makeCanvas, download, canShareImage, shareImage };
})();
