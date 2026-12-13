import React, { useState, useEffect } from "react";

// إعدادات مركز رسالة القرآن
const ADMIN_PASSWORD = "Risaltelquran##@@21122007";
const STORAGE_KEY = "resalat_quran_system_v2";
const DEFAULT_MEET_URL = "https://zoom.us/join";

// بيانات تجريبية أولية
const INITIAL_DATA = {
  teachers: [
    {
      id: "t1",
      name: "الشيخ أحمد المنشاوي",
      code: "TCH-1001",
      meetingLink: DEFAULT_MEET_URL,
    },
  ],
  students: [
    {
      id: "s1",
      name: "عمر محمود",
      studentCode: "STD-2001",
      parentCode: "PRN-2001",
      teacherId: "t1",
    },
    {
      id: "s2",
      name: "سارة خالد",
      studentCode: "STD-2002",
      parentCode: "PRN-2002",
      teacherId: "t1",
    },
  ],
  completedSessions: [
    {
      id: "cs1",
      teacherId: "t1",
      studentId: "s1",
      date: "2026-12-13",
      durationMinutes: 60,
    },
  ],
  evaluations: [
    {
      id: "ev1",
      studentId: "s1",
      teacherId: "t1",
      surah: "سورة البقرة (آية 1 - 25)",
      rating: "ممتاز",
      note: "تلاوة متقنة وأحكام تجويد ممتازة، بارك الله فيك.",
      date: "2026-12-13",
    },
  ],
  messages: [
    {
      id: "m1",
      studentId: "s1",
      senderRole: "teacher",
      senderName: "الشيخ أحمد المنشاوي",
      text: "السلام عليكم يا عمر، يرجى مراجعة أول صفحتين من سورة البقرة قبل حلقة الغد.",
      time: "09:15 م",
    },
  ],
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  // تحميل البيانات من ذاكرة المتصفح أو استخدام البيانات الأولية
  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_DATA;
    } catch {
      return INITIAL_DATA;
    }
  });

  // حفظ أي تغيير تلقائياً
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error("Storage error:", e);
    }
  }, [db]);

  // الجلسة الفردية النشطة الآن
  const [activeSession, setActiveSession] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // حالة تسجيل الدخول
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // مؤقت الجلسة المباشرة
  useEffect(() => {
    let interval = null;
    if (activeSession) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  const formatTime = (totalSecs) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
  };

  // تسجيل الدخول الذكي
  const handleLogin = (e) => {
    e.preventDefault();
    const code = loginInput.trim();
    setLoginError("");

    if (!code) {
      setLoginError("يرجى إدخال كود الدخول أو كلمة مرور الإدارة.");
      return;
    }

    if (code === ADMIN_PASSWORD) {
      setCurrentUser({ role: "admin", data: { name: "إدارة المركز" } });
      return;
    }

    const upperCode = code.toUpperCase();

    const foundTeacher = db.teachers.find((t) => t.code === upperCode);
    if (foundTeacher) {
      setCurrentUser({ role: "teacher", data: foundTeacher });
      return;
    }

    const foundStudent = db.students.find((s) => s.studentCode === upperCode);
    if (foundStudent) {
      setCurrentUser({ role: "student", data: foundStudent });
      return;
    }

    const foundParent = db.students.find((s) => s.parentCode === upperCode);
    if (foundParent) {
      setCurrentUser({ role: "parent", data: foundParent });
      return;
    }

    setLoginError("الكود غير صحيح، تأكد من الكود المرسل إليك من الإدارة.");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLoginInput("");
    setLoginError("");
  };

  // ==========================================
  // 1. شاشة تسجيل الدخول الذكية
  // ==========================================
  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${
          darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
        }`}
      >
        <div
          className={`w-full max-w-md rounded-3xl p-8 shadow-xl border transition-all ${
            darkMode
              ? "bg-[#0D281E] border-emerald-800/60"
              : "bg-white border-emerald-900/10"
          }`}
        >
          {/* زر الوضع الليلي */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-amber-400 cursor-pointer"
            >
              {darkMode ? "☀️ الوضع النهاري" : "🌙 الوضع الليلي"}
            </button>
          </div>

          {/* الشعار والاسم */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 flex items-center justify-center shadow-lg border border-amber-400/40 text-3xl">
              📖
            </div>
            <h1 className="text-3xl font-bold text-emerald-900 dark:text-amber-400 tracking-wide">
              رسالة القرآن
            </h1>
            <p className="text-sm mt-2 text-stone-500 dark:text-stone-400">
              ﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾
            </p>
          </div>

          {/* فورم الدخول */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-stone-600 dark:text-stone-300">
                أدخل كود الدخول الخاص بك
              </label>
              <input
                type="password"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder="مثال: TCH-1001 أو STD-2001"
                className={`w-full px-4 py-3.5 rounded-2xl border text-center font-mono text-lg tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                  darkMode
                    ? "bg-[#071912] border-emerald-800 text-white"
                    : "bg-stone-50 border-stone-200 text-stone-900"
                }`}
              />
            </div>

            {loginError && (
              <p className="text-red-500 text-sm text-center font-medium">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-lg shadow-md transition-all cursor-pointer"
            >
              دخول المنصة
            </button>
          </form>

          {/* أزرار تجريبية سريعة للمعاينة */}
          <div className="mt-8 pt-6 border-t border-stone-200 dark:border-emerald-900/60">
            <p className="text-xs text-center text-stone-400 mb-3">
              أكواد تجريبية سريعة للمعاينة:
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setLoginInput(ADMIN_PASSWORD)}
                className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 font-medium cursor-pointer"
              >
                🔑 الإدارة
              </button>
              <button
                type="button"
                onClick={() => setLoginInput("TCH-1001")}
                className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 font-medium cursor-pointer"
              >
                👳‍♂️ المعلم (TCH-1001)
              </button>
              <button
                type="button"
                onClick={() => setLoginInput("STD-2001")}
                className="p-2 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-400 hover:bg-sky-500/20 font-medium cursor-pointer"
              >
                🎓 الطالب (STD-2001)
              </button>
              <button
                type="button"
                onClick={() => setLoginInput("PRN-2001")}
                className="p-2 rounded-xl bg-purple-500/10 text-purple-700 dark:text-purple-400 hover:bg-purple-500/20 font-medium cursor-pointer"
              >
                👨‍👩‍👦 ولي الأمر (PRN-2001)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // الهيدر العلوي المشترك
  // ==========================================
  const Header = ({ title, subtitle }) => (
    <header
      className={`sticky top-0 z-20 px-6 py-4 border-b backdrop-blur-md flex items-center justify-between ${
        darkMode
          ? "bg-[#0D281E]/90 border-emerald-800/60"
          : "bg-white/90 border-stone-200"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-800 flex items-center justify-center text-xl">
          📖
        </div>
        <div>
          <h1 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
            رسالة القرآن — {title}
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-emerald-950 text-xs font-bold cursor-pointer"
        >
          {darkMode ? "☀️ نهاري" : "🌙 ليلي"}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3.5 py-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 text-sm font-bold cursor-pointer"
        >
          خروج 🚪
        </button>
      </div>
    </header>
  );

  // ==========================================
  // توجيه كل مستخدم للشاشة الخاصة به
  // ==========================================
  if (currentUser.role === "admin") {
    return (
      <AdminView
        darkMode={darkMode}
        Header={Header}
        db={db}
        setDb={setDb}
        activeSession={activeSession}
        elapsedSeconds={elapsedSeconds}
        formatTime={formatTime}
      />
    );
  }

  if (currentUser.role === "teacher") {
    return (
      <TeacherView
        darkMode={darkMode}
        Header={Header}
        teacher={currentUser.data}
        db={db}
        setDb={setDb}
        activeSession={activeSession}
        setActiveSession={setActiveSession}
        elapsedSeconds={elapsedSeconds}
        formatTime={formatTime}
      />
    );
  }

  return (
    <StudentOrParentView
      darkMode={darkMode}
      Header={Header}
      role={currentUser.role}
      student={currentUser.data}
      db={db}
      setDb={setDb}
      activeSession={activeSession}
      elapsedSeconds={elapsedSeconds}
      formatTime={formatTime}
    />
  );
}

// =====================================================================
// 2. مكون لوحة الإدارة
// =====================================================================
function AdminView({
  darkMode,
  Header,
  db,
  setDb,
  activeSession,
  elapsedSeconds,
  formatTime,
}) {
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTeacherLink, setNewTeacherLink] = useState(DEFAULT_MEET_URL);
  const [newStudentName, setNewStudentName] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    db.teachers[0]?.id || ""
  );
  const [copied, setCopied] = useState(false);
  const [lastGeneratedMessage, setLastGeneratedMessage] = useState("");

  const copyMessage = () => {
    if (!lastGeneratedMessage) return;
    navigator.clipboard.writeText(lastGeneratedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // إضافة معلم وتوليد كود تلقائي
  const handleAddTeacher = (e) => {
    e.preventDefault();
    if (!newTeacherName.trim()) return;
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const code = `TCH-${randomNum}`;
    const newTeacher = {
      id: `t-${Date.now()}`,
      name: newTeacherName.trim(),
      code,
      meetingLink: newTeacherLink || DEFAULT_MEET_URL,
    };

    setDb((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));

    if (!selectedTeacherId) setSelectedTeacherId(newTeacher.id);
    setNewTeacherName("");
    setLastGeneratedMessage(
      `أهلاً بك في مركز رسالة القرآن 🌿\nتم تفعيل حساب المعلم: ${newTeacher.name}\nكود الدخول الخاص بك: ${code}`
    );
  };

  // إضافة طالب وتوليد كود الطالب + كود ولي الأمر تلقائياً
  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim() || !selectedTeacherId) return;
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const studentCode = `STD-${randomNum}`;
    const parentCode = `PRN-${randomNum}`;

    const newStudent = {
      id: `s-${Date.now()}`,
      name: newStudentName.trim(),
      studentCode,
      parentCode,
      teacherId: selectedTeacherId,
    };

    setDb((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));

    setNewStudentName("");
    setLastGeneratedMessage(
      `أهلاً بكم في مركز رسالة القرآن 🌿\nتم تسجيل الطالب: ${newStudent.name}\n🔹 كود دخول الطالب: ${studentCode}\n🔹 كود متابعة ولي الأمر: ${parentCode}`
    );
  };

  const getTeacherTotalMinutes = (teacherId) => {
    return db.completedSessions
      .filter((s) => s.teacherId === teacherId)
      .reduce((acc, item) => acc + item.durationMinutes, 0);
  };

  const cardClass = `rounded-3xl p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-12 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <Header
        title="لوحة الإدارة"
        subtitle="إدارة الحلقات الفردية والأكواد والساعات"
      />

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* رادار الجلسة النشطة الآن */}
        <div className="rounded-3xl p-6 bg-gradient-to-l from-emerald-900 to-emerald-800 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-2xl">
              📡
            </div>
            <div>
              <h2 className="font-bold text-lg">رادار الحلقات الفردية الآن</h2>
              {activeSession ? (
                <p className="text-emerald-100 text-sm mt-1">
                  جلسة جارية بين{" "}
                  <strong className="text-amber-300">
                    {
                      db.teachers.find((t) => t.id === activeSession.teacherId)
                        ?.name
                    }
                  </strong>{" "}
                  والطالب{" "}
                  <strong className="text-amber-300">
                    {
                      db.students.find((s) => s.id === activeSession.studentId)
                        ?.name
                    }
                  </strong>
                </p>
              ) : (
                <p className="text-emerald-200 text-sm mt-1">
                  لا توجد حلقة نشطة في هذه اللحظة.
                </p>
              )}
            </div>
          </div>

          {activeSession && (
            <div className="px-5 py-2.5 rounded-2xl bg-black/25 font-mono text-2xl font-bold text-amber-300">
              {formatTime(elapsedSeconds)}
            </div>
          )}
        </div>

        {/* رسالة الترحيب الجاهزة للنسخ */}
        {lastGeneratedMessage && (
          <div className="rounded-2xl p-4 bg-amber-500/15 border border-amber-500/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">
              {lastGeneratedMessage}
            </pre>
            <button
              type="button"
              onClick={copyMessage}
              className="px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 font-bold text-sm shrink-0 cursor-pointer"
            >
              {copied ? "✅ تم النسخ" : "📋 نسخ رسالة الترحيب"}
            </button>
          </div>
        )}

        {/* نماذج إضافة معلم وطالب */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4 text-emerald-800 dark:text-amber-400">
              👳‍♂️ إضافة معلم وتوليد كود
            </h3>
            <form onSubmit={handleAddTeacher} className="space-y-3">
              <input
                type="text"
                placeholder="اسم المعلم (مثال: الشيخ يوسف علي)"
                value={newTeacherName}
                onChange={(e) => setNewTeacherName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent"
              />
              <input
                type="url"
                placeholder="رابط غرفة الحلقة (Zoom / Google Meet)"
                value={newTeacherLink}
                onChange={(e) => setNewTeacherLink(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent text-left"
                dir="ltr"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                + توليد كود المعلم
              </button>
            </form>
          </div>

          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4 text-emerald-800 dark:text-amber-400">
              🎓 إضافة طالب (توليد كود الطالب + ولي الأمر)
            </h3>
            <form onSubmit={handleAddStudent} className="space-y-3">
              <input
                type="text"
                placeholder="اسم الطالب"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent"
              />
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent"
              >
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id} className="text-stone-900">
                    المعلم المسؤول: {t.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                + توليد كود الطالب وولي الأمر
              </button>
            </form>
          </div>
        </div>

        {/* جدول المعلمين وساعاتهم */}
        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4">
            ⏱️ سجل المعلمين وإجمالي الساعات
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-emerald-800 text-stone-500">
                  <th className="py-3">المعلم</th>
                  <th className="py-3">كود الدخول</th>
                  <th className="py-3">عدد الجلسات</th>
                  <th className="py-3">إجمالي الساعات</th>
                </tr>
              </thead>
              <tbody>
                {db.teachers.map((t) => {
                  const totalMins = getTeacherTotalMinutes(t.id);
                  const sessionsCount = db.completedSessions.filter(
                    (s) => s.teacherId === t.id
                  ).length;
                  return (
                    <tr
                      key={t.id}
                      className="border-b border-stone-100 dark:border-emerald-900/40"
                    >
                      <td className="py-3.5 font-bold">{t.name}</td>
                      <td className="py-3.5 font-mono text-emerald-700 dark:text-amber-400">
                        {t.code}
                      </td>
                      <td className="py-3.5">{sessionsCount} جلسة</td>
                      <td className="py-3.5 font-bold">
                        {(totalMins / 60).toFixed(2)} ساعة ({totalMins} دقيقة)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* قائمة الطلاب وأكوادهم المزدوجة */}
        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4">
            📋 قائمة الطلاب وأكواد أولياء الأمور
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.students.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 space-y-2"
              >
                <div className="font-bold text-base">{s.name}</div>
                <div className="text-xs text-stone-500">
                  المعلم: {db.teachers.find((t) => t.id === s.teacherId)?.name}
                </div>
                <div className="pt-2 flex flex-col gap-1.5 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300">
                    🎓 الطالب: {s.studentCode}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300">
                    👨‍👩‍👦 ولي الأمر: {s.parentCode}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// =====================================================================
// 3. مكون لوحة المعلم (حلقات فردية متتابعة + تقييم + مراسلة)
// =====================================================================
function TeacherView({
  darkMode,
  Header,
  teacher,
  db,
  setDb,
  activeSession,
  setActiveSession,
  elapsedSeconds,
  formatTime,
}) {
  const myStudents = db.students.filter((s) => s.teacherId === teacher.id);
  const [selectedStudentId, setSelectedStudentId] = useState(
    myStudents[0]?.id || ""
  );
  const [surah, setSurah] = useState("");
  const [rating, setRating] = useState("ممتاز");
  const [note, setNote] = useState("");
  const [chatText, setChatText] = useState("");

  const isMySessionActive = activeSession?.teacherId === teacher.id;

  const handleStartSession = () => {
    if (!selectedStudentId) return;
    setActiveSession({
      teacherId: teacher.id,
      studentId: selectedStudentId,
      startTime: new Date(),
    });
  };

  const handleEndSession = () => {
    if (!activeSession) return;
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    const newSession = {
      id: `cs-${Date.now()}`,
      teacherId: teacher.id,
      studentId: activeSession.studentId,
      date: new Date().toISOString().split("T")[0],
      durationMinutes: mins,
    };

    setDb((prev) => ({
      ...prev,
      completedSessions: [newSession, ...prev.completedSessions],
    }));
    setActiveSession(null);
  };

  const handleSaveEvaluation = (e) => {
    e.preventDefault();
    if (!surah.trim() || !selectedStudentId) return;
    const newEval = {
      id: `ev-${Date.now()}`,
      studentId: selectedStudentId,
      teacherId: teacher.id,
      surah,
      rating,
      note: note || "بارك الله فيك، استمر على هذا المستوى.",
      date: new Date().toISOString().split("T")[0],
    };

    setDb((prev) => ({
      ...prev,
      evaluations: [newEval, ...prev.evaluations],
    }));
    setSurah("");
    setNote("");
    alert("تم حفظ تقرير التسميع للطالب وولي الأمر بنجاح ✅");
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatText.trim() || !selectedStudentId) return;
    const newMsg = {
      id: `m-${Date.now()}`,
      studentId: selectedStudentId,
      senderRole: "teacher",
      senderName: teacher.name,
      text: chatText.trim(),
      time: new Date().toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setDb((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));
    setChatText("");
  };

  const studentMessages = db.messages.filter(
    (m) => m.studentId === selectedStudentId
  );

  const cardClass = `rounded-3xl p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-12 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <Header title={teacher.name} subtitle={`كود المعلم: ${teacher.code}`} />

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {/* كارت التحكم في الجلسة الفردية */}
        <div
          className={`rounded-3xl p-6 transition-all shadow-md ${
            isMySessionActive
              ? "bg-emerald-900 text-white"
              : darkMode
              ? "bg-[#0D281E] border border-emerald-800"
              : "bg-white border border-stone-200"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-400/20 text-amber-500">
                نظام الحلقات الفردية (معلم وطالب واحد)
              </span>
              <h2 className="text-xl font-bold mt-2">
                {isMySessionActive
                  ? `الحلقة جارية الآن مع: ${
                      myStudents.find((s) => s.id === activeSession.studentId)
                        ?.name
                    }`
                  : "اختر الطالب لبدء الحلقة الفردية"}
              </h2>
            </div>

            {isMySessionActive && (
              <div className="text-3xl font-mono font-bold text-amber-400 bg-black/25 px-5 py-3 rounded-2xl text-center">
                {formatTime(elapsedSeconds)}
              </div>
            )}
          </div>

          {!isMySessionActive ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="flex-1 px-4 py-3.5 rounded-2xl border border-stone-200 dark:border-emerald-800 bg-transparent font-medium"
              >
                {myStudents.map((s) => (
                  <option key={s.id} value={s.id} className="text-stone-900">
                    الطالب: {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleStartSession}
                className="px-8 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold shadow-md cursor-pointer"
              >
                ▶️ بدء الحلقة الآن
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <a
                href={teacher.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3.5 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-center"
              >
                🎥 فتح غرفة الصوت / الفيديو
              </a>
              <button
                type="button"
                onClick={handleEndSession}
                className="py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
              >
                ⏹️ إنهاء الحلقة وتسجيل الوقت
              </button>
            </div>
          )}
        </div>

        {/* تسجيل تسميع الطالب + المراسلة المباشرة */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4">🏅 تسجيل تسميع وتقييم</h3>
            <form onSubmit={handleSaveEvaluation} className="space-y-3">
              <input
                type="text"
                placeholder="السورة والآيات (مثال: سورة الملك 1 - 15)"
                value={surah}
                onChange={(e) => setSurah(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                {["ممتاز", "جيد جداً", "يحتاج مراجعة"].map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setRating(r)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      rating === r
                        ? "bg-emerald-800 text-white border-emerald-800"
                        : "border-stone-200 dark:border-emerald-800"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                placeholder="ملاحظة للطالب وولي الأمر..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                حفظ التقييم
              </button>
            </form>
          </div>

          <div className={`${cardClass} flex flex-col justify-between`}>
            <div>
              <h3 className="font-bold text-lg mb-3">
                💬 رسائل المتابعة مع الطالب / ولي الأمر
              </h3>
              <div className="h-48 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-stone-50 dark:bg-[#071912] mb-3">
                {studentMessages.length === 0 ? (
                  <p className="text-xs text-center text-stone-400 mt-16">
                    لا توجد رسائل بعد مع هذا الطالب.
                  </p>
                ) : (
                  studentMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                        m.senderRole === "teacher"
                          ? "bg-emerald-800 text-white mr-auto"
                          : "bg-stone-200 dark:bg-emerald-950 text-stone-800 dark:text-stone-100 ml-auto"
                      }`}
                    >
                      <div className="font-bold opacity-80 mb-1">
                        {m.senderName} • {m.time}
                      </div>
                      <p className="leading-relaxed">{m.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder="اكتب رسالة للطالب أو ولي الأمر..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-800 text-white hover:bg-emerald-700 font-bold text-sm cursor-pointer"
              >
                إرسال
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

// =====================================================================
// 4. مكون لوحة الطالب وولي الأمر
// =====================================================================
function StudentOrParentView({
  darkMode,
  Header,
  role,
  student,
  db,
  setDb,
  activeSession,
  elapsedSeconds,
  formatTime,
}) {
  const [replyText, setReplyText] = useState("");
  const isParent = role === "parent";
  const teacher = db.teachers.find((t) => t.id === student.teacherId);
  const isMySessionLive = activeSession?.studentId === student.id;

  const myCompletedSessions = db.completedSessions.filter(
    (cs) => cs.studentId === student.id
  );
  const myEvaluations = db.evaluations.filter(
    (ev) => ev.studentId === student.id
  );
  const myMessages = db.messages.filter((m) => m.studentId === student.id);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const newMsg = {
      id: `m-${Date.now()}`,
      studentId: student.id,
      senderRole: role,
      senderName: isParent ? `ولي أمر ${student.name}` : student.name,
      text: replyText.trim(),
      time: new Date().toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setDb((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));
    setReplyText("");
  };

  const cardClass = `rounded-3xl p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-12 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <Header
        title={isParent ? `ولي أمر: ${student.name}` : student.name}
        subtitle={`المعلم: ${teacher?.name || "غير محدد"}`}
      />

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {/* حالة الحلقة الآن */}
        <div
          className={`rounded-3xl p-6 shadow-md ${
            isMySessionLive
              ? "bg-gradient-to-l from-emerald-900 to-emerald-700 text-white"
              : darkMode
              ? "bg-[#0D281E] border border-emerald-800"
              : "bg-white border border-stone-200"
          }`}
        >
          {isMySessionLive ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-bold">
                  🔴 مباشر الآن
                </span>
                <h2 className="text-xl font-bold mt-2">
                  {teacher?.name} بدأ الحلقة الفردية الآن!
                </h2>
                <p className="text-sm text-emerald-100 mt-1">
                  الوقت المنقضي: {formatTime(elapsedSeconds)}
                </p>
              </div>
              {!isParent && (
                <a
                  href={teacher?.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold shadow-lg"
                >
                  🎥 دخول الحلقة الآن
                </a>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">
                  {isParent
                    ? `متابعة مستوى الطالب: ${student.name}`
                    : `مرحباً بك يا ${student.name} 🌿`}
                </h2>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                  لا توجد حلقة نشطة حالياً. سيظهر زر الدخول فور بدء المعلم
                  للحلقة.
                </p>
              </div>
              <div className="text-center px-4 py-2 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-amber-400">
                <div className="text-xl font-bold">
                  {myCompletedSessions.length}
                </div>
                <div className="text-xs">حلقات مكتملة</div>
              </div>
            </div>
          )}
        </div>

        {/* سجل التسميع والتقييم + المراسلة */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4">
              🏅 كراسة التسميع والتقييم
            </h3>
            <div className="space-y-3">
              {myEvaluations.length === 0 ? (
                <p className="text-sm text-stone-400">
                  لا توجد تقييمات مسجلة بعد.
                </p>
              ) : (
                myEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-2xl bg-stone-50 dark:bg-[#071912] border border-stone-100 dark:border-emerald-900/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{ev.surah}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-amber-400">
                        {ev.rating}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      {ev.note}
                    </p>
                    <div className="text-[11px] text-stone-400">{ev.date}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`${cardClass} flex flex-col justify-between`}>
            <div>
              <h3 className="font-bold text-lg mb-3">
                💬 {isParent ? "التواصل مع المعلم" : "اسأل معلمك"}
              </h3>
              <div className="h-52 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-stone-50 dark:bg-[#071912] mb-3">
                {myMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                      m.senderRole !== "teacher"
                        ? "bg-emerald-800 text-white mr-auto"
                        : "bg-stone-200 dark:bg-emerald-950 text-stone-800 dark:text-stone-100 ml-auto"
                    }`}
                  >
                    <div className="font-bold opacity-80 mb-1">
                      {m.senderName} • {m.time}
                    </div>
                    <p className="leading-relaxed">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder={
                  isParent
                    ? "اكتب رسالة لمتابعة مستوى ابنك..."
                    : "اكتب سؤالك للشيخ هنا..."
                }
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-800 bg-transparent text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-800 text-white hover:bg-emerald-700 font-bold text-sm cursor-pointer"
              >
                إرسال
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
