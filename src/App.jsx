import React, { useEffect, useState } from "react";

const STORAGE_CODES_KEY = "resalat_alquran_issued_codes_v1";
const STORAGE_LESSONS_KEY = "resalat_alquran_lessons_v1";

// كلمات السر الخاصة بالمدير
const MANAGER_PASSWORDS = ["ADMIN-2026", "ADMIN-2026-B"];

const initialStudents = [
  {
    id: 1,
    code: "200101",
    name: "طالب 1",
    teacher: "المعلم عبد الله محمد",
    circle: "حلقة الفجر",
    subject: "قرآن كريم",
    status: "ثابت",
    memorization: "جزء عمّ + سورة الملك",
    review: "مراجعة يومية منتظمة",
    attendance: "96%",
    monthlyFee: "500 ج.م",
  },
  {
    id: 2,
    code: "200102",
    name: "طالب 2",
    teacher: "المعلم محمد",
    circle: "حلقة النور",
    subject: "قرآن كريم",
    status: "ثابت",
    memorization: "جزء تبارك (نصف الجزء)",
    review: "مراجعة أسبوعية جيدة",
    attendance: "92%",
    monthlyFee: "500 ج.م",
  },
  {
    id: 3,
    code: "200103",
    name: "طالب 3",
    teacher: "المعلمة هبة",
    circle: "حلقة الفرقان",
    subject: "قرآن كريم",
    status: "ثابت",
    memorization: "الأجزاء: 30 و 29 و 28",
    review: "إتقان ممتاز",
    attendance: "98%",
    monthlyFee: "500 ج.م",
  },
  {
    id: 4,
    code: "200104",
    name: "طالب 4",
    teacher: "معلم حازم",
    circle: "بانتظار التسكين",
    subject: "تأسيس وتجويد",
    status: "جديد",
    memorization: "بداية جزء عمّ",
    review: "تقييم مبدئي",
    attendance: "88%",
    monthlyFee: "450 ج.م",
  },
];

const initialLessons = [
  {
    id: "lsn-1",
    date: "13 ديسمبر، 2026",
    studentCode: "200101",
    studentName: "طالب 1",
    subject: "قرآن كريم",
    dayName: "الأحد",
    isoDate: "13-12-2026",
    timeRange: "7:30 م (مصر)",
    summary: "200101 طالب 1 (من 19:30) (إلى 20:00)",
    teacher: "المعلم عبد الله محمد",
    studentId: 1,
    homework: "حفظ صفحة 582 ومراجعة الوجه السابق",
    note: "أداء جيد جداً في المخارج",
    notified: false,
  },
  {
    id: "lsn-2",
    date: "13 ديسمبر، 2026",
    studentCode: "200102",
    studentName: "طالب 2",
    subject: "قرآن كريم",
    dayName: "الأحد",
    isoDate: "13-12-2026",
    timeRange: "8:30 م (مصر)",
    summary: "200102 طالب 2 (من 20:30) (إلى 21:30)",
    teacher: "المعلم محمد",
    studentId: 2,
    homework: "مراجعة سورة الملك كاملة",
    note: "يحتاج تركيز على المد اللازم",
    notified: false,
  },
  {
    id: "lsn-3",
    date: "14 ديسمبر، 2026",
    studentCode: "200103",
    studentName: "طالب 3",
    subject: "قرآن كريم",
    dayName: "الإثنين",
    isoDate: "14-12-2026",
    timeRange: "5:00 م (مصر)",
    summary: "200103 طالب 3 (من 17:00) (إلى 18:00)",
    teacher: "المعلمة هبة",
    studentId: 3,
    homework: "حفظ وجهين من سورة المعارج",
    note: "إتقان ممتاز",
    notified: false,
  },
];

const defaultIssuedCodes = [
  {
    id: "code-1",
    code: "TCH-ABD-101",
    role: "المعلم",
    label: "المعلم عبد الله محمد",
    teacherName: "المعلم عبد الله محمد",
    circle: "حلقة الفجر",
    studentId: null,
    studentIds: [],
    active: true,
  },
  {
    id: "code-2",
    code: "STU-101",
    role: "الطالب",
    label: "طالب 1",
    teacherName: "",
    circle: "",
    studentId: 1,
    studentIds: [],
    active: true,
  },
  {
    id: "code-3",
    code: "PAR-101",
    role: "ولي الأمر",
    label: "ولي أمر طالب 1",
    teacherName: "",
    circle: "",
    studentId: null,
    studentIds: [1],
    active: true,
  },
];

const teachersList = [
  "المعلم عبد الله محمد",
  "المعلم محمد",
  "معلم حازم",
  "المعلمة هبة",
];

const memberRoles = ["المعلم", "الطالب", "ولي الأمر"];

function generateRandomCode(role) {
  const prefix =
    role === "المعلم" ? "TCH" : role === "الطالب" ? "STU" : "PAR";
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export default function App() {
  const [students] = useState(initialStudents);

  const [lessons, setLessons] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LESSONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // تجاهل خطأ التخزين
    }
    return initialLessons;
  });

  const [issuedCodes, setIssuedCodes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CODES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // تجاهل خطأ التخزين
    }
    return defaultIssuedCodes;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CODES_KEY, JSON.stringify(issuedCodes));
    } catch {
      // تجاهل
    }
  }, [issuedCodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LESSONS_KEY, JSON.stringify(lessons));
    } catch {
      // تجاهل
    }
  }, [lessons]);

  // الدخول
  const [loginMode, setLoginMode] = useState("المدير");
  const [secretInput, setSecretInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // التنقل الجانبي والعلوي
  const [activeNav, setActiveNav] = useState("جدول الحصص");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [homeworkDraft, setHomeworkDraft] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  // إدارة الأكواد للمدير
  const [newCodeRole, setNewCodeRole] = useState("الطالب");
  const [newCodeValue, setNewCodeValue] = useState(() =>
    generateRandomCode("الطالب")
  );
  const [newCodeLabel, setNewCodeLabel] = useState("");
  const [newCodeTeacher, setNewCodeTeacher] = useState(teachersList[0]);
  const [newCodeCircle, setNewCodeCircle] = useState("حلقة الفجر");
  const [newCodeStudentId, setNewCodeStudentId] = useState(1);
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const showNotice = (msg) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(""), 3000);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const cleaned = secretInput.trim();

    if (!cleaned) {
      setErrorMsg(
        loginMode === "المدير"
          ? "من فضلك أدخل كلمة سر المدير."
          : "من فضلك أدخل الكود المرسل إليك."
      );
      return;
    }

    if (loginMode === "المدير") {
      if (!MANAGER_PASSWORDS.includes(cleaned)) {
        setErrorMsg("كلمة سر المدير غير صحيحة.");
        return;
      }
      setErrorMsg("");
      setCurrentUser({ role: "المدير", name: "المدير" });
      setSecretInput("");
      setActiveNav("جدول الحصص");
      return;
    }

    const upperCode = cleaned.toUpperCase();
    const matched = issuedCodes.find(
      (item) => item.active && item.code.toUpperCase() === upperCode
    );

    if (!matched) {
      setErrorMsg("الكود غير صحيح أو غير مفعّل.");
      return;
    }

    setErrorMsg("");
    setCurrentUser({
      role: matched.role,
      name: matched.label || matched.code,
      teacherName: matched.teacherName,
      circle: matched.circle,
      studentId: matched.studentId,
      studentIds: matched.studentIds || [],
    });
    setSecretInput("");
    setActiveNav("جدول الحصص");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSecretInput("");
    setErrorMsg("");
    setSelectedLesson(null);
    setSidebarOpen(false);
  };

  const handleSaveHomework = (e) => {
    e.preventDefault();
    if (!selectedLesson) return;
    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === selectedLesson.id
          ? { ...lsn, homework: homeworkDraft.trim() || lsn.homework }
          : lsn
      )
    );
    showNotice(`تم حفظ الواجب لحصة ${selectedLesson.studentName}`);
    setSelectedLesson(null);
  };

  const handleSendNotification = (lesson) => {
    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === lesson.id ? { ...lsn, notified: true } : lsn
      )
    );
    showNotice(`تم إرسال إشعار متابعة لحصة ${lesson.studentName}`);
  };

  const handleCreateMemberCode = (e) => {
    e.preventDefault();
    const cleanCode = newCodeValue.trim().toUpperCase();
    if (!cleanCode) return;

    if (issuedCodes.some((c) => c.code.toUpperCase() === cleanCode)) {
      showNotice("هذا الكود موجود بالفعل، اختر كوداً آخر.");
      return;
    }

    const chosenStudent = students.find(
      (s) => s.id === Number(newCodeStudentId)
    );
    let computedLabel = newCodeLabel.trim();
    if (!computedLabel) {
      if (newCodeRole === "المعلم") computedLabel = newCodeTeacher;
      else if (newCodeRole === "الطالب")
        computedLabel = chosenStudent ? chosenStudent.name : "طالب";
      else
        computedLabel = chosenStudent
          ? `ولي أمر ${chosenStudent.name}`
          : "ولي أمر";
    }

    const record = {
      id: `code-${Date.now()}`,
      code: cleanCode,
      role: newCodeRole,
      label: computedLabel,
      teacherName: newCodeRole === "المعلم" ? newCodeTeacher : "",
      circle: newCodeRole === "المعلم" ? newCodeCircle : "",
      studentId: newCodeRole === "الطالب" ? Number(newCodeStudentId) : null,
      studentIds:
        newCodeRole === "ولي الأمر" ? [Number(newCodeStudentId)] : [],
      active: true,
    };

    setIssuedCodes((prev) => [record, ...prev]);
    setNewCodeLabel("");
    setNewCodeValue(generateRandomCode(newCodeRole));
    showNotice(`تم إنشاء الكود ${cleanCode} بنجاح`);
  };

  const copyCode = async (id, codeText) => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedCodeId(id);
      setTimeout(() => setCopiedCodeId(null), 1500);
    } catch {
      // تجاهل
    }
  };

  // شاشة الدخول
  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-100 px-3 py-6 text-slate-900 sm:px-6"
      >
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 text-center">
            <h1 className="text-2xl font-bold text-slate-900">رسالة القرآن</h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              منظومة متابعة الحلقات والطلاب والتقارير
            </p>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setLoginMode("المدير");
                setSecretInput("");
                setErrorMsg("");
              }}
              className={`rounded-md py-2 text-xs font-semibold transition sm:text-sm ${
                loginMode === "المدير"
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              دخول المدير
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode("العضو");
                setSecretInput("");
                setErrorMsg("");
              }}
              className={`rounded-md py-2 text-xs font-semibold transition sm:text-sm ${
                loginMode === "العضو"
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              دخول بكود
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="secret-input"
                className="mb-1.5 block text-xs font-semibold text-slate-700 sm:text-sm"
              >
                {loginMode === "المدير"
                  ? "كلمة سر المدير"
                  : "كود الدخول المرسل من الإدارة"}
              </label>
              <input
                id="secret-input"
                type={loginMode === "المدير" ? "password" : "text"}
                value={secretInput}
                onChange={(e) => {
                  setSecretInput(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder={
                  loginMode === "المدير"
                    ? "أدخل كلمة سر المدير"
                    : "أدخل الكود الخاص بك"
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              دخول
            </button>
          </form>
        </div>
      </div>
    );
  }

  // تصفية الحصص والطلاب حسب الصلاحية
  const visibleLessons = lessons.filter((lsn) => {
    if (currentUser.role === "المدير") return true;
    if (currentUser.role === "المعلم")
      return lsn.teacher === currentUser.teacherName;
    if (currentUser.role === "الطالب")
      return lsn.studentId === currentUser.studentId;
    if (currentUser.role === "ولي الأمر")
      return currentUser.studentIds?.includes(lsn.studentId);
    return false;
  });

  const visibleStudents = students.filter((st) => {
    if (currentUser.role === "المدير") return true;
    if (currentUser.role === "المعلم")
      return st.teacher === currentUser.teacherName;
    if (currentUser.role === "الطالب") return st.id === currentUser.studentId;
    if (currentUser.role === "ولي الأمر")
      return currentUser.studentIds?.includes(st.id);
    return false;
  });

  // تجميع الحصص حسب التاريخ مثل الصورة
  const groupedLessons = visibleLessons.reduce((acc, item) => {
    if (!acc[item.date]) acc[item.date] = [];
    acc[item.date].push(item);
    return acc;
  }, {});

  const navItems = [
    "لوحة المعلومات",
    "جدول الحصص",
    "المكتبة",
    "قائمة الطلاب",
    "الواجبات",
    "التقارير الشهرية",
    ...(currentUser.role === "المدير"
      ? ["فواتير المعلمون", "تفاصيل الحساب الشهري", "إدارة الأكواد"]
      : ["تفاصيل الحساب الشهري"]),
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        {/* القائمة الجانبية اليمنى (ثابتة على الشاشات الكبيرة ومنسدلة على الموبايل) */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 right-0 z-40 w-60 shrink-0 bg-[#182423] text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="border-b border-white/10 p-4 text-center">
            <h2 className="text-base font-bold text-white">رسالة القرآن</h2>
            <p className="mt-1 text-xs text-teal-300">{currentUser.name}</p>
            <span className="mt-1 inline-block rounded bg-white/10 px-2 py-0.5 text-[11px] text-slate-200">
              {currentUser.role}
            </span>
          </div>

          <nav className="space-y-1 p-2.5">
            {navItems.map((item) => {
              const active = activeNav === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setActiveNav(item);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-right text-xs font-medium transition sm:text-sm ${
                    active
                      ? "bg-teal-700 text-white"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span>{item}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* المساحة الرئيسية */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* الشريط العلوي */}
          <header className="flex items-center justify-between bg-[#2b8a88] px-3 py-2.5 text-white shadow-sm sm:px-5">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="rounded border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20 lg:hidden"
              >
                القائمة
              </button>
              <button
                type="button"
                onClick={() => setActiveNav("جدول الحصص")}
                className="rounded px-2.5 py-1 text-xs font-semibold hover:bg-white/10 sm:text-sm"
              >
                الرئيسية
              </button>
              <span className="hidden text-xs text-teal-100 sm:inline">
                / {activeNav}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="rounded bg-white/15 px-2.5 py-1 text-xs font-medium">
                عربي
              </span>
              <span className="hidden text-xs font-medium sm:inline">
                {currentUser.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded bg-black/20 px-2.5 py-1 text-xs font-semibold hover:bg-black/35"
              >
                خروج
              </button>
            </div>
          </header>

          {statusBanner && (
            <div className="border-b border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900">
              {statusBanner}
            </div>
          )}

          {/* نافذة تعديل الواجب السريع */}
          {selectedLesson && (
            <div className="border-b border-amber-200 bg-amber-50/80 p-4">
              <form
                onSubmit={handleSaveHomework}
                className="mx-auto flex max-w-4xl flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <span className="text-xs font-bold text-slate-800 sm:text-sm">
                  واجب {selectedLesson.studentName}:
                </span>
                <input
                  type="text"
                  value={homeworkDraft}
                  onChange={(e) => setHomeworkDraft(e.target.value)}
                  className="flex-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 sm:text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    حفظ الواجب
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLesson(null)}
                    className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          )}

          <main className="mx-auto w-full max-w-6xl flex-1 p-3 sm:p-5">
            {/* 1) جدول الحصص واللوحة الرئيسية (مطابق لتقسيم الصورة) */}
            {(activeNav === "جدول الحصص" || activeNav === "لوحة المعلومات") && (
              <div className="space-y-5">
                {Object.keys(groupedLessons).map((dateLabel) => (
                  <div key={dateLabel} className="space-y-3">
                    <div className="inline-block rounded bg-[#2b8a88] px-3 py-1 text-xs font-bold text-white shadow-sm sm:text-sm">
                      {dateLabel}
                    </div>

                    {groupedLessons[dateLabel].map((lesson) => (
                      <div
                        key={lesson.id}
                        className="rounded border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                            <span className="inline-flex h-5 w-7 items-center justify-center rounded bg-sky-600 text-[10px] font-bold text-white">
                              درس
                            </span>
                            <span className="font-mono text-slate-700">
                              {lesson.studentCode}
                            </span>
                            <span>{lesson.studentName}</span>
                            <span className="text-slate-400">|</span>
                            <span>{lesson.subject}</span>
                            <span className="text-slate-400">•</span>
                            <span>{lesson.dayName}</span>
                            <span className="font-mono text-slate-600">
                              {lesson.isoDate}
                            </span>
                            <span className="font-mono text-slate-600">
                              {lesson.timeRange}
                            </span>
                          </div>

                          {lesson.notified && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              تم إرسال إشعار
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              showNotice(
                                `${lesson.studentName} — الواجب: ${lesson.homework} — ملاحظة: ${lesson.note}`
                              )
                            }
                            className="rounded bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                          >
                            تفاصيل
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              showNotice(`تم فتح غرفة الدرس لـ ${lesson.studentName}`)
                            }
                            className="rounded bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            انضمام للدرس
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendNotification(lesson)}
                            className="rounded bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700"
                          >
                            إرسال إشعار
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLesson(lesson);
                              setHomeworkDraft(lesson.homework);
                            }}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            تسجيل الواجب
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              showNotice(`ملاحظة المعلم: ${lesson.note}`)
                            }
                            className="rounded bg-cyan-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-700"
                          >
                            إجراءات أخرى
                          </button>
                        </div>

                        <p className="mt-2.5 text-xs font-medium text-slate-600">
                          {lesson.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* 2) قائمة الطلاب */}
            {activeNav === "قائمة الطلاب" && (
              <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-slate-900">
                  قائمة الطلاب ({visibleStudents.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-right text-xs sm:text-sm">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">الكود</th>
                        <th className="px-3 py-2.5 font-semibold">الطالب</th>
                        <th className="px-3 py-2.5 font-semibold">المعلم</th>
                        <th className="px-3 py-2.5 font-semibold">الحلقة</th>
                        <th className="px-3 py-2.5 font-semibold">الالتزام</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleStudents.map((st) => (
                        <tr key={st.id}>
                          <td className="px-3 py-2.5 font-mono">{st.code}</td>
                          <td className="px-3 py-2.5 font-medium">{st.name}</td>
                          <td className="px-3 py-2.5">{st.teacher}</td>
                          <td className="px-3 py-2.5">{st.circle}</td>
                          <td className="px-3 py-2.5 font-semibold text-teal-700">
                            {st.attendance}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3) الواجبات والمكتبة والتقارير الشهرية والفواتير */}
            {(activeNav === "الواجبات" ||
              activeNav === "المكتبة" ||
              activeNav === "التقارير الشهرية" ||
              activeNav === "فواتير المعلمون" ||
              activeNav === "تفاصيل الحساب الشهري") && (
              <div className="rounded border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                  {activeNav}
                </h2>
                {activeNav === "الواجبات" &&
                  visibleLessons.map((lsn) => (
                    <div
                      key={lsn.id}
                      className="rounded border border-slate-100 bg-slate-50 p-3 text-xs sm:text-sm"
                    >
                      <span className="font-bold">{lsn.studentName}:</span>{" "}
                      {lsn.homework}
                    </div>
                  ))}

                {activeNav === "المكتبة" && (
                  <p className="text-xs text-slate-600 sm:text-sm">
                    ملفات الحفظ والمراجعة والتجويد الخاصة بالحلقات متاحة ضمن قسم المتابعة.
                  </p>
                )}

                {activeNav === "التقارير الشهرية" &&
                  visibleStudents.map((st) => (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 p-3 text-xs sm:text-sm"
                    >
                      <span className="font-bold">{st.name}</span>
                      <span>الحفظ: {st.memorization}</span>
                      <span>المراجعة: {st.review}</span>
                      <span className="font-semibold text-teal-700">
                        الالتزام: {st.attendance}
                      </span>
                    </div>
                  ))}

                {(activeNav === "فواتير المعلمون" ||
                  activeNav === "تفاصيل الحساب الشهري") &&
                  visibleStudents.map((st) => (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 p-3 text-xs sm:text-sm"
                    >
                      <span className="font-bold">{st.name}</span>
                      <span>{st.teacher}</span>
                      <span className="font-semibold text-slate-800">
                        {st.monthlyFee}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            {/* 4) إدارة الأكواد للمدير فقط */}
            {currentUser.role === "المدير" && activeNav === "إدارة الأكواد" && (
              <div className="space-y-4">
                <form
                  onSubmit={handleCreateMemberCode}
                  className="grid grid-cols-1 gap-3 rounded border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      الفئة
                    </label>
                    <select
                      value={newCodeRole}
                      onChange={(e) => {
                        const r = e.target.value;
                        setNewCodeRole(r);
                        setNewCodeValue(generateRandomCode(r));
                      }}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    >
                      {memberRoles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      الكود
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newCodeValue}
                        onChange={(e) => setNewCodeValue(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setNewCodeValue(generateRandomCode(newCodeRole))
                        }
                        className="rounded border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold"
                      >
                        توليد
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      الاسم / الربط
                    </label>
                    {newCodeRole === "المعلم" ? (
                      <select
                        value={newCodeTeacher}
                        onChange={(e) => setNewCodeTeacher(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      >
                        {teachersList.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={newCodeStudentId}
                        onChange={(e) =>
                          setNewCodeStudentId(Number(e.target.value))
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      >
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
                    >
                      حفظ الكود
                    </button>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4">
                    <input
                      type="text"
                      value={newCodeLabel}
                      onChange={(e) => setNewCodeLabel(e.target.value)}
                      placeholder="وصف اختياري (مثال: ولي أمر طالب 1)"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                </form>

                <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 text-sm font-bold">
                    الأكواد المنشأة ({issuedCodes.length})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-right text-xs sm:text-sm">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-3 py-2">الكود</th>
                          <th className="px-3 py-2">الفئة</th>
                          <th className="px-3 py-2">الاسم</th>
                          <th className="px-3 py-2">نسخ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {issuedCodes.map((c) => (
                          <tr key={c.id}>
                            <td className="px-3 py-2 font-mono font-semibold">
                              {c.code}
                            </td>
                            <td className="px-3 py-2">{c.role}</td>
                            <td className="px-3 py-2">{c.label}</td>
                            <td className="px-3 py-2">
                              <button
                                type="button"
                                onClick={() => copyCode(c.id, c.code)}
                                className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                              >
                                {copiedCodeId === c.id ? "تم النسخ" : "نسخ"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
