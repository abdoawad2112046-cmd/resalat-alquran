import React, { useState, useEffect } from "react";

const ADMIN_PASSWORD = "Risaltelquran##@@21122007";
const STORAGE_KEY = "resalat_quran_full_platform_v5";
const CENTER_EMAIL = "center@resalat-alquran.org";
const DEFAULT_ZOOM_URL = "https://zoom.us/j/8889990000";

const STUDY_DURATIONS = [30, 45, 60, 75, 90, 105, 120];
const RATINGS = ["ضعيف", "جيد", "جيد جداً", "ممتاز"];
const OTHER_ACTIONS = ["ملغي", "غياب المعلم", "غياب الطالب", "اعتذار"];

const INITIAL_DATA = {
  teachers: [],
  students: [],
  sessions: [],
  records: [],
  notifications: [],
};

function getNextSevenDays(baseDateStr) {
  const start = baseDateStr ? new Date(`${baseDateStr}T00:00:00`) : new Date();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("ar-EG", {
      weekday: "long",
      month: "numeric",
      day: "numeric",
    });
    days.push({ iso, label });
  }
  return days;
}

function getMinutesUntilSession(session) {
  if (!session?.date || !session?.fromTime) return null;
  const [y, m, d] = session.date.split("-").map(Number);
  const [hh, mm] = session.fromTime.split(":").map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const target = new Date(y, m - 1, d, hh, mm, 0);
  return Math.round((target.getTime() - Date.now()) / 60000);
}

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
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        records: Array.isArray(parsed.records) ? parsed.records : [],
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : [],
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

  useEffect(() => {
    const checkReminders = () => {
      setDb((prev) => {
        let changed = false;
        const nextNotifications = [...prev.notifications];

        prev.sessions.forEach((ses) => {
          const diffMins = getMinutesUntilSession(ses);
          const reminderKey = `auto-10m-${ses.id}`;
          const alreadySent = nextNotifications.some(
            (n) => n.reminderKey === reminderKey
          );

          if (
            diffMins !== null &&
            diffMins <= 10 &&
            diffMins >= -5 &&
            !alreadySent
          ) {
            const teacher = prev.teachers.find((t) => t.id === ses.teacherId);
            nextNotifications.unshift({
              id: `ntf-${Date.now()}-${ses.id}`,
              reminderKey,
              teacherId: ses.teacherId,
              studentId: ses.studentId,
              text: `تذكير: يتبقى 10 دقائق على موعد حلقة (${ses.subject}) مع ${
                teacher?.name || "المعلم"
              } الساعة ${ses.fromTime}.`,
              date: new Date().toISOString().slice(0, 10),
            });
            changed = true;
          }
        });

        return changed ? { ...prev, notifications: nextNotifications } : prev;
      });
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, []);

  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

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
    setCurrentUser(null);
    setLoginInput("");
    setLoginError("");
  };

  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className={`min-h-screen flex items-center justify-center p-4 transition-colors ${
          darkMode
            ? "bg-[#071912] text-stone-100"
            : "bg-[#FAF9F6] text-stone-800"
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
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 font-mono">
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

  if (currentUser.role === "admin") {
    return (
      <AdminPortal
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={handleLogout}
        db={db}
        setDb={setDb}
      />
    );
  }

  if (currentUser.role === "teacher") {
    return (
      <TeacherPortal
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={handleLogout}
        teacher={currentUser.data}
        db={db}
        setDb={setDb}
      />
    );
  }

  return (
    <StudentOrParentPortal
      darkMode={darkMode}
      setDarkMode={setDarkMode}
      onLogout={handleLogout}
      role={currentUser.role}
      student={currentUser.data}
      db={db}
    />
  );
}

function AdminPortal({ darkMode, setDarkMode, onLogout, db, setDb }) {
  const [teacherName, setTeacherName] = useState("");
  const [teacherCode, setTeacherCode] = useState("");
  const [teacherZoom, setTeacherZoom] = useState(DEFAULT_ZOOM_URL);
  const [teacherMeetingId, setTeacherMeetingId] = useState("");
  const [teacherPasscode, setTeacherPasscode] = useState("");

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [parentCode, setParentCode] = useState("");
  const [assignedTeacherId, setAssignedTeacherId] = useState(
    db.teachers[0]?.id || ""
  );

  const [sessTeacherId, setSessTeacherId] = useState(db.teachers[0]?.id || "");
  const [sessStudentId, setSessStudentId] = useState(db.students[0]?.id || "");
  const [sessSubject, setSessSubject] = useState("قرآن كريم");
  const [sessDate, setSessDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [sessFrom, setSessFrom] = useState("17:00");
  const [sessTo, setSessTo] = useState("18:00");
  const [sessTimezone, setSessTimezone] = useState("مصر");

  const [copiedId, setCopiedId] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!assignedTeacherId && db.teachers[0]) {
      setAssignedTeacherId(db.teachers[0].id);
    }
    if (!sessTeacherId && db.teachers[0]) {
      setSessTeacherId(db.teachers[0].id);
    }
    if (!sessStudentId && db.students[0]) {
      setSessStudentId(db.students[0].id);
    }
  }, [db.teachers, db.students, assignedTeacherId, sessTeacherId, sessStudentId]);

  const handleAddTeacher = (e) => {
    e.preventDefault();
    const cleanName = teacherName.trim();
    const cleanCode = teacherCode.trim().toUpperCase();
    if (!cleanName || !cleanCode) {
      setNotice("أدخل اسم المعلم والكود الخاص به.");
      return;
    }

    const newTeacher = {
      id: `t-${Date.now()}`,
      name: cleanName,
      code: cleanCode,
      zoomLink: teacherZoom.trim() || DEFAULT_ZOOM_URL,
      meetingId: teacherMeetingId.trim(),
      passcode: teacherPasscode.trim(),
      liveSessionActive: false,
    };

    setDb((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));
    setAssignedTeacherId(newTeacher.id);
    setSessTeacherId(newTeacher.id);
    setTeacherName("");
    setTeacherCode("");
    setTeacherMeetingId("");
    setTeacherPasscode("");
    setNotice(
      `تم إنشاء حساب المعلم (${newTeacher.name}) بكود (${newTeacher.code}).`
    );
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    const cleanName = studentName.trim();
    const cleanStd = studentCode.trim().toUpperCase();
    const cleanPrn = parentCode.trim().toUpperCase();
    if (!cleanName || !cleanStd || !cleanPrn || !assignedTeacherId) {
      setNotice("أدخل اسم الطالب وكود الطالب وكود ولي الأمر واختر المعلم.");
      return;
    }

    const newStudent = {
      id: `s-${Date.now()}`,
      name: cleanName,
      email: studentEmail.trim() || `${cleanStd.toLowerCase()}@student.local`,
      studentCode: cleanStd,
      parentCode: cleanPrn,
      teacherId: assignedTeacherId,
    };

    setDb((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
    setSessStudentId(newStudent.id);
    setStudentName("");
    setStudentEmail("");
    setStudentCode("");
    setParentCode("");
    setNotice(
      `تم إنشاء حساب الطالب (${newStudent.name}) بكود طالب (${newStudent.studentCode}) وكود ولي الأمر (${newStudent.parentCode}).`
    );
  };

  const handleAddSession = (e) => {
    e.preventDefault();
    if (!sessTeacherId || !sessStudentId || !sessDate || !sessFrom || !sessTo) {
      setNotice("أكمل بيانات الحصة قبل الإضافة.");
      return;
    }
    const dayObj = new Date(`${sessDate}T00:00:00`);
    const dayName = dayObj.toLocaleDateString("ar-EG", { weekday: "long" });

    const newSession = {
      id: `ses-${Date.now()}`,
      teacherId: sessTeacherId,
      studentId: sessStudentId,
      subject: sessSubject.trim() || "قرآن كريم",
      date: sessDate,
      dayName,
      fromTime: sessFrom,
      toTime: sessTo,
      timezone: sessTimezone.trim() || "مصر",
      notes: "",
    };

    setDb((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    setNotice("تمت إضافة الحصة إلى جدول المعلم.");
  };

  const getTeacherAttendedMinutes = (teacherId) => {
    return db.records
      .filter((r) => r.teacherId === teacherId && r.status === "حضر")
      .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
  };

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const cardClass = `rounded-2xl p-5 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
    darkMode
      ? "bg-[#071912] border-emerald-800 text-white"
      : "bg-stone-50 border-stone-200 text-stone-900"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-14 ${
        darkMode
          ? "bg-[#071912] text-stone-100"
          : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <header
        className={`sticky top-0 z-20 px-4 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${
          darkMode
            ? "bg-[#0D281E]/95 border-emerald-800/60"
            : "bg-white/95 border-stone-200"
        }`}
      >
        <div>
          <h1 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
            رسالة القرآن — إدارة المركز
          </h1>
          <p className="text-xs text-stone-500 font-mono">{CENTER_EMAIL}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-emerald-950 text-xs font-bold cursor-pointer"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-2 rounded-xl bg-red-500/10 text-red-600 text-xs font-bold cursor-pointer"
          >
            خروج
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {notice && (
          <div className="p-4 rounded-2xl bg-emerald-800 text-white text-sm flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-xs underline cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        <div className={cardClass}>
          <h2 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
            المعلمون وساعات العمل الفعلية
          </h2>
          {db.teachers.length === 0 ? (
            <p className="text-sm text-stone-400">
              لا يوجد معلمون بعد. أضف حساب معلم وحدد كوده من الأسفل.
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
                    <th className="py-3">بيانات الدخول</th>
                  </tr>
                </thead>
                <tbody>
                  {db.teachers.map((t) => {
                    const mins = getTeacherAttendedMinutes(t.id);
                    const hrs = (mins / 60).toFixed(2);
                    const share = `مركز رسالة القرآن\nالمعلم: ${t.name}\nكود الدخول: ${t.code}\nرابط الزوم: ${t.zoomLink}`;
                    return (
                      <tr
                        key={t.id}
                        className="border-b border-stone-100 dark:border-emerald-900/40"
                      >
                        <td className="py-3.5 font-bold">{t.name}</td>
                        <td className="py-3.5 font-mono text-emerald-700 dark:text-amber-400">
                          {t.code}
                        </td>
                        <td className="py-3.5 font-mono text-xs max-w-[200px] truncate">
                          {t.zoomLink}
                        </td>
                        <td className="py-3.5 font-bold">
                          {hrs} ساعة ({mins} د)
                        </td>
                        <td className="py-3.5">
                          <button
                            type="button"
                            onClick={() => copyText(share, t.id)}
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

        <div className="grid md:grid-cols-2 gap-6">
          <div className={cardClass}>
            <h3 className="font-bold text-base mb-4 text-emerald-900 dark:text-amber-400">
              إضافة معلم وتحديد كوده ورابط الزوم
            </h3>
            <form onSubmit={handleAddTeacher} className="space-y-3">
              <input
                type="text"
                placeholder="اسم المعلم أو المعلمة"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="كود دخول المعلم (مثال: TCH-101)"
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
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Meeting ID (اختياري)"
                  value={teacherMeetingId}
                  onChange={(e) => setTeacherMeetingId(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="Passcode (اختياري)"
                  value={teacherPasscode}
                  onChange={(e) => setTeacherPasscode(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                حفظ حساب المعلم
              </button>
            </form>
          </div>

          <div className={cardClass}>
            <h3 className="font-bold text-base mb-4 text-emerald-900 dark:text-amber-400">
              إضافة طالب + كود الطالب + كود ولي الأمر
            </h3>
            <form onSubmit={handleAddStudent} className="space-y-3">
              <input
                type="text"
                placeholder="اسم الطالب"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                inputMode="email"
                placeholder="إيميل الطالب (للربط مع إيميل المركز)"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                dir="ltr"
                className={`${inputClass} text-left font-mono`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="كود الطالب (مثال: STD-101)"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="كود ولي الأمر (مثال: PRN-101)"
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
                <option value="">اختر المعلم</option>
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

        <div className={cardClass}>
          <h3 className="font-bold text-base mb-4 text-emerald-900 dark:text-amber-400">
            إضافة حصة في جدول المعلم
          </h3>
          <form
            onSubmit={handleAddSession}
            className="grid sm:grid-cols-2 lg:grid-cols-7 gap-2.5"
          >
            <select
              value={sessTeacherId}
              onChange={(e) => setSessTeacherId(e.target.value)}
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
              value={sessStudentId}
              onChange={(e) => setSessStudentId(e.target.value)}
              className={inputClass}
            >
              <option value="">الطالب</option>
              {db.students.map((s) => (
                <option key={s.id} value={s.id} className="text-stone-900">
                  {s.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="المادة"
              value={sessSubject}
              onChange={(e) => setSessSubject(e.target.value)}
              className={inputClass}
            />

            <input
              type="date"
              value={sessDate}
              onChange={(e) => setSessDate(e.target.value)}
              className={inputClass}
            />

            <input
              type="time"
              value={sessFrom}
              onChange={(e) => setSessFrom(e.target.value)}
              className={inputClass}
            />

            <input
              type="time"
              value={sessTo}
              onChange={(e) => setSessTo(e.target.value)}
              className={inputClass}
            />

            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
            >
              إضافة حصة
            </button>
          </form>
        </div>

        <div className={cardClass}>
          <h3 className="font-bold text-base mb-4">
            الطلاب وأكواد المتابعة لأولياء الأمور
          </h3>
          {db.students.length === 0 ? (
            <p className="text-sm text-stone-400">لا يوجد طلاب مسجلون بعد.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {db.students.map((s) => {
                const tName =
                  db.teachers.find((t) => t.id === s.teacherId)?.name || "-";
                const text = `مركز رسالة القرآن\nالطالب: ${s.name}\nكود الطالب: ${s.studentCode}\nكود ولي الأمر: ${s.parentCode}`;
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 space-y-1.5 text-sm"
                  >
                    <div className="font-bold">{s.name}</div>
                    <div className="text-xs text-stone-500">المعلم: {tName}</div>
                    <div className="text-xs font-mono text-stone-500 truncate">
                      إيميل الطالب: {s.email}
                    </div>
                    <div className="text-xs font-mono pt-1">
                      <div>كود الطالب: {s.studentCode}</div>
                      <div>كود ولي الأمر: {s.parentCode}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(text, s.id)}
                      className="mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-800 dark:text-amber-400 text-xs font-bold cursor-pointer"
                    >
                      {copiedId === s.id ? "تم النسخ" : "نسخ الأكواد"}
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

function TeacherPortal({
  darkMode,
  setDarkMode,
  onLogout,
  teacher,
  db,
  setDb,
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const myRecords = db.records.filter((r) => r.teacherId === teacher.id);
  const mySessions = db.sessions.filter((ses) => ses.teacherId === teacher.id);

  const currentTeacherState =
    db.teachers.find((t) => t.id === teacher.id) || teacher;

  const [zoomLink, setZoomLink] = useState(
    currentTeacherState.zoomLink || DEFAULT_ZOOM_URL
  );
  const [meetingId, setMeetingId] = useState(
    currentTeacherState.meetingId || ""
  );
  const [passcode, setPasscode] = useState(currentTeacherState.passcode || "");
  const [zoomSaved, setZoomSaved] = useState(false);

  const [modal, setModal] = useState(null);

  const [attendance, setAttendance] = useState("حضر");
  const [evaluation, setEvaluation] = useState("ممتاز");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [homeworkText, setHomeworkText] = useState("");

  const [otherAction, setOtherAction] = useState("اعتذار المعلم");
  const [otherNote, setOtherNote] = useState("");

  const [notifyText, setNotifyText] = useState("");
  const [feedback, setFeedback] = useState("");

  const attendedRecords = myRecords.filter((r) => r.status === "حضر");
  const totalAttendedMinutes = attendedRecords.reduce(
    (sum, r) => sum + (Number(r.durationMinutes) || 0),
    0
  );
  const actualHours = (totalAttendedMinutes / 60).toFixed(2);
  const attendanceHours = (totalAttendedMinutes / 60).toFixed(2);
  const absentOrApologyCount = myRecords.filter(
    (r) => r.status !== "حضر"
  ).length;
  const completedCount = attendedRecords.length;

  const handleSaveZoomSettings = (e) => {
    e.preventDefault();
    const cleanUrl = zoomLink.trim() || DEFAULT_ZOOM_URL;
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacher.id
          ? {
              ...t,
              zoomLink: cleanUrl,
              meetingId: meetingId.trim(),
              passcode: passcode.trim(),
            }
          : t
      ),
    }));
    setZoomSaved(true);
    setTimeout(() => setZoomSaved(false), 2000);
  };

  const handleStartSessionAndGoZoom = (session) => {
    const targetUrl = zoomLink.trim() || DEFAULT_ZOOM_URL;
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacher.id
          ? {
              ...t,
              zoomLink: targetUrl,
              liveSessionActive: true,
              liveSessionId: session?.id || null,
            }
          : t
      ),
      notifications: session
        ? [
            {
              id: `ntf-start-${Date.now()}`,
              teacherId: teacher.id,
              studentId: session.studentId,
              text: `بدأ المعلم (${teacher.name}) الحلقة الآن (${session.subject}).`,
              date: new Date().toISOString().slice(0, 10),
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const handleSendTenMinReminder = (session) => {
    setDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `ntf-rem-${Date.now()}`,
          teacherId: teacher.id,
          studentId: session.studentId,
          text: `تذكير بموعد الحلقة (قبل 10 دقائق): حلقة ${session.subject} مع ${teacher.name} الساعة ${session.fromTime}.`,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.notifications,
      ],
    }));
    setFeedback("تم إرسال رسالة التذكير بموعد الحلقة للطالب.");
    setTimeout(() => setFeedback(""), 2500);
  };

  const openHomeworkModal = (session) => {
    setAttendance("حضر");
    setEvaluation("ممتاز");
    setDurationMinutes(60);
    setHomeworkText("");
    setModal({ type: "homework", session });
  };

  const openOtherModal = (session) => {
    setOtherAction("اعتذار المعلم");
    setOtherNote("");
    setModal({ type: "other", session });
  };

  const openNotifyModal = (session) => {
    setNotifyText("");
    setModal({ type: "notify", session });
  };

  const openDetailsModal = (session) => {
    setModal({ type: "details", session });
  };

  const handleSubmitHomework = (e) => {
    e.preventDefault();
    if (!modal?.session) return;
    const ses = modal.session;

    const newRecord = {
      id: `rec-${Date.now()}`,
      teacherId: teacher.id,
      studentId: ses.studentId,
      sessionId: ses.id,
      date: ses.date || new Date().toISOString().slice(0, 10),
      status: attendance,
      evaluation,
      durationMinutes: attendance === "حضر" ? Number(durationMinutes) : 0,
      homework: homeworkText.trim(),
      note: "",
    };

    setDb((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));
    setModal(null);
    setFeedback("تم حفظ تسجيل الواجب والمتابعة للطالب وولي الأمر.");
    setTimeout(() => setFeedback(""), 2500);
  };

  const handleSubmitOther = (e) => {
    e.preventDefault();
    if (!modal?.session) return;
    const ses = modal.session;

    const newRecord = {
      id: `rec-${Date.now()}`,
      teacherId: teacher.id,
      studentId: ses.studentId,
      sessionId: ses.id,
      date: ses.date || new Date().toISOString().slice(0, 10),
      status: otherAction,
      evaluation: "-",
      durationMinutes: 0,
      homework: "",
      note: otherNote.trim(),
    };

    setDb((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));
    setModal(null);
    setFeedback(`تم تسجيل الإجراء: ${otherAction}`);
    setTimeout(() => setFeedback(""), 2500);
  };

  const handleSubmitNotify = (e) => {
    e.preventDefault();
    if (!modal?.session || !notifyText.trim()) return;
    const ses = modal.session;

    setDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          teacherId: teacher.id,
          studentId: ses.studentId,
          text: notifyText.trim(),
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.notifications,
      ],
    }));
    setModal(null);
    setFeedback("تم إرسال الإشعار للطالب وولي الأمر.");
    setTimeout(() => setFeedback(""), 2500);
  };

  const sessionsByDate = mySessions.reduce((acc, ses) => {
    const key = ses.date || "بدون تاريخ";
    if (!acc[key]) acc[key] = [];
    acc[key].push(ses);
    return acc;
  }, {});

  const weekDays = getNextSevenDays(mySessions[0]?.date);

  const cardClass = `rounded-2xl p-5 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
    darkMode
      ? "bg-[#071912] border-emerald-800 text-white"
      : "bg-stone-50 border-stone-200 text-stone-900"
  }`;

  const modalStudent = modal?.session
    ? db.students.find((s) => s.id === modal.session.studentId)
    : null;

  const renderSessionActions = (ses) => (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => handleStartSessionAndGoZoom(ses)}
        className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
      >
        اضغط لبدء الحلقة هنا
      </button>
      <button
        type="button"
        onClick={() => openDetailsModal(ses)}
        className="px-3 py-1.5 rounded-lg bg-emerald-900 text-white text-xs font-bold cursor-pointer"
      >
        تفاصيل
      </button>
      <a
        href={zoomLink || DEFAULT_ZOOM_URL}
        target="_blank"
        rel="noreferrer"
        className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-bold"
      >
        انضمام الدرس
      </a>
      <button
        type="button"
        onClick={() => handleSendTenMinReminder(ses)}
        className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 text-xs font-bold cursor-pointer"
      >
        تذكير قبل 10 د
      </button>
      <button
        type="button"
        onClick={() => openNotifyModal(ses)}
        className="px-3 py-1.5 rounded-lg bg-stone-700 text-white text-xs font-bold cursor-pointer"
      >
        إرسال إشعار
      </button>
      <button
        type="button"
        onClick={() => openHomeworkModal(ses)}
        className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold cursor-pointer"
      >
        تسجيل الواجب
      </button>
      <button
        type="button"
        onClick={() => openOtherModal(ses)}
        className="px-3 py-1.5 rounded-lg bg-emerald-950 text-white text-xs font-bold cursor-pointer"
      >
        إجراءات أخرى
      </button>
    </div>
  );

  return (
    <div
      dir="rtl"
      className={`min-h-screen flex flex-col ${
        darkMode
          ? "bg-[#071912] text-stone-100"
          : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <header
        className={`sticky top-0 z-30 px-4 py-3 border-b flex items-center justify-between gap-2 ${
          darkMode
            ? "bg-[#0D281E]/95 border-emerald-800/60"
            : "bg-white/95 border-stone-200"
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="px-3 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold cursor-pointer"
          >
            ☰ القائمة
          </button>
          <div>
            <h1 className="font-bold text-sm sm:text-base text-emerald-900 dark:text-amber-400">
              رسالة القرآن — {teacher.name}
            </h1>
            <p className="text-[11px] text-stone-500 font-mono">
              كود: {teacher.code} • {CENTER_EMAIL}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("dashboard")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-emerald-800 text-white"
                : "bg-stone-100 dark:bg-emerald-950"
            }`}
          >
            لوحة معلوماتي
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === "schedule"
                ? "bg-emerald-800 text-white"
                : "bg-stone-100 dark:bg-emerald-950"
            }`}
          >
            جدول الحصص
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className={`hidden sm:inline-block px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === "calendar"
                ? "bg-emerald-800 text-white"
                : "bg-stone-100 dark:bg-emerald-950"
            }`}
          >
            التقويم
          </button>
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-emerald-950 text-xs cursor-pointer"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-600 text-xs font-bold cursor-pointer"
          >
            خروج
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {sidebarOpen && (
          <aside className="w-60 shrink-0 bg-emerald-950 text-emerald-50 p-4 space-y-2 border-l border-emerald-800">
            <div className="pb-3 mb-2 border-b border-emerald-800/70">
              <div className="font-bold text-amber-400">مركز رسالة القرآن</div>
              <div className="text-xs text-emerald-200 mt-0.5">
                {teacher.name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab("dashboard");
                setSidebarOpen(false);
              }}
              className="w-full text-right px-3.5 py-2.5 rounded-xl text-sm hover:bg-emerald-900 cursor-pointer"
            >
              لوحة معلوماتي
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("schedule");
                setSidebarOpen(false);
              }}
              className="w-full text-right px-3.5 py-2.5 rounded-xl text-sm hover:bg-emerald-900 cursor-pointer"
            >
              جدول الحصص
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("calendar");
                setSidebarOpen(false);
              }}
              className="w-full text-right px-3.5 py-2.5 rounded-xl text-sm hover:bg-emerald-900 cursor-pointer"
            >
              التقويم الأسبوعي
            </button>
          </aside>
        )}

        <main className="flex-1 max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
          {feedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-800 text-white text-sm font-medium text-center">
              {feedback}
            </div>
          )}

          {activeTab === "dashboard" && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className={cardClass}>
                  <div className="text-2xl font-bold text-emerald-800 dark:text-amber-400">
                    {actualHours}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">
                    الساعات الفعلية ({totalAttendedMinutes} د)
                  </div>
                </div>

                <div className={cardClass}>
                  <div className="text-2xl font-bold text-emerald-800 dark:text-amber-400">
                    {attendanceHours}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">ساعات الحضور</div>
                </div>

                <div className={cardClass}>
                  <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {absentOrApologyCount}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">
                    غياب الطالب والاعتذار
                  </div>
                </div>

                <div className={cardClass}>
                  <div className="text-2xl font-bold text-emerald-800 dark:text-amber-400">
                    {completedCount}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">
                    الحصص المسجلة
                  </div>
                </div>
              </div>

              <div className={cardClass}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <h2 className="font-bold text-base text-emerald-900 dark:text-amber-400">
                    رابط الزوم الخاص بالمعلم (تعديل مباشر)
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      handleStartSessionAndGoZoom(mySessions[0] || null)
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    اضغط لبدء الحلقة هنا
                  </button>
                </div>

                <form
                  onSubmit={handleSaveZoomSettings}
                  className="grid sm:grid-cols-4 gap-3"
                >
                  <input
                    type="url"
                    value={zoomLink}
                    onChange={(e) => setZoomLink(e.target.value)}
                    placeholder="رابط الزوم"
                    dir="ltr"
                    className={`${inputClass} text-left font-mono sm:col-span-2`}
                  />
                  <input
                    type="text"
                    value={meetingId}
                    onChange={(e) => setMeetingId(e.target.value)}
                    placeholder="Meeting ID"
                    className={`${inputClass} font-mono`}
                  />
                  <input
                    type="text"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Passcode"
                    className={`${inputClass} font-mono`}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
                  >
                    {zoomSaved ? "تم حفظ رابط الزوم" : "حفظ تعديل رابط الزوم"}
                  </button>
                </form>
              </div>

              <div className={cardClass}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-base text-emerald-900 dark:text-amber-400">
                    جدول الحصص
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("schedule")}
                    className="text-xs font-bold text-emerald-800 dark:text-amber-400 underline cursor-pointer"
                  >
                    عرض الجدول الكامل
                  </button>
                </div>

                {mySessions.length === 0 ? (
                  <p className="text-sm text-stone-400">
                    لا توجد حصص مضافة لهذا المعلم حالياً. يمكن إضافتها من إدارة
                    المركز.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {mySessions.map((ses) => {
                      const st = db.students.find((s) => s.id === ses.studentId);
                      return (
                        <div
                          key={ses.id}
                          className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                        >
                          <div className="text-sm space-y-1">
                            <div className="font-bold">
                              {st?.name || "طالب"} • {ses.subject} • {ses.dayName}{" "}
                              ({ses.date})
                            </div>
                            <div className="text-xs text-stone-500 font-mono">
                              من {ses.fromTime} إلى {ses.toTime} ({ses.timezone})
                              • {st?.email || ""} ↔ {CENTER_EMAIL}
                            </div>
                          </div>

                          {renderSessionActions(ses)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "schedule" && (
            <div className={cardClass}>
              <h2 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
                جدول الحصص
              </h2>
              {Object.keys(sessionsByDate).length === 0 ? (
                <p className="text-sm text-stone-400">
                  لا توجد حصص مجدولة حالياً.
                </p>
              ) : (
                <div className="space-y-6">
                  {Object.entries(sessionsByDate).map(([dateKey, list]) => (
                    <div key={dateKey} className="space-y-2.5">
                      <div className="inline-block px-3.5 py-1 rounded-lg bg-sky-800 text-white text-xs font-bold">
                        {dateKey}
                      </div>
                      {list.map((ses) => {
                        const st = db.students.find(
                          (s) => s.id === ses.studentId
                        );
                        return (
                          <div
                            key={ses.id}
                            className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="text-sm">
                              <span className="font-bold">
                                {st?.name || "طالب"}
                              </span>{" "}
                              | {ses.subject} | {ses.dayName} {ses.date} | من{" "}
                              <span className="font-mono">{ses.fromTime}</span>{" "}
                              إلى{" "}
                              <span className="font-mono">{ses.toTime}</span> (
                              {ses.timezone})
                            </div>

                            {renderSessionActions(ses)}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "calendar" && (
            <div className={cardClass}>
              <h2 className="font-bold text-lg mb-4 text-emerald-900 dark:text-amber-400">
                التقويم الأسبوعي للحصص
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {weekDays.map((d) => {
                  const daySessions = mySessions.filter((s) => s.date === d.iso);
                  return (
                    <div
                      key={d.iso}
                      className="rounded-xl border border-stone-200 dark:border-emerald-800/60 overflow-hidden"
                    >
                      <div className="bg-emerald-900 text-white text-xs font-bold p-2.5 text-center">
                        {d.label}
                      </div>
                      <div className="p-2.5 space-y-2 min-h-[120px]">
                        {daySessions.length === 0 ? (
                          <div className="text-[11px] text-stone-400 text-center pt-6">
                            لا توجد حصص
                          </div>
                        ) : (
                          daySessions.map((ses) => {
                            const st = db.students.find(
                              (s) => s.id === ses.studentId
                            );
                            return (
                              <div
                                key={ses.id}
                                className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-0.5"
                              >
                                <div className="font-mono font-bold">
                                  {ses.fromTime} - {ses.toTime}
                                </div>
                                <div className="font-bold">{st?.name}</div>
                                <div className="text-[11px] text-stone-500">
                                  {ses.subject}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div
            className={`w-full max-w-xl rounded-3xl p-6 border shadow-2xl max-h-[90vh] overflow-y-auto ${
              darkMode
                ? "bg-[#0D281E] border-emerald-800 text-stone-100"
                : "bg-white border-stone-200 text-stone-800"
            }`}
          >
            {modal.type === "details" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-emerald-800 pb-3">
                  <h3 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                    تفاصيل الحصة
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="text-xs px-3 py-1 rounded-lg bg-stone-200 dark:bg-emerald-950 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">التاريخ</span>
                    <span className="font-bold">{modal.session.date}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">
                      يوم الجدول
                    </span>
                    <span className="font-bold">{modal.session.dayName}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">
                      من الساعة
                    </span>
                    <span className="font-mono font-bold">
                      {modal.session.fromTime}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">
                      إلى الساعة
                    </span>
                    <span className="font-mono font-bold">
                      {modal.session.toTime}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">المدرس</span>
                    <span className="font-bold">{teacher.name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">الطالب</span>
                    <span className="font-bold">
                      {modalStudent?.name || "-"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">المادة</span>
                    <span className="font-bold">{modal.session.subject}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    <span className="text-xs text-stone-500 block">
                      ربط الإيميلات
                    </span>
                    <span className="font-mono text-xs">
                      {modalStudent?.email || "-"} ↔ {CENTER_EMAIL}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912] space-y-2">
                  <div className="text-xs text-stone-500">رابط الزوم</div>
                  <div className="font-mono text-xs break-all">{zoomLink}</div>
                  <button
                    type="button"
                    onClick={() => handleStartSessionAndGoZoom(modal.session)}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    اضغط لبدء الحلقة هنا
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    Meeting ID: {meetingId || "-"}
                  </div>
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-[#071912]">
                    Passcode: {passcode || "-"}
                  </div>
                </div>
              </div>
            )}

            {modal.type === "homework" && (
              <form onSubmit={handleSubmitHomework} className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-emerald-800 pb-3">
                  <h3 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                    تسجيل الواجب — {modalStudent?.name || ""}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="text-xs px-3 py-1 rounded-lg bg-stone-200 dark:bg-emerald-950 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    الحضور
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
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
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

                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    مدة الدراسة (30 إلى 120 دقيقة)
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {STUDY_DURATIONS.map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setDurationMinutes(m)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          Number(durationMinutes) === m
                            ? "bg-amber-400 text-stone-950 border-amber-500"
                            : "border-stone-200 dark:border-emerald-800"
                        }`}
                      >
                        {m} د
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-2">
                    الواجب
                  </label>
                  <textarea
                    rows={6}
                    value={homeworkText}
                    onChange={(e) => setHomeworkText(e.target.value)}
                    placeholder="اكتب الواجب المطلوب للطالب..."
                    className={`${inputClass} min-h-[150px] leading-relaxed`}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  حفظ وإرسال الواجب
                </button>
              </form>
            )}

            {modal.type === "other" && (
              <form onSubmit={handleSubmitOther} className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-emerald-800 pb-3">
                  <h3 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                    إجراءات أخرى — {modalStudent?.name || ""}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="text-xs px-3 py-1 rounded-lg bg-stone-200 dark:bg-emerald-950 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                  placeholder="سبب أو ملاحظة (اختياري)"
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

            {modal.type === "notify" && (
              <form onSubmit={handleSubmitNotify} className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-emerald-800 pb-3">
                  <h3 className="font-bold text-lg text-emerald-900 dark:text-amber-400">
                    إرسال إشعار — {modalStudent?.name || ""}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="text-xs px-3 py-1 rounded-lg bg-stone-200 dark:bg-emerald-950 cursor-pointer"
                  >
                    إغلاق
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={notifyText}
                  onChange={(e) => setNotifyText(e.target.value)}
                  placeholder="اكتب الإشعار الموجه للطالب وولي الأمر..."
                  className={inputClass}
                />

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  إرسال الإشعار
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StudentOrParentPortal({
  darkMode,
  setDarkMode,
  onLogout,
  role,
  student,
  db,
}) {
  const isParent = role === "parent";
  const teacher = db.teachers.find((t) => t.id === student.teacherId);
  const mySessions = db.sessions.filter((s) => s.studentId === student.id);
  const myRecords = db.records.filter((r) => r.studentId === student.id);
  const myNotifications = db.notifications.filter(
    (n) => n.studentId === student.id
  );

  const cardClass = `rounded-2xl p-5 border shadow-sm ${
    darkMode
      ? "bg-[#0D281E] border-emerald-800/60"
      : "bg-white border-stone-200/80"
  }`;

  return (
    <div
      dir="rtl"
      className={`min-h-screen pb-14 ${
        darkMode
          ? "bg-[#071912] text-stone-100"
          : "bg-[#FAF9F6] text-stone-800"
      }`}
    >
      <header
        className={`sticky top-0 z-20 px-4 sm:px-6 py-4 border-b flex items-center justify-between gap-2 ${
          darkMode
            ? "bg-[#0D281E]/95 border-emerald-800/60"
            : "bg-white/95 border-stone-200"
        }`}
      >
        <div>
          <h1 className="font-bold text-base sm:text-lg text-emerald-900 dark:text-amber-400">
            رسالة القرآن — {isParent ? `ولي أمر: ${student.name}` : student.name}
          </h1>
          <p className="text-xs text-stone-500 font-mono">
            {student.email} ↔ {CENTER_EMAIL}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-emerald-950 text-xs cursor-pointer"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-2 rounded-xl bg-red-500/10 text-red-600 text-xs font-bold cursor-pointer"
          >
            خروج
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {!isParent && teacher?.zoomLink && (
          <div className={cardClass}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-base">
                  {teacher.liveSessionActive
                    ? "الحلقة بدأت الآن — انضم فوراً عبر Zoom"
                    : "دخول الحلقة عبر Zoom"}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  المعلم: {teacher.name} • {student.email} ↔ {CENTER_EMAIL}
                </p>
              </div>
              <a
                href={teacher.zoomLink}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm text-center"
              >
                هنا ابدأ الحلقة
              </a>
            </div>
          </div>
        )}

        <div className={cardClass}>
          <h3 className="font-bold text-base mb-3 text-emerald-900 dark:text-amber-400">
            الإشعارات وتذكير مواعيد الحلقات (قبل 10 دقائق)
          </h3>
          {myNotifications.length === 0 ? (
            <p className="text-sm text-stone-400">لا توجد إشعارات جديدة.</p>
          ) : (
            <div className="space-y-2">
              {myNotifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm"
                >
                  <div>{n.text}</div>
                  <div className="text-[11px] text-stone-500 mt-1">{n.date}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={cardClass}>
          <h3 className="font-bold text-base mb-3 text-emerald-900 dark:text-amber-400">
            الواجبات والمتابعة
          </h3>
          {myRecords.length === 0 ? (
            <p className="text-sm text-stone-400">لا توجد واجبات مسجلة بعد.</p>
          ) : (
            <div className="space-y-3">
              {myRecords.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl border border-stone-200 dark:border-emerald-800/60 space-y-1.5 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">الحالة: {r.status}</span>
                    <span className="text-xs text-stone-500">{r.date}</span>
                  </div>
                  {r.evaluation !== "-" && (
                    <div className="text-xs">التقييم: {r.evaluation}</div>
                  )}
                  {r.durationMinutes > 0 && (
                    <div className="text-xs">
                      مدة الدراسة: {r.durationMinutes} دقيقة
                    </div>
                  )}
                  {r.homework && (
                    <div className="pt-2 mt-2 border-t border-stone-100 dark:border-emerald-900/50 whitespace-pre-wrap">
                      الواجب: {r.homework}
                    </div>
                  )}
                  {r.note && (
                    <div className="text-xs text-stone-500">
                      ملاحظة: {r.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={cardClass}>
          <h3 className="font-bold text-base mb-3 text-emerald-900 dark:text-amber-400">
            مواعيد الحصص
          </h3>
          {mySessions.length === 0 ? (
            <p className="text-sm text-stone-400">لا توجد حصص مجدولة بعد.</p>
          ) : (
            <div className="space-y-2 text-sm">
              {mySessions.map((ses) => (
                <div
                  key={ses.id}
                  className="p-3 rounded-xl border border-stone-200 dark:border-emerald-800/60 flex items-center justify-between"
                >
                  <span className="font-bold">
                    {ses.dayName} ({ses.date}) — {ses.subject}
                  </span>
                  <span className="font-mono">
                    {ses.fromTime} - {ses.toTime}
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
