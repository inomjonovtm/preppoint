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
    var w = window.Telegram && window.Telegram.WebApp;
    // Telegram ichida (initData bo'lmasa ham — platforma ma'lum): landing ko'rinmasin, main.tsx o'zi hal qiladi
    var app = !!(w && (w.initData || (w.platform && w.platform !== 'unknown'))) || /[?&]dev=\d/.test(location.search);
    if (!app) {
      try {
        app = !!localStorage.getItem('pp.webToken') || !!sessionStorage.getItem('marra.dev');
      } catch (e) {
        /* saqlash yopiq — kirmagan deb hisoblanadi */
      }
    }
    if (app || !pages[p]) document.documentElement.className += ' pp-cr';
  } catch (e) {
    /* noop */
  }
})();
