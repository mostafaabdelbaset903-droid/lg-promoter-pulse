// Egyptian / retail-friendly Arabic. Keys are the English UI strings (with {vars}). Missing keys fall back to English.
export const AR = {
  // sign-in
  'demo mode': 'وضع تجريبي', 'Area Manager access': 'دخول مدير المنطقة', 'Sign in to your shift': 'سجّل دخولك للشيفت',
  Store: 'الفرع', Name: 'الاسم', '1 · Select store': '1 · اختار الفرع', '2 · Select your name': '2 · اختار اسمك', Delete: 'مسح',
  'Incorrect PIN': 'الرقم السري غلط', '← Promoter sign in': '→ دخول المروّج', 'Area Manager sign in': 'دخول مدير المنطقة', 'Area Manager': 'مدير المنطقة',
  Theme: 'المظهر', Language: 'اللغة', 'Light mode': 'الوضع الفاتح', 'Dark mode': 'الوضع الداكن',
  // shell
  Overview: 'الرئيسية', 'Daily Value Calc': 'حاسبة القيمة اليومية', 'Stock Waitlist': 'قائمة انتظار المخزون', 'Manager Dashboard': 'لوحة المدير',
  '30-Sec Pulse': 'نبض الـ30 ثانية', 'Daily Value Calculator': 'حاسبة القيمة اليومية', 'Smart Stock Waitlist': 'قائمة انتظار المخزون الذكية',
  'Area territory / {title}': 'منطقة المبيعات / {title}', 'Area Manager · all stores': 'مدير المنطقة · كل الفروع', Workspace: 'مساحة العمل',
  'Switch Account / Lock': 'تبديل الحساب / قفل', Lock: 'قفل', 'Open menu': 'فتح القائمة',
  // promoter home
  'Conversion {cv}%': 'نسبة التحويل {cv}%', 'Your engagements today': 'تعاملاتك النهاردة', 'Closed deals': 'صفقات مقفولة', 'Step-ups': 'ترقيات لموديل أعلى', 'Plus-ones': 'مبيعات إضافية',
  Engaged: 'تعامل', Closed: 'بيع', 'Step-up': 'ترقية', 'Plus-one': 'إضافي',
  '{n} of your waiting customers just got their model in stock. Action required.': 'عندك {n} عميل منتظر والموديل بتاعه وصل المخزن. محتاج تتصرف.',
  'No stock arrivals for your customers yet.': 'لسه مفيش موديلات وصلت لعملائك.', 'Open queue': 'افتح القائمة', 'Add customer': 'أضف عميل',
  // pulse
  'Shopper Engagements': 'تعاملات مع العملاء', 'Closed Deals': 'صفقات مقفولة', 'Step-Up Upgrades': 'ترقيات لموديل أعلى', 'Plus-One Cross-Sells': 'مبيعات إضافية (Plus-One)',
  Decrease: 'تقليل', Increase: 'زيادة', 'Submit Shift Report': 'إرسال تقرير الشيفت', 'Shift saved · {d} deals from {e} engagements': 'تم حفظ الشيفت · {d} صفقة من {e} تعامل',
  // calculator
  'Lower price (EGP)': 'السعر الأقل (جنيه)', 'Step-up price (EGP)': 'سعر الموديل الأعلى (جنيه)', '{n}d': '{n} يوم', 'Daily cost of stepping up': 'تكلفة الترقية في اليوم',
  'EGP/day': 'جنيه/يوم', '+{n} EGP total': '+{n} جنيه إجمالي', '“Back to basics” script': 'سكربت «الرجوع للأساسيات»',
  // waitlist
  'Waiting customer': 'عميل منتظر', 'Walk-in closed sale': 'بيع مباشر لعميل في المحل', 'Customer name': 'اسم العميل', 'Customer phone': 'موبايل العميل',
  'Pick a model first.': 'اختار الموديل الأول.', 'Save to Waitlist': 'حفظ في قائمة الانتظار', 'Log Closed Sale': 'تسجيل بيعة مقفولة', 'walk-in': 'بيع مباشر',
  'No customers yet.': 'مفيش عملاء لسه.', 'Walk-in customer': 'عميل زائر', Customer: 'عميل',
  'Customer added to waitlist': 'تمت إضافة العميل لقائمة الانتظار', 'Closed sale logged · 10-day check-in scheduled': 'تم تسجيل البيعة · متابعة بعد 10 أيام متجدولة',
  'Needs you': 'محتاجينك', 'Open waitlist →': '← افتح قائمة الانتظار', '● IN STOCK': '● متوفر بالمخزن', '{model} is in stock for {name}': 'الموديل {model} متوفر للعميل {name}',
  Call: 'اتصال', WhatsApp: 'واتساب', 'Closed Won': 'تم البيع', 'All caught up. No customers need a call.': 'خلصت كل حاجة. مفيش عملاء محتاجين اتصال.',
  'Closed won': 'تم البيع', '10-day check-in scheduled': 'متابعة بعد 10 أيام متجدولة',
  '10-Day Customer Check-In': 'متابعة العميل بعد 10 أيام', 'Bought {ago} ago': 'اشترى من {ago}', 'Mark Done': 'تم', 'Check-in marked done': 'تم تسجيل المتابعة',
  // status badges
  waiting: 'في الانتظار', matched: 'متوفر بالمخزن', notified: 'تم إبلاغ العميل', 'closed won': 'تم البيع', expired: 'منتهي',
  // model picker
  'Search model: OLED, 83, GC-…': 'ابحث عن الموديل: OLED, 83, GC-…', Model: 'الموديل', '{n} of {total} models': '{n} من {total} موديل', 'No model matches “{q}”.': 'مفيش موديل مطابق لـ «{q}».',
  // manager
  'Engagements today · selection': 'تعاملات النهاردة · المحدد', 'Recovery rate': 'نسبة استرجاع المبيعات', 'Lost-sale leads': 'عملاء مبيعات ضايعة', '10-day check-ins due': 'متابعات الـ10 أيام المستحقة',
  '{n} in-stock customers are waiting for a promoter call.': '{n} عميل موديله وصل وبينتظر اتصال من المروّج.', 'No pending stock matches. Update branch stock below.': 'مفيش عملاء ليهم مخزون وصل. حدّث مخزون الفرع من تحت.', Refresh: 'تحديث',
  'All branches': 'كل الفروع', 'All promoters': 'كل المروّجين', 'Recovery rate by branch': 'نسبة الاسترجاع لكل فرع', '{a} of {b} leads': '{a} من {b} عميل', 'Promoters · {n}': 'المروّجين · {n}',
  'recovery {p}%': 'الاسترجاع {p}%', '{e} eng · {d} deals': '{e} تعامل · {d} صفقة', '{n} open': '{n} مفتوح', '{n} check-in due': '{n} متابعة مستحقة',
  'Reset PIN': 'إعادة تعيين الرقم السري', 'New 4-digit PIN': 'رقم سري جديد (4 أرقام)', Save: 'حفظ',
  'Branch stock · quick update & CSV target': 'مخزون الفرع · تحديث سريع والفرع المستهدف لملف CSV', Branch: 'الفرع', Qty: 'الكمية', 'Update stock': 'تحديث المخزون',
  'Stock · {where} · {n} items': 'المخزون · {where} · {n} صنف', 'all branches': 'كل الفروع', 'Show selected branch': 'اعرض الفرع المحدد', 'Show all branches': 'اعرض كل الفروع',
  'No stock rows for {b}.': 'مفيش مخزون مسجّل لـ {b}.', 'this branch': 'الفرع ده',
  'Weekly stock CSV': 'ملف المخزون الأسبوعي CSV', or: 'أو', 'applies to': 'بيتطبّق على', 'selected branch': 'الفرع المحدد',
  'Upload CSV': 'رفع ملف CSV', 'Load sample': 'تحميل عيّنة', 'Export CSV': 'تصدير CSV', 'Clear {b} Stock': 'مسح مخزون {b}',
  '{a} of {r} rows applied · {m} customers alerted': '{a} من {r} صف اتطبّق · {m} عميل اتبلّغ', '2-column rows → {b}': 'صفوف العمودين ← {b}', 'Not matched ({n}):': 'غير مطابق ({n}):',
  'Customers · {n}': 'العملاء · {n}',
  'Confirm clear stock': 'تأكيد مسح المخزون', 'Clear branch stock?': 'مسح مخزون الفرع؟', 'Delete all {n} stock items for {b}? This cannot be undone.': 'مسح كل {n} صنف من مخزون {b}؟ مش هينفع التراجع.',
  'Other branches and customer waitlists are not touched.': 'الفروع التانية وقوائم انتظار العملاء مش هتتأثر.', Cancel: 'إلغاء', 'Delete {n} items': 'مسح {n} صنف',
  'Cleared {n} stock items for {b}': 'تم مسح {n} صنف من مخزون {b}', 'Pick a model first': 'اختار الموديل الأول', 'Enter a quantity': 'اكتب الكمية',
  'Stock updated · {n} promoter alert(s) sent': 'تم تحديث المخزون · {n} تنبيه اتبعت للمروّجين', 'PIN must be 4 digits': 'الرقم السري لازم يكون 4 أرقام', 'PIN updated': 'تم تحديث الرقم السري',
  // backend errors
  unauthorized: 'غير مصرّح: الرقم السري غلط', 'status not allowed': 'الحالة دي مش مسموحة', 'lead not open': 'العميل ده مش مفتوح', 'quantity must be 0 or more': 'الكمية لازم تكون 0 أو أكتر', 'branch required': 'اختار الفرع',
}
