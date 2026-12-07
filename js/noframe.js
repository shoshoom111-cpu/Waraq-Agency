/* منع فتح لوحة التحكم داخل إطار موقع ثاني (clickjacking). ملف مستقل عشان سياسة الأمان (CSP) تمنع أي سكربت داخل الصفحة */
try { if (window.top !== window.self && window.top.location.origin !== location.origin) throw 0; } catch (e) { document.documentElement.style.display = "none"; try { window.top.location = location.href; } catch (_) {} }
