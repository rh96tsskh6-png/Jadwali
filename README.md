# جدولي | Jadwali

تطبيق ويب عربي لتنظيم المناوبات والمواعيد وعرض التاريخين الهجري والميلادي. يضم أدوات لتقدير الدخل والالتزامات وعرض الطقس ومواقيت الصلاة. هذه نسخة الويب 3.0.21 وتعرض الحرف الأول من اسم البنك بدل شعاره.

Arabic, right-to-left calendar and rotating shift planner with Hijri and Gregorian dates. No build step is required.

## التشغيل محليًا

من داخل مجلد المشروع شغّل الأمر التالي ثم افتح [التطبيق محليًا](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

للتجربة، أضف دورة يومين عمل ويومين راحة، وحدد يوم البداية ثم تحقق من تكرارها بعد أربعة أيام. أعد تحميل الصفحة للتحقق من حفظ الإعدادات. يتطلب التخزين المؤقت عبر عامل الخدمة اتصال HTTPS أو localhost.

## الخصوصية

يحفظ التطبيق إعداداتك في المتصفح. مسح بيانات الموقع قد يحذفها. قد تتصل ميزات الطقس والخرائط والصلاة والتقاويم بمزودين خارجيين وترسل إحداثيات المكان المختار. راجع أذونات الموقع قبل تفعيلها. لا ترفع النسخ الاحتياطية أو البيانات المالية أو لقطات المواعيد الشخصية عند الإبلاغ عن مشكلة.

## المساهمة والترخيص

اذكر المتصفح وخطوات تكرار المشكلة والنتيجة المتوقعة ببيانات تجريبية. أرفق مع تعديلات الواجهة نتيجة اختبار اتجاه النص على شاشة هاتف.

Original project code is available under the MIT license in LICENSE. Third-party libraries, datasets and fonts retain their own terms in vendor/. See DINGGAO-LICENSE.txt for the adapted Liquid Dock component. External services are subject to their providers’ terms.
