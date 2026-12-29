/**
 * ARKAN | أركان — Local File Protocol Helper
 * Warns gently if opened via file:// instead of a local server (required by ES Modules & Firebase SDK)
 */
(function () {
  if (window.location.protocol === "file:") {
    window.addEventListener("DOMContentLoaded", function () {
      const banner = document.createElement("div");
      banner.className =
        "bg-crimson-accent text-pure-white px-4 py-3 text-center font-label text-sm border-b border-outline-dark";
      banner.innerHTML =
        "تنبيه: لتشغيل وحدات JavaScript والاتصال المباشر بقاعدة بيانات Firebase، يرجى فتح المشروع عبر خادم محلي (Live Server أو الضغط مرتين على ملف <code class='font-mono bg-obsidian px-2 py-0.5 rounded'>تشغيل-المتجر.bat</code>).";
      document.body.prepend(banner);
    });
  }
})();
