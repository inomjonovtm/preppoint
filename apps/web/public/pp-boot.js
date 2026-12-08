/*
 * Sahifa chizilishidan oldin (head'da, telegram-web-app.js dan keyin): tayyor HTML'li landing faqat kirmagan
 * brauzer foydalanuvchisiga ko'rinsin. Telegram Mini App, kirgan foydalanuvchi, dev rejim yoki boshqa manzil
 * (masalan /tests — nginx unga ham bosh sahifa HTML'ini beradi) bo'lsa, <html> «pp-cr» oladi va index.html'dagi
 * uslub #root ichidagini yashiradi; main.tsx ilovani chizishdan oldin klassni olib tashlaydi.
 * Ro'yxat src/prerenderPaths.ts bilan bir xil. CSP inline skriptga ruxsat bermaydi — shuning uchun alohida fayl.
 */
(function () {
  try {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    var pages = { '/': 1, '/ru': 1, '/sat': 1, '/ielts': 1, '/cefr': 1 };
    // qo'llanma va kalkulyatorlar (aniq ro'yxat build'da) — kirgan foydalanuvchiga ham ochiq sahifa
    var prefixes = ['/qollanma', '/kalkulyator', '/ru/guide', '/ru/kalkulyator'];
    var guide = false;
    for (var i = 0; i < prefixes.length; i++) if (p === prefixes[i] || p.indexOf(prefixes[i] + '/') === 0) guide = true;
    var w = window.Telegram && window.Telegram.WebApp;
    // Telegram ichida (initData bo'lmasa ham — platforma ma'lum): landing ko'rinmasin, main.tsx o'zi hal qiladi
    var tgApp = !!(w && (w.initData || (w.platform && w.platform !== 'unknown')));
    var app = tgApp || /[?&]dev=\d/.test(location.search);
    if (!app && !guide) {
      try {
        app = !!localStorage.getItem('pp.webToken') || !!sessionStorage.getItem('marra.dev');
      } catch (e) {
        /* saqlash yopiq — kirmagan deb hisoblanadi */
      }
    }
    if (guide ? tgApp : app || !pages[p]) document.documentElement.className += ' pp-cr';
  } catch (e) {
    /* noop */
  }
})();
