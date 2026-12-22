// Arabic wording of the dashboard. The key is the English text exactly as written in the code; {name} marks a
// value filled in at run time. ar.test.ts fails when a t("â€¦") text has no entry here, so nothing is left
// half translated by accident.
export const AR: Record<string, string> = {
  // Shell and navigation
  Dashboard: "لوحة التحكم",
  Overview: "نظرة عامة",
  Trips: "الرحلات",
  Leads: "طلبات العملاء",
  KPIs: "المؤشرات",
  Settings: "الإعدادات",
  Menu: "القائمة",
  Close: "إغلاق",
  "Sign out": "تسجيل الخروج",
  Owner: "المالك",
  Admin: "مشرف",
  Unknown: "غير معروف",

  // Overview
  "Signed in as {email} ({role}). This is the operations dashboard: trips, leads and KPIs. The website itself is not edited here.":
    "تم تسجيل الدخول باسم {email} ({role}). هذه لوحة التشغيل: الرحلات وطلبات العملاء والمؤشرات. الموقع نفسه لا يُعدَّل من هنا.",
  "System status": "حالة النظام",
  "Sign-in (Supabase Auth)": "تسجيل الدخول (Supabase Auth)",
  Connected: "متصل",
  "Two-step verification": "التحقق بخطوتين",
  "Verified for this session": "تم التحقق في هذه الجلسة",
  "Database (DATABASE_URL)": "قاعدة البيانات (DATABASE_URL)",
  Configured: "مُعدّة",
  "Missing: sign-in rate limiting and leads need it":
    "غير موجودة: تحديد محاولات الدخول وطلبات العملاء يحتاجانها",
  "Admin host (ADMIN_HOST)": "عنوان لوحة التحكم (ADMIN_HOST)",
  "Exact host set": "تم تحديد العنوان بدقة",
  "Not set: any admin.* host is accepted": "غير محدد: يُقبل أي عنوان يبدأ بـ admin.",
  OK: "سليم",
  Check: "راجع",
  "Trips by status": "الرحلات حسب الحالة",
  "What is coming": "القادم",
  "Create and edit trips in English and German, with itinerary and photos, then preview and publish.":
    "أنشئ الرحلات وعدّلها بالإنجليزية والألمانية مع البرنامج والصور، ثم عاينها وانشرها.",
  "Open trips": "افتح الرحلات",
  "Leads and KPIs": "طلبات العملاء والمؤشرات",
  "Follow up requests from the trip planner and read the numbers (milestones 7.5 and 7.7).":
    "تابع الطلبات القادمة من مخطط الرحلة واقرأ الأرقام (المرحلتان 7.5 و7.7).",

  // Settings
  "Your account. Team management arrives with the Admin role.":
    "حسابك. إدارة الفريق تأتي مع دور المشرف.",
  "E-mail": "البريد الإلكتروني",
  Role: "الدور",
  On: "مُفعّل",

  // Trip states
  Draft: "مسودة",
  "In review": "قيد المراجعة",
  Published: "منشورة",
  Archived: "مؤرشفة",
  Active: "النشطة",
  draft: "مسودة",
  review: "مراجعة",
  live: "منشورة",

  // Trips list
  "Create and manage trips. Each language has its own content, slug and status.":
    "أنشئ الرحلات وأدرها. لكل لغة محتواها ورابطها وحالتها.",
  "New trip": "رحلة جديدة",
  "Preview storage: trips are kept in the serverâ€™s memory until the database step (7.4C).":
    "تخزين تجريبي: الرحلات محفوظة في ذاكرة الخادم إلى أن تصل خطوة قاعدة البيانات (7.4C).",
  "Filter by status": "تصفية حسب الحالة",
  Search: "بحث",
  "Title or slug": "العنوان أو الرابط",
  Style: "النمط",
  "All chips": "كل الوسوم",
  Destination: "الوجهة",
  "All destinations": "كل الوجهات",
  Apply: "تطبيق",
  Clear: "مسح",
  "No trips yet": "لا توجد رحلات بعد",
  "No trips match": "لا توجد رحلات مطابقة",
  "Create the first trip to get started.": "أنشئ أول رحلة للبدء.",
  "Try another status, filter or search.": "جرّب حالة أو تصفية أو بحثاً آخر.",
  "Ordering is available on the full Active list. Clear the search and filters to drag trips.":
    "الترتيب متاح على قائمة الرحلات النشطة كاملة. امسح البحث والتصفية لتتمكن من سحب الرحلات.",
  "Drag a trip by its handle to change the order, or use the arrow buttons. The public trip list follows this order.":
    "اسحب الرحلة من المقبض لتغيير الترتيب، أو استخدم أزرار الأسهم. قائمة الرحلات في الموقع تتبع هذا الترتيب.",
  "Saving the order…": "جارٍ حفظ الترتيب…",
  "Order saved. The public site is updated.": "تم حفظ الترتيب وتحديث الموقع.",
  "Drag to reorder": "اسحب لإعادة الترتيب",
  "No photo": "بدون صورة",
  "Home slot {n}": "خانة الرئيسية {n}",
  "{n} days": "{n} أيام",
  "from €{price}": "من €{price}",
  "no price yet": "لا يوجد سعر بعد",
  "Still missing to publish": "ناقص قبل النشر",
  "+{n} more": "+{n} أخرى",
  "Last change {date} by {who}": "آخر تعديل {date} بواسطة {who}",
  Edit: "تعديل",
  Preview: "معاينة",
  "View on site": "عرض في الموقع",
  "Move {title} earlier": "قدّم {title}",
  "Move {title} later": "أخّر {title}",

  // Home slots
  "Home page": "الصفحة الرئيسية",
  "Choose the {n} trips shown in â€œFeatured tripsâ€ on the home page, in this order. A trip only appears once it is published in the visitorâ€™s language. An empty slot is filled with the next trip of the list.":
    "اختر الرحلات الـ {n} التي تظهر في «رحلات مميزة» بالصفحة الرئيسية بهذا الترتيب. لا تظهر الرحلة إلا بعد نشرها بلغة الزائر. الخانة الفارغة تُملأ تلقائياً بالرحلة التالية في القائمة.",
  "Slot {n}": "الخانة {n}",
  "Automatic (next trip of the list)": "تلقائي (الرحلة التالية في القائمة)",
  "Live in {langs}": "منشورة بـ {langs}",
  " and ": " و",
  "Not published yet: it will not show until it is.": "لم تُنشر بعد: لن تظهر حتى تُنشر.",
  "No trip chosen.": "لم تُختر رحلة.",
  "Save home page": "حفظ الصفحة الرئيسية",
  "Saving…": "جارٍ الحفظ…",
  "Home page updated. The public site shows the new trips.":
    "تم تحديث الصفحة الرئيسية. الموقع يعرض الرحلات الجديدة.",
  "Could not save. Try again.": "تعذّر الحفظ. حاول مرة أخرى.",
  "The order is not valid.": "الترتيب غير صالح.",
  "The home page slots are not valid.": "خانات الصفحة الرئيسية غير صالحة.",
  "Nothing to change.": "لا يوجد ما يتغيّر.",
  "The list changed in the meantime. Reload the page and try again.":
    "تغيّرت القائمة في الأثناء. أعد تحميل الصفحة وحاول مرة أخرى.",
  "The home page has 3 slots.": "الصفحة الرئيسية بها 3 خانات.",
  "Each trip can fill only one slot.": "كل رحلة تشغل خانة واحدة فقط.",
  "One of the chosen trips no longer exists or is archived.":
    "إحدى الرحلات المختارة لم تعد موجودة أو أصبحت مؤرشفة.",

  // Notices and errors after a trip action
  "Saved.": "تم الحفظ.",
  "Saved as a draft. Nothing is public until you publish it.":
    "تم الحفظ كمسودة. لا يظهر شيء للعامة حتى تنشره.",
  "Copy created. Give each language its own slug before submitting it.":
    "تم إنشاء نسخة. أعطِ كل لغة رابطها الخاص قبل إرسالها.",
  "Submitted for review.": "تم الإرسال للمراجعة.",
  "Moved back to draft.": "أُعيدت إلى مسودة.",
  "Trip archived.": "تمت أرشفة الرحلة.",
  "Trip restored.": "تمت استعادة الرحلة.",
  "Trip deleted.": "تم حذف الرحلة.",
  "Published. The public page is updated; no redeploy needed.":
    "تم النشر. صفحة الموقع محدّثة ولا حاجة لإعادة نشر الموقع.",
  "Unpublished and moved back to draft. It is no longer on the public site.":
    "أُلغي النشر وعادت مسودة. لم تعد على الموقع.",
  "Saved, but not published yet: something is still missing. The bar at the bottom lists it.":
    "تم الحفظ لكن لم يتم النشر: ما زال هناك ناقص. الشريط السفلي يعرضه.",
  "Saved. Your role cannot publish, so ask an owner to publish it.":
    "تم الحفظ. دورك لا يسمح بالنشر، فاطلب من المالك نشرها.",
  "That trip no longer exists.": "هذه الرحلة لم تعد موجودة.",
  "That language has no translation yet.": "لا توجد ترجمة لهذه اللغة بعد.",
  "That action is not available for the current status.": "هذا الإجراء غير متاح في الحالة الحالية.",
  "A language of this trip is published. Unpublish it first.":
    "إحدى لغات هذه الرحلة منشورة. ألغِ نشرها أولاً.",
  "Restore the trip before publishing it.": "استعد الرحلة قبل نشرها.",
  "Another trip took that slug a moment ago. Change the slug and try again.":
    "رحلة أخرى أخذت هذا الرابط قبل لحظات. غيّر الرابط وحاول مرة أخرى.",
  "Add a URL slug first: the preview needs a page address.":
    "أضف رابط الصفحة أولاً: المعاينة تحتاج عنواناً للصفحة.",
  "Preview is not set up: set PREVIEW_SECRET (16+ characters) on the server and the public site.":
    "المعاينة غير مُعدّة: اضبط PREVIEW_SECRET (16 حرفاً فأكثر) على الخادم وعلى الموقع.",
  "Something went wrong. Please try again.": "حدث خطأ ما. حاول مرة أخرى.",
  // Leads
  "Requests from the trip planner.": "طلبات مخطط الرحلات.",
  "Requests from the trip planner. Personal data: only open what you need.":
    "طلبات مخطط الرحلات. بيانات شخصية: افتح ما تحتاجه فقط.",
  "Database not configured": "قاعدة البيانات غير معدة",
  "Set DATABASE_URL (or ADMIN_DATABASE_URL) to see leads here.":
    "اضبط DATABASE_URL (أو ADMIN_DATABASE_URL) لعرض الطلبات هنا.",
  "Export CSV": "تصدير CSV",
  All: "الكل",
  "Follow-up due": "موعد المتابعة",
  "Name, email or reference": "الاسم أو البريد أو المرجع",
  "Trip slug": "رابط الرحلة",
  Filter: "تصفية",
  "No leads match": "لا توجد طلبات مطابقة",
  "New requests from the planner appear here.": "ستظهر طلبات المخطط الجديدة هنا.",
  "Try fewer filters.": "جرّب عددًا أقل من المرشحات.",
  Received: "تاريخ الاستلام",
  Traveler: "المسافر",
  Trip: "الرحلة",
  Status: "الحالة",
  "Follow-up": "المتابعة",
  "General request": "طلب عام",
  Pages: "الصفحات",
  Previous: "السابق",
  Next: "التالي",
  traveler: "مسافر",
  travelers: "مسافرون",
  New: "جديد",
  Contacted: "تم التواصل",
  Qualified: "مؤهل",
  "Proposal sent": "أُرسل العرض",
  Lost: "مفقود",
  Reviews: "التقييمات",
  "Approve only reviews from real travelers.": "اعتمد التقييمات الواردة من مسافرين حقيقيين فقط.",
  "No reviews yet": "لا توجد تقييمات بعد",
  "Reviews sent from the website appear here.": "ستظهر هنا التقييمات المرسلة من الموقع.",
  Approve: "اعتماد",
  Reject: "رفض",
  "Operational numbers from real records.": "أرقام تشغيلية مستمدة من السجلات الفعلية.",
  "Set DATABASE_URL (or ADMIN_DATABASE_URL) to see KPIs here.":
    "اضبط DATABASE_URL (أو ADMIN_DATABASE_URL) لعرض المؤشرات هنا.",
  "Operational numbers from real records. Dates are UTC; every number is defined at the bottom of this page.":
    "أرقام تشغيلية مستمدة من السجلات الفعلية. التواريخ بتوقيت UTC وتعريف كل رقم أسفل الصفحة.",
  Period: "الفترة",
  "Group by": "التجميع حسب",
  Summary: "الملخص",
  Requests: "الطلبات",
  "Conversion rate": "معدل التحويل",
  "{converted} of {total} reached Converted": "تحول {converted} من أصل {total} إلى عملاء",
  "Median response time": "وسيط زمن الاستجابة",
  "{answered} answered, {unanswered} not yet":
    "تم الرد على {answered}، ولم يتم الرد على {unanswered} بعد",
  "No answered requests in this period": "لم تتم الإجابة عن أي طلب في هذه الفترة",
  "Waiting now": "طلبات تنتظر الآن",
  "Oldest since {date}": "أقدم طلب منذ {date}",
  "Nobody is waiting": "لا توجد طلبات قيد الانتظار",
  "Response time": "زمن الاستجابة",
  Median: "الوسيط",
  Average: "المتوسط",
  "Answered within 24 hours": "تم الرد خلال 24 ساعة",
  "How these numbers are calculated": "طريقة احتساب هذه الأرقام",
  "Requests per {group}": "الطلبات لكل {group}",
  Grey: "رمادي",
  "Grey: requests created. Teal: those that reached Converted.":
    "الرمادي: الطلبات المنشأة. الفيروزي: الطلبات التي تحولت إلى عملاء.",
  "Show as table": "عرض كجدول",
  Funnel: "مسار التحويل",
  "Share of the requests created in this period that reached each stage.":
    "نسبة الطلبات المنشأة في هذه الفترة التي وصلت إلى كل مرحلة.",
  "No requests in this period.": "لا توجد طلبات في هذه الفترة.",
  Value: "القيمة",
  "By country": "حسب الدولة",
  "By language": "حسب اللغة",
  "By source": "حسب المصدر",
  "By medium": "حسب الوسيط",
  "By campaign": "حسب الحملة",
  "By requested trip": "حسب الرحلة المطلوبة",
  "This week": "هذا الأسبوع",
  "This month": "هذا الشهر",
  "Last 7 days": "آخر 7 أيام",
  "Last 30 days": "آخر 30 يومًا",
  "Last 90 days": "آخر 90 يومًا",
  Day: "يوم",
  Week: "أسبوع",
  Month: "شهر",
  Language: "اللغة",
  Source: "المصدر",
  Medium: "الوسيط",
  Campaign: "الحملة",
  "Requested trip": "الرحلة المطلوبة",
  "By day": "يوميًا",
  "By week": "أسبوعيًا",
  "By month": "شهريًا",
  "Week of {date}": "أسبوع {date}",
  "Everything about the trip on one page. Save at any time; nothing is public until you publish.":
    "كل تفاصيل الرحلة في صفحة واحدة. احفظ في أي وقت؛ لن يظهر شيء للعامة حتى تنشره.",
  "Back to trips": "العودة إلى الرحلات",
  "This trip is archived. Restore it below to edit it.":
    "هذه الرحلة مؤرشفة. استعدها أدناه لتعديلها.",
  "Add photos, write the basics and save. Nothing is public until you publish it.":
    "أضف الصور واكتب المعلومات الأساسية واحفظ. لن يظهر شيء للعامة حتى تنشره.",
  "Last 12 months": "آخر 12 شهرًا",
  day: "يوم",
  week: "أسبوع",
  month: "شهر",
};
