import React, { useState, useEffect } from "react";

const ADMIN_PASSWORD = "Risaltelquran##@@21122007";
const STORAGE_KEY = "resalat_quran_center_system_v3";
const CENTER_EMAIL = "center@resalat-alquran.org";
const DEFAULT_ZOOM_LINK = "https://zoom.us/j/8889990000";

const DAYS_OF_WEEK = [
  "السبت",
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

const STUDY_DURATIONS = [30, 45, 60, 75, 90, 105, 120];
const RATINGS = ["ضعيف", "جيد", "جيد جداً", "ممتاز"];
const OTHER_ACTIONS = ["ملغي", "غياب المعلم", "غياب الطالب", "اعتذار"];

const INITIAL_DATA = {
  teachers: [],
  students: [],
  schedule: [],
  records: [],
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);

  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return INITIAL_DATA;
      const parsed = JSON.parse(saved);
      return {
        teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
        students: Array.isArray(parsed.students) ? parsed.students : [],
        schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
        records: Array.isArray(parsed.records) ? parsed.records : [],
      };
    } catch {
      return INITIAL_DATA;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error("Storage error:", e);
    }
  }, [db]);

  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // عداد الجلسة المباشرة للمعلم
  const [liveTimerActive, setLiveTimerActive] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);

  useEffect(() => {
    if (!liveTimerActive) return;
    const id = setInterval(() => {
      setLiveSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [liveTimerActive]);

  const formatHMS = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const raw = loginInput.trim();
    setLoginError("");

    if (!raw) {
      setLoginError("يرجى إدخال كلمة مرور الإدارة أو الكود المرسل إليك.");
      return;
    }

    if (raw === ADMIN_PASSWORD) {
      setCurrentUser({ role: "admin", data: { name: "إدارة المركز" } });
      return;
    }

    const code = raw.toUpperCase();

    const teacher = db.teachers.find((t) => t.code === code);
    if (teacher) {
      setLiveTimerActive(false);
      setLiveSeconds(0);
      setCurrentUser({ role: "teacher", data: teacher });
      return;
    }

    const student = db.students.find((s) => s.studentCode === code);
    if (student) {
      setCurrentUser({ role: "student", data: student });
      return;
    }

    const parent = db.students.find((s) => s.parentCode === code);
    if (parent) {
      setCurrentUser({ role: "parent", data: parent });
      return;
    }

    setLoginError("الكود أو كلمة المرور غير صحيحة.");
  };

  const handleLogout = () => {
    setLiveTimerActive(false);
    setLiveSeconds(0);
    setCurrentUser(null);
    setLoginInput("");
    setLoginError("");
  };

  // ==========================================
  // شاشة الدخول
  // ==========================================
  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
          darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
        }`}
      >
        <div
          className={`w-full max-w-md rounded-3xl p-8 shadow-xl border ${
            darkMode
              ? "bg-[#0D281E] border-emerald-800/60"
              : "bg-white border-emerald-900/10"
          }`}
        >
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-amber-400 cursor-pointer"
            >
              {darkMode ? "☀️ نهاري" : "🌙 ليلي"}
            </button>
          </div>

          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 flex items-center justify-center text-3xl border border-amber-400/40 shadow-md">
              📖
            </div>
            <h1 className="text-3xl font-bold text-emerald-900 dark:text-amber-400">
              رسالة القرآن
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              {CENTER_EMAIL}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                أدخل الكود أو كلمة مرور الإدارة
              </label>
              <input
                type="password"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder="أدخل الكود الخاص بك"
                className={`w-full px-4 py-3.5 rounded-2xl border text-center font-mono text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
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
              className="w-full py-3.5 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-lg shadow-md cursor-pointer"
            >
              دخول
            </button>
          </form>
        </div>
      </div>
    );
  }

  const TopBar = ({ title, subtitle, rightSlot }) => (
    <header
      className={`sticky top-0 z-20 px-4 sm:px-6 py-4 border-b backdrop-blur-md flex flex-wrap items-center justify-between gap-3 ${
        darkMode
          ? "bg-[#0D281E]/90 border-emerald-800/60"
          : "bg-white/90 border-stone-200"
      }`}
    >
      <div>
        <h1 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
          رسالة القرآن — {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {rightSlot}
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-emerald-950 text-xs font-bold cursor-pointer"
        >
          {darkMode ? "☀️" : "🌙"}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3.5 py-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 text-xs font-bold cursor-pointer"
        >
          خروج
        </button>
      </div>
    </header>
  );

  if (currentUser.role === "admin") {
    return (
      <AdminDashboard
        darkMode={darkMode}
        TopBar={TopBar}
        db={db}
        setDb={setDb}
      />
    );
  }

  if (currentUser.role === "teacher") {
    return (
      <TeacherPortal
        darkMode={darkMode}
        TopBar={TopBar}
        teacher={currentUser.data}
        db={db}
        setDb={setDb}
        liveTimerActive={liveTimerActive}
        setLiveTimerActive={setLiveTimerActive}
        liveSeconds={liveSeconds}
        setLiveSeconds={setLiveSeconds}
        formatHMS={formatHMS}
      />
    );
  }

  return (
    <StudentOrParentPortal
      darkMode={darkMode}
      TopBar={TopBar}
      role={currentUser.role}
      student={currentUser.data}
      db={db}
    />
  );
}

// =====================================================================
// إدارة المركز
// =====================================================================
function AdminDashboard({ darkMode, TopBar, db, setDb }) {
  const [teacherName, setTeacherName] = useState("");
  const [teacherCode, setTeacherCode] = useState("");
  const [teacherZoom, setTeacherZoom] = useState(DEFAULT_ZOOM_LINK);

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [parentCode, setParentCode] = useState("");
  const [assignedTeacherId, setAssignedTeacherId] = useState(
    db.teachers[0]?.id || ""
  );

  // جدول المعلم من الإدارة
  const [schedTeacherId, setSchedTeacherId] = useState(
    db.teachers[0]?.id || ""
  );
  const [schedStudentId, setSchedStudentId] = useState(
    db.students[0]?.id || ""
  );
  const [schedDay, setSchedDay] = useState(DAYS_OF_WEEK[0]);
  const [schedFrom, setSchedFrom] = useState("16:00");
  const [schedTo, setSchedTo] = useState("17:00");

  const [copiedId, setCopiedId] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!assignedTeacherId && db.teachers[0]) {
      setAssignedTeacherId(db.teachers[0].id);
    }
    if (!schedTeacherId && db.teachers[0]) {
      setSchedTeacherId(db.teachers[0].id);
    }
    if (!schedStudentId && db.students[0]) {
      setSchedStudentId(db.students[0].id);
    }
  }, [db.teachers, db.students, assignedTeacherId, schedTeacherId, schedStudentId]);

  const handleCreateTeacher = (e) => {
    e.preventDefault();
    const cleanName = teacherName.trim();
    const cleanCode = teacherCode.trim().toUpperCase();
    if (!cleanName || !cleanCode) {
      setStatusMsg("أدخل اسم المعلم والكود الذي تريد تخصيصه له.");
      return;
    }

    const newTeacher = {
      id: `t-${Date.now()}`,
      name: cleanName,
      code: cleanCode,
      zoomLink: teacherZoom.trim() || DEFAULT_ZOOM_LINK,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setDb((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));
    setAssignedTeacherId(newTeacher.id);
    setSchedTeacherId(newTeacher.id);
    setTeacherName("");
    setTeacherCode("");
    setStatusMsg(`تم إنشاء حساب المعلم (${newTeacher.name}) بكود: ${newTeacher.code}`);
  };

  const handleCreateStudent = (e) => {
    e.preventDefault();
    const cleanName = studentName.trim();
    const cleanStdCode = studentCode.trim().toUpperCase();
    const cleanPrnCode = parentCode.trim().toUpperCase();
    if (!cleanName || !cleanStdCode || !cleanPrnCode || !assignedTeacherId) {
      setStatusMsg(
        "أدخل اسم الطالب وكود الطالب وكود ولي الأمر واختر المعلم."
      );
      return;
    }

    const newStudent = {
      id: `s-${Date.now()}`,
      name: cleanName,
      email: studentEmail.trim() || `${cleanStdCode.toLowerCase()}@student.local`,
      studentCode: cleanStdCode,
      parentCode: cleanPrnCode,
      teacherId: assignedTeacherId,
    };

    setDb((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
    setSchedStudentId(newStudent.id);
    setStudentName("");
    setStudentEmail("");
    setStudentCode("");
    setParentCode("");
    setStatusMsg(
      `تم إنشاء حساب الطالب (${newStudent.name}) بكود طالب (${newStudent.studentCode}) وكود ولي أمر (${newStudent.parentCode}).`
    );
  };

  const handleAddScheduleSlot = (e) => {
    e.preventDefault();
    if (!schedTeacherId || !schedStudentId || !schedFrom || !schedTo) return;
    const slot = {
      id: `sch-${Date.now()}`,
      teacherId: schedTeacherId,
      studentId: schedStudentId,
      day: schedDay,
      fromTime: schedFrom,
      toTime: schedTo,
    };
    setDb((prev) => ({
      ...prev,
      schedule: [...prev.schedule, slot],
    }));
    setStatusMsg("تمت إضافة الموعد إلى جدول المعلم.");
  };

  const getTeacherMinutes = (teacherId) => {
    return db.records
      .filter((r) => r.teacherId === teacherId && r.status === "حضر")
      .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
  };

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const cardClass = `rounded-3xl p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  const inputClass = `w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
    darkMode
      ? "bg-[#071912] border-emerald-800 text-white"
      : "bg-stone-50 border-stone-200 text-stone-900"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-14 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <TopBar
        title="إدارة المركز"
        subtitle={`إيميل المركز: ${CENTER_EMAIL}`}
      />

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {statusMsg && (
          <div className="p-4 rounded-2xl bg-emerald-800 text-white text-sm font-medium flex items-center justify-between">
            <span>{statusMsg}</span>
            <button
              type="button"
              onClick={() => setStatusMsg("")}
              className="text-xs underline cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* المعلمون وساعاتهم */}
        <div className={cardClass}>
          <h2 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
            حسابات المعلمين وساعات العمل الفعلية
          </h2>
          {db.teachers.length === 0 ? (
            <p className="text-sm text-stone-400">
              لم يتم إضافة معلمين بعد. أضف حساب معلم وحدد الكود الخاص به من الأسفل.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-emerald-800 text-stone-500">
                    <th className="py-3">المعلم</th>
                    <th className="py-3">كود الدخول</th>
                    <th className="py-3">رابط الزوم</th>
                    <th className="py-3">الساعات الفعلية</th>
                    <th className="py-3">نسخ بياناته</th>
                  </tr>
                </thead>
                <tbody>
                  {db.teachers.map((t) => {
                    const mins = getTeacherMinutes(t.id);
                    const hrs = (mins / 60).toFixed(2);
                    const infoText = `مركز رسالة القرآن\nالمعلم: ${t.name}\nكود الدخول: ${t.code}\nرابط الزوم: ${t.zoomLink}`;
                    return (
                      <tr
                        key={t.id}
                        className="border-b border-stone-100 dark:border-emerald-900/40"
                      >
                        <td className="py-3.5 font-bold">{t.name}</td>
                        <td className="py-3.5 font-mono text-emerald-700 dark:text-amber-400">
                          {t.code}
                        </td>
                        <td className="py-3.5 text-xs font-mono max-w-[200px] truncate">
                          {t.zoomLink}
                        </td>
                        <td className="py-3.5 font-bold">
                          {hrs} ساعة ({mins} دقيقة)
                        </td>
                        <td className="py-3.5">
                          <button
                            type="button"
                            onClick={() => copyText(infoText, t.id)}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 text-xs font-bold cursor-pointer"
                          >
                            {copiedId === t.id ? "تم النسخ" : "نسخ"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* إنشاء حساب معلم + إنشاء حساب طالب وولي أمر */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
              إنشاء حساب معلم وتحديد كوده
            </h3>
            <form onSubmit={handleCreateTeacher} className="space-y-3">
              <input
                type="text"
                placeholder="اسم المعلم أو المعلمة"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="كود دخول المعلم (مثال: TCH-01)"
                value={teacherCode}
                onChange={(e) => setTeacherCode(e.target.value)}
                className={`${inputClass} font-mono`}
              />
              <input
                type="url"
                placeholder="رابط الزوم الخاص بالمعلم"
                value={teacherZoom}
                onChange={(e) => setTeacherZoom(e.target.value)}
                dir="ltr"
                className={`${inputClass} text-left font-mono`}
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                حفظ حساب المعلم
              </button>
            </form>
          </div>

          <div className={cardClass}>
            <h3 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
              إنشاء حساب طالب + كود ولي الأمر
            </h3>
            <form onSubmit={handleCreateStudent} className="space-y-3">
              <input
                type="text"
                placeholder="اسم الطالب"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className={inputClass}
              />
              <input
                type="email"
                placeholder="إيميل الطالب (للربط مع إيميل المركز)"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                dir="ltr"
                className={`${inputClass} text-left font-mono`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="كود الطالب (مثال: STD-01)"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="كود ولي الأمر (مثال: PRN-01)"
                  value={parentCode}
                  onChange={(e) => setParentCode(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <select
                value={assignedTeacherId}
                onChange={(e) => setAssignedTeacherId(e.target.value)}
                className={inputClass}
              >
                <option value="">اختر المعلم المسؤول</option>
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id} className="text-stone-900">
                    {t.name} ({t.code})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                حفظ الطالب وولي الأمر
              </button>
            </form>
          </div>
        </div>

        {/* إضافة موعد في جدول المعلم */}
        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
            تحديد موعد في جدول المعلم
          </h3>
          <form
            onSubmit={handleAddScheduleSlot}
            className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <select
              value={schedTeacherId}
              onChange={(e) => setSchedTeacherId(e.target.value)}
              className={inputClass}
            >
              <option value="">المعلم</option>
              {db.teachers.map((t) => (
                <option key={t.id} value={t.id} className="text-stone-900">
                  {t.name}
                </option>
              ))}
            </select>

            <select
              value={schedStudentId}
              onChange={(e) => setSchedStudentId(e.target.value)}
              className={inputClass}
            >
              <option value="">الطالب</option>
              {db.students.map((s) => (
                <option key={s.id} value={s.id} className="text-stone-900">
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={schedDay}
              onChange={(e) => setSchedDay(e.target.value)}
              className={inputClass}
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d} className="text-stone-900">
                  {d}
                </option>
              ))}
            </select>

            <input
              type="time"
              value={schedFrom}
              onChange={(e) => setSchedFrom(e.target.value)}
              className={inputClass}
            />

            <input
              type="time"
              value={schedTo}
              onChange={(e) => setSchedTo(e.target.value)}
              className={inputClass}
            />

            <button
              type="submit"
              className="py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              إضافة للجدول
            </button>
          </form>
        </div>

        {/* قائمة الطلاب وأكواد أولياء الأمور */}
        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4">
            الطلاب وأكواد المتابعة لأولياء الأمور
          </h3>
          {db.students.length === 0 ? (
            <p className="text-sm text-stone-400">لا يوجد طلاب مسجلون بعد.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {db.students.map((s) => {
                const tName =
                  db.teachers.find((t) => t.id === s.teacherId)?.name || "-";
                const shareText = `مركز رسالة القرآن\nالطالب: ${s.name}\nكود الطالب: ${s.studentCode}\nكود ولي الأمر: ${s.parentCode}`;
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 space-y-2"
                  >
                    <div className="font-bold">{s.name}</div>
                    <div className="text-xs text-stone-500">المعلم: {tName}</div>
                    <div className="text-xs font-mono text-stone-500 truncate">
                      إيميل الطالب: {s.email}
                    </div>
                    <div className="text-xs font-mono space-y-1 pt-1">
                      <div>كود الطالب: {s.studentCode}</div>
                      <div>كود ولي الأمر: {s.parentCode}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(shareText, s.id)}
                      className="mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-800 dark:text-amber-400 text-xs font-bold cursor-pointer"
                    >
                      {copiedId === s.id ? "تم نسخ الأكواد" : "نسخ الأكواد"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// =====================================================================
// بوابة المعلم (صفحتان: لوحة المعلومات + جدول المعلم)
// =====================================================================
function TeacherPortal({
  darkMode,
  TopBar,
  teacher,
  db,
  setDb,
  liveTimerActive,
  setLiveTimerActive,
  liveSeconds,
  setLiveSeconds,
  formatHMS,
}) {
  // الصفحة النشطة للمعلم: 'dashboard' (لوحة المعلومات) أو 'schedule' (جدول المعلم)
  const [activePage, setActivePage] = useState("dashboard");

  const myStudents = db.students.filter((s) => s.teacherId === teacher.id);
  const myRecords = db.records.filter((r) => r.teacherId === teacher.id);
  const mySchedule = db.schedule.filter((sch) => sch.teacherId === teacher.id);

  const [selectedStudentId, setSelectedStudentId] = useState(
    myStudents[0]?.id || ""
  );

  // تعديل رابط الزوم مباشرة للمعلم
  const [zoomInput, setZoomInput] = useState(
    teacher.zoomLink || DEFAULT_ZOOM_LINK
  );
  const [zoomSavedNotice, setZoomSavedNotice] = useState(false);

  // النوافذ الفرعية داخل لوحة المعلومات
  const [openPanel, setOpenPanel] = useState("homework"); // 'homework' | 'other' | null

  // حقول تسجيل الواجب
  const [attendance, setAttendance] = useState("حضر"); // 'حضر' | 'لم يحضر'
  const [evaluation, setEvaluation] = useState("ممتاز");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [homeworkText, setHomeworkText] = useState("");
  const [saveFeedback, setSaveFeedback] = useState("");

  // خيارات إجراءات أخرى
  const [otherAction, setOtherAction] = useState("ملغي");
  const [otherNote, setOtherNote] = useState("");

  // إضافة موعد في جدول المعلم من جهة المعلم أيضاً
  const [newDay, setNewDay] = useState(DAYS_OF_WEEK[0]);
  const [newStudentInSlot, setNewStudentInSlot] = useState(
    myStudents[0]?.id || ""
  );
  const [newFromTime, setNewFromTime] = useState("17:00");
  const [newToTime, setNewToTime] = useState("18:00");

  useEffect(() => {
    if (!selectedStudentId && myStudents[0]) {
      setSelectedStudentId(myStudents[0].id);
    }
    if (!newStudentInSlot && myStudents[0]) {
      setNewStudentInSlot(myStudents[0].id);
    }
  }, [myStudents, selectedStudentId, newStudentInSlot]);

  const currentStudent = myStudents.find((s) => s.id === selectedStudentId);

  // حسابات العدادات في أعلى لوحة المعلومات
  const attendedRecords = myRecords.filter((r) => r.status === "حضر");
  const totalAttendedMinutes = attendedRecords.reduce(
    (sum, r) => sum + (Number(r.durationMinutes) || 0),
    0
  );
  const actualHoursDecimal = (totalAttendedMinutes / 60).toFixed(2);
  const attendanceHoursDecimal = (totalAttendedMinutes / 60).toFixed(2);

  const absentOrApologyCount = myRecords.filter(
    (r) =>
      r.status === "لم يحضر" ||
      r.status === "غياب الطالب" ||
      r.status === "اعتذار" ||
      r.status === "غياب المعلم"
  ).length;

  const handleSaveZoom = (e) => {
    e.preventDefault();
    const updatedLink = zoomInput.trim() || DEFAULT_ZOOM_LINK;
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacher.id ? { ...t, zoomLink: updatedLink } : t
      ),
    }));
    setZoomSavedNotice(true);
    setTimeout(() => setZoomSavedNotice(false), 2000);
  };

  const handleSaveHomeworkRecord = (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      setSaveFeedback("اختر طالباً أولاً.");
      return;
    }

    const record = {
      id: `rec-${Date.now()}`,
      teacherId: teacher.id,
      studentId: selectedStudentId,
      date: new Date().toISOString().slice(0, 10),
      status: attendance,
      evaluation,
      durationMinutes: attendance === "حضر" ? Number(durationMinutes) : 0,
      homework: homeworkText.trim(),
      note: "",
    };

    setDb((prev) => ({
      ...prev,
      records: [record, ...prev.records],
    }));
    setHomeworkText("");
    setSaveFeedback("تم حفظ تسجيل الواجب والمتابعة للطالب وولي الأمر.");
    setTimeout(() => setSaveFeedback(""), 2500);
  };

  const handleSaveOtherAction = (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      setSaveFeedback("اختر طالباً أولاً.");
      return;
    }

    const record = {
      id: `rec-${Date.now()}`,
      teacherId: teacher.id,
      studentId: selectedStudentId,
      date: new Date().toISOString().slice(0, 10),
      status: otherAction,
      evaluation: "-",
      durationMinutes: 0,
      homework: "",
      note: otherNote.trim(),
    };

    setDb((prev) => ({
      ...prev,
      records: [record, ...prev.records],
    }));
    setOtherNote("");
    setSaveFeedback(`تم تسجيل الإجراء: ${otherAction}`);
    setTimeout(() => setSaveFeedback(""), 2500);
  };

  const handleAddTeacherScheduleSlot = (e) => {
    e.preventDefault();
    if (!newStudentInSlot || !newFromTime || !newToTime) return;
    const slot = {
      id: `sch-${Date.now()}`,
      teacherId: teacher.id,
      studentId: newStudentInSlot,
      day: newDay,
      fromTime: newFromTime,
      toTime: newToTime,
    };
    setDb((prev) => ({
      ...prev,
      schedule: [...prev.schedule, slot],
    }));
  };

  const cardClass = `rounded-3xl p-5 sm:p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  const inputClass = `w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
    darkMode
      ? "bg-[#071912] border-emerald-800 text-white"
      : "bg-stone-50 border-stone-200 text-stone-900"
  }`;

  const pageNav = (
    <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-emerald-950 p-1 rounded-xl">
      <button
        type="button"
        onClick={() => setActivePage("dashboard")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
          activePage === "dashboard"
            ? "bg-emerald-800 text-white"
            : "text-stone-600 dark:text-stone-300"
        }`}
      >
        لوحة المعلومات
      </button>
      <button
        type="button"
        onClick={() => setActivePage("schedule")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
          activePage === "schedule"
            ? "bg-emerald-800 text-white"
            : "text-stone-600 dark:text-stone-300"
        }`}
      >
        جدول المعلم
      </button>
    </div>
  );

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-14 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <TopBar
        title={teacher.name}
        subtitle={`كود المعلم: ${teacher.code}`}
        rightSlot={pageNav}
      />

      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        {/* ============================================================
            الصفحة الأولى: لوحة المعلومات
           ============================================================ */}
        {activePage === "dashboard" && (
          <>
            {/* أعلى لوحة المعلومات: عداد الساعات الفعلية -> ساعات الحضور -> غياب الطالب والاعتذار */}
            <div className="space-y-3">
              {/* 1. عداد الساعات الفعلية */}
              <div className="rounded-3xl p-6 bg-gradient-to-l from-emerald-900 to-emerald-800 text-white shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-emerald-200">
                      عداد الساعات الفعلية للمعلم / المعلمة
                    </div>
                    <div className="text-3xl sm:text-4xl font-bold mt-1 text-amber-300">
                      {actualHoursDecimal}{" "}
                      <span className="text-base font-normal text-emerald-100">
                        ساعة ({totalAttendedMinutes} دقيقة)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="px-4 py-2 rounded-2xl bg-black/25 font-mono text-lg font-bold text-amber-300">
                      {formatHMS(liveSeconds)}
                    </div>
                    {!liveTimerActive ? (
                      <button
                        type="button"
                        onClick={() => setLiveTimerActive(true)}
                        className="px-4 py-2 rounded-xl bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        تشغيل العداد
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const mins = Math.max(1, Math.round(liveSeconds / 60));
                          setLiveTimerActive(false);
                          setLiveSeconds(0);
                          if (selectedStudentId) {
                            setDb((prev) => ({
                              ...prev,
                              records: [
                                {
                                  id: `rec-${Date.now()}`,
                                  teacherId: teacher.id,
                                  studentId: selectedStudentId,
                                  date: new Date().toISOString().slice(0, 10),
                                  status: "حضر",
                                  evaluation: "ممتاز",
                                  durationMinutes: mins,
                                  homework: "جلسة مباشرة عبر الزوم",
                                  note: "",
                                },
                                ...prev.records,
                              ],
                            }));
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer"
                      >
                        إيقاف وحفظ ({Math.max(1, Math.round(liveSeconds / 60))} د)
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. ساعات الحضور (مباشرة تحت عداد الساعات الفعلية) */}
              <div className={cardClass}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-900 dark:text-amber-400">
                    ساعات الحضور
                  </span>
                  <span className="text-xl font-bold">
                    {attendanceHoursDecimal} ساعة ({attendedRecords.length} حصة)
                  </span>
                </div>
              </div>

              {/* 3. غياب الطالب والاعتذار (مباشرة تحت ساعات الحضور) */}
              <div className={cardClass}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-700 dark:text-amber-400">
                    غياب الطالب والاعتذار
                  </span>
                  <span className="text-xl font-bold">
                    {absentOrApologyCount} حالة
                  </span>
                </div>
              </div>
            </div>

            {/* اختيار الطالب + رابط الزوم القابل للتعديل */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className={cardClass}>
                <label className="block text-xs font-bold text-stone-500 mb-2">
                  الطالب المحدد للحلقة
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className={inputClass}
                >
                  {myStudents.length === 0 ? (
                    <option value="">لا يوجد طلاب مرتبطون بهذا المعلم</option>
                  ) : (
                    myStudents.map((s) => (
                      <option key={s.id} value={s.id} className="text-stone-900">
                        {s.name} ({s.email})
                      </option>
                    ))
                  )}
                </select>
                {currentStudent && (
                  <p className="text-xs text-stone-500 mt-2">
                    الربط: <span className="font-mono">{currentStudent.email}</span>{" "}
                    ↔ <span className="font-mono">{CENTER_EMAIL}</span>
                  </p>
                )}
              </div>

              <div className={cardClass}>
                <label className="block text-xs font-bold text-stone-500 mb-2">
                  رابط الزوم الخاص بالمعلم (قابل للتعديل)
                </label>
                <form onSubmit={handleSaveZoom} className="flex gap-2">
                  <input
                    type="url"
                    value={zoomInput}
                    onChange={(e) => setZoomInput(e.target.value)}
                    dir="ltr"
                    className={`${inputClass} text-left font-mono`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {zoomSavedNotice ? "تم الحفظ" : "حفظ الزوم"}
                  </button>
                </form>
              </div>
            </div>

            {/* صف الأيقونات المتجاورة: انضمام الدرس | تسجيل الواجب | إجراءات أخرى */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href={zoomInput || DEFAULT_ZOOM_LINK}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-center shadow-sm flex flex-col items-center justify-center gap-1"
              >
                <span className="text-base">انضمام الدرس</span>
                <span className="text-[11px] text-emerald-100 font-normal">
                  {currentStudent
                    ? `${currentStudent.email} ↔ ${CENTER_EMAIL}`
                    : `ربط إيميل الطالب بإيميل المركز (${CENTER_EMAIL})`}
                </span>
              </a>

              <button
                type="button"
                onClick={() => setOpenPanel("homework")}
                className={`p-4 rounded-2xl font-bold text-center border cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  openPanel === "homework"
                    ? "bg-amber-400 text-stone-950 border-amber-500"
                    : darkMode
                    ? "bg-[#0D281E] border-emerald-800 text-white"
                    : "bg-white border-stone-200 text-stone-800"
                }`}
              >
                <span className="text-base">تسجيل الواجب</span>
                <span className="text-[11px] opacity-80 font-normal">
                  حضور • تقييم • مدة • واجب
                </span>
              </button>

              <button
                type="button"
                onClick={() => setOpenPanel("other")}
                className={`p-4 rounded-2xl font-bold text-center border cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  openPanel === "other"
                    ? "bg-amber-400 text-stone-950 border-amber-500"
                    : darkMode
                    ? "bg-[#0D281E] border-emerald-800 text-white"
                    : "bg-white border-stone-200 text-stone-800"
                }`}
              >
                <span className="text-base">إجراءات أخرى</span>
                <span className="text-[11px] opacity-80 font-normal">
                  ملغي • غياب • اعتذار
                </span>
              </button>
            </div>

            {saveFeedback && (
              <div className="p-3.5 rounded-2xl bg-emerald-800 text-white text-sm font-medium text-center">
                {saveFeedback}
              </div>
            )}

            {/* لوحة تسجيل الواجب: حضر/ما حضرش + التقييم + مدة الدراسة (30-120) + خانة كبيرة للواجب */}
            {openPanel === "homework" && (
              <form onSubmit={handleSaveHomeworkRecord} className={`${cardClass} space-y-5`}>
                <h2 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                  تسجيل الواجب {currentStudent ? `— الطالب: ${currentStudent.name}` : ""}
                </h2>

                {/* حضر أو ما حضرش */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    حالة الحضور
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {["حضر", "لم يحضر"].map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setAttendance(st)}
                        className={`py-2.5 rounded-xl text-sm font-bold border cursor-pointer ${
                          attendance === st
                            ? "bg-emerald-800 text-white border-emerald-800"
                            : "border-stone-200 dark:border-emerald-800"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* التقييم: ضعيف / جيد / جيد جداً / ممتاز */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    التقييم
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {RATINGS.map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => setEvaluation(r)}
                        className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          evaluation === r
                            ? "bg-emerald-800 text-white border-emerald-800"
                            : "border-stone-200 dark:border-emerald-800"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* مدة الدراسة: 30 إلى 120 دقيقة */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    مدة الدراسة (من 30 إلى 120 دقيقة)
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {STUDY_DURATIONS.map((mins) => (
                      <button
                        type="button"
                        key={mins}
                        onClick={() => setDurationMinutes(mins)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          Number(durationMinutes) === mins
                            ? "bg-amber-400 text-stone-950 border-amber-500"
                            : "border-stone-200 dark:border-emerald-800"
                        }`}
                      >
                        {mins} د
                      </button>
                    ))}
                  </div>
                </div>

                {/* أيقونة / مساحة كبيرة لكتابة الواجب */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    الواجب المطلوب من الطالب
                  </label>
                  <textarea
                    rows={6}
                    value={homeworkText}
                    onChange={(e) => setHomeworkText(e.target.value)}
                    placeholder="اكتب تفاصيل الواجب هنا بوضوح ليصل للطالب..."
                    className={`${inputClass} min-h-[150px] leading-relaxed`}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  حفظ وإرسال الواجب للطالب
                </button>
              </form>
            )}

            {/* لوحة إجراءات أخرى: ملغي / غياب المعلم / غياب الطالب / اعتذار */}
            {openPanel === "other" && (
              <form onSubmit={handleSaveOtherAction} className={`${cardClass} space-y-4`}>
                <h2 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                  إجراءات أخرى
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OTHER_ACTIONS.map((act) => (
                    <button
                      type="button"
                      key={act}
                      onClick={() => setOtherAction(act)}
                      className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        otherAction === act
                          ? "bg-emerald-800 text-white border-emerald-800"
                          : "border-stone-200 dark:border-emerald-800"
                      }`}
                    >
                      {act}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={otherNote}
                  onChange={(e) => setOtherNote(e.target.value)}
                  placeholder="ملاحظة إضافية (اختياري)"
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  تأكيد الإجراء
                </button>
              </form>
            )}
          </>
        )}

        {/* ============================================================
            الصفحة الثانية: جدول المعلم (أيام، ساعات، اسم الطالب، من الساعة كذا للساعة كذا)
           ============================================================ */}
        {activePage === "schedule" && (
          <div className="space-y-6">
            <div className={cardClass}>
              <h2 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
                جدول المعلم
              </h2>

              <form
                onSubmit={handleAddTeacherScheduleSlot}
                className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6"
              >
                <select
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value)}
                  className={inputClass}
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d} className="text-stone-900">
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  value={newStudentInSlot}
                  onChange={(e) => setNewStudentInSlot(e.target.value)}
                  className={inputClass}
                >
                  <option value="">اختر الطالب</option>
                  {myStudents.map((s) => (
                    <option key={s.id} value={s.id} className="text-stone-900">
                      {s.name}
                    </option>
                  ))}
                </select>

                <input
                  type="time"
                  value={newFromTime}
                  onChange={(e) => setNewFromTime(e.target.value)}
                  className={inputClass}
                />

                <input
                  type="time"
                  value={newToTime}
                  onChange={(e) => setNewToTime(e.target.value)}
                  className={inputClass}
                />

                <button
                  type="submit"
                  className="py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  إضافة موعد
                </button>
              </form>

              {mySchedule.length === 0 ? (
                <p className="text-sm text-stone-400">
                  لا توجد مواعيد مسجلة في جدول المعلم حالياً.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-emerald-800 text-stone-500">
                        <th className="py-3">اليوم</th>
                        <th className="py-3">اسم الطالب</th>
                        <th className="py-3">من الساعة</th>
                        <th className="py-3">إلى الساعة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mySchedule.map((slot) => {
                        const stName =
                          db.students.find((s) => s.id === slot.studentId)
                            ?.name || "-";
                        return (
                          <tr
                            key={slot.id}
                            className="border-b border-stone-100 dark:border-emerald-900/40"
                          >
                            <td className="py-3.5 font-bold">{slot.day}</td>
                            <td className="py-3.5">{stName}</td>
                            <td className="py-3.5 font-mono">{slot.fromTime}</td>
                            <td className="py-3.5 font-mono">{slot.toTime}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// =====================================================================
// بوابة الطالب وولي الأمر
// =====================================================================
function StudentOrParentPortal({ darkMode, TopBar, role, student, db }) {
  const isParent = role === "parent";
  const teacher = db.teachers.find((t) => t.id === student.teacherId);
  const myRecords = db.records.filter((r) => r.studentId === student.id);
  const mySchedule = db.schedule.filter((sch) => sch.studentId === student.id);

  const cardClass = `rounded-3xl p-5 sm:p-6 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-14 ${
        darkMode ? "bg-[#071912] text-stone-100" : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <TopBar
        title={isParent ? `ولي أمر: ${student.name}` : student.name}
        subtitle={`المعلم: ${teacher?.name || "-"} • إيميل المركز: ${CENTER_EMAIL}`}
      />

      <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {!isParent && teacher?.zoomLink && (
          <div className={cardClass}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-base">رابط انضمام الحلقة (Zoom)</h2>
                <p className="text-xs text-stone-500 mt-1 font-mono">
                  {student.email} ↔ {CENTER_EMAIL}
                </p>
              </div>
              <a
                href={teacher.zoomLink}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm text-center"
              >
                انضمام الدرس
              </a>
            </div>
          </div>
        )}

        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
            الواجبات والمتابعة
          </h3>
          {myRecords.length === 0 ? (
            <p className="text-sm text-stone-400">لا توجد واجبات أو سجلات بعد.</p>
          ) : (
            <div className="space-y-3">
              {myRecords.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 space-y-1.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">الحالة: {r.status}</span>
                    <span className="text-xs text-stone-500">{r.date}</span>
                  </div>
                  {r.evaluation !== "-" && (
                    <div className="text-xs">التقييم: {r.evaluation}</div>
                  )}
                  {r.durationMinutes > 0 && (
                    <div className="text-xs">مدة الدراسة: {r.durationMinutes} دقيقة</div>
                  )}
                  {r.homework && (
                    <div className="pt-2 mt-2 border-t border-stone-100 dark:border-emerald-900/50 whitespace-pre-wrap leading-relaxed">
                      الواجب: {r.homework}
                    </div>
                  )}
                  {r.note && (
                    <div className="text-xs text-stone-500">ملاحظة: {r.note}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={cardClass}>
          <h3 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
            مواعيد الجدول
          </h3>
          {mySchedule.length === 0 ? (
            <p className="text-sm text-stone-400">لا توجد مواعيد محددة بعد.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {mySchedule.map((slot) => (
                <div
                  key={slot.id}
                  className="p-3 rounded-xl border border-stone-200 dark:border-emerald-800/60 flex items-center justify-between"
                >
                  <span className="font-bold">{slot.day}</span>
                  <span className="font-mono">
                    من {slot.fromTime} إلى {slot.toTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
