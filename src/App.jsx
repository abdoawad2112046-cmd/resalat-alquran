import React, { useEffect, useState } from "react";

const ADMIN_PASSWORD = "Risaltelquran##@@21122007";
const STORAGE_KEY = "resalat_quran_full_system_v1";
const DEFAULT_ZOOM_URL = "https://zoom.us/join";
const DURATION_PRESETS = [30, 45, 60, 120];
const LESSON_STATUSES = [
  "حضر",
  "الطالب غائب",
  "اعتذار المعلم",
  "اعتذار الطالب",
];

const INITIAL_DATA = {
  teachers: [
    {
      id: "tch-1",
      name: "الشيخ محمود",
      email: "teacher@academy.com",
      phone: "01033334444",
      password: "123",
      hoursWorked: 12,
    },
  ],
  students: [
    {
      id: "stu-1",
      name: "يوسف أحمد",
      email: "student@academy.com",
      phone: "01011112222",
      password: "123",
      teacherId: "tch-1",
      parentEmail: "parent@academy.com",
      todayLessonTitle: "حلقة القرآن الكريم (حفظ + مراجعة)",
      todayLessonMinutesFromNow: 8,
      durationMinutes: 60,
      zoomUrl: DEFAULT_ZOOM_URL,
      status: "حضر",
      memorizationReport: "سورة الملك (1 - 15) — إتقان جيد",
      reviewReport: "جزء عم — مراجعة مستمرة",
      excellenceLevel: "متفوق",
    },
  ],
  parents: [
    {
      id: "par-1",
      name: "أحمد محمود",
      email: "parent@academy.com",
      phone: "01022223333",
      password: "123",
      childIds: ["stu-1"],
    },
  ],
  books: [
    {
      id: "bk-1",
      title: "تحفة الأطفال والغلمان في تجويد القرآن",
      notes: "مرجع أساسيات التجويد للحلقات",
    },
  ],
  homeworks: [
    {
      id: "hw-1",
      studentId: "stu-1",
      teacherId: "tch-1",
      title: "حفظ سورة الملك من الآية 16 إلى 22 + مراجعة سورة القلم",
      studentSubmission: "",
      updatedAt: "اليوم",
    },
  ],
  messages: [
    {
      id: "msg-1",
      studentId: "stu-1",
      teacherId: "tch-1",
      senderRole: "معلم",
      senderName: "الشيخ محمود",
      text: "أهلاً بك يا بني، إن كان لديك أي سؤال خارج وقت الحلقة فاكتب هنا.",
      time: "الآن",
    },
  ],
};

function buildZoomLink(baseUrl, teacher, student) {
  const clean = (baseUrl || "").trim() || DEFAULT_ZOOM_URL;
  const sep = clean.includes("?") ? "&" : "?";
  const params = new URLSearchParams();
  if (teacher?.email) params.set("teacher", teacher.email);
  if (student?.email) params.set("student", student.email);
  return `${clean}${sep}${params.toString()}`;
}

export default function App() {
  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.teachers)) {
          return {
            ...INITIAL_DATA,
            ...parsed,
          };
        }
      }
    } catch {
      // تجاهل خطأ القراءة
    }
    return INITIAL_DATA;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // تجاهل خطأ الحفظ
    }
  }, [db]);

  // الدخول
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // نافذة كلمة مرور الإدارة
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminPassError, setAdminPassError] = useState("");
  const [adminVerified, setAdminVerified] = useState(false);

  // تنقل الإدارة
  const [inspectedTeacherId, setInspectedTeacherId] = useState(
    INITIAL_DATA.teachers[0]?.id || ""
  );
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentEmail, setNewStudentEmail] = useState("");
  const [newStudentParentEmail, setNewStudentParentEmail] = useState("");
  const [newStudentTeacherId, setNewStudentTeacherId] = useState(
    INITIAL_DATA.teachers[0]?.id || ""
  );
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookNotes, setNewBookNotes] = useState("");

  // تنقل المعلم
  const [teacherSection, setTeacherSection] = useState("لوحة معلوماتي");
  const [newHwTitle, setNewHwTitle] = useState("");
  const [newHwStudentId, setNewHwStudentId] = useState(
    INITIAL_DATA.students[0]?.id || ""
  );

  // تنقل الطالب
  const [studentSection, setStudentSection] = useState("الرئيسية");
  const [submissionDrafts, setSubmissionDrafts] = useState({});
  const [chatInput, setChatInput] = useState("");

  // تنقل ولي الأمر
  const [selectedChildId, setSelectedChildId] = useState("");

  const [notice, setNotice] = useState("");

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  };

  const openAdminPrompt = () => {
    setAdminPassInput("");
    setAdminPassError("");
    setAdminModalOpen(true);
  };

  const handleAdminUnlock = (e) => {
    e.preventDefault();
    if (adminPassInput.trim() === ADMIN_PASSWORD) {
      setAdminPassError("");
      setAdminModalOpen(false);
      setAdminPassInput("");
      setAdminVerified(true);
      setCurrentUser({ id: "admin-1", role: "إدارة", name: "إدارة الأكاديمية" });
      return;
    }
    setAdminPassError("كلمة المرور غير صحيحة.");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const idClean = identifier.trim().toLowerCase();
    const passClean = password.trim();
    if (!idClean || !passClean) {
      setAuthError("أدخل البريد الإلكتروني أو رقم الهاتف وكلمة السر.");
      return;
    }

    const teacher = db.teachers.find(
      (t) =>
        (t.email.toLowerCase() === idClean || t.phone === idClean) &&
        t.password === passClean
    );
    if (teacher) {
      setAuthError("");
      setAdminVerified(false);
      setCurrentUser({ ...teacher, role: "معلم" });
      setTeacherSection("لوحة معلوماتي");
      return;
    }

    const student = db.students.find(
      (s) =>
        (s.email.toLowerCase() === idClean || s.phone === idClean) &&
        s.password === passClean
    );
    if (student) {
      setAuthError("");
      setAdminVerified(false);
      setCurrentUser({ ...student, role: "طالب" });
      setStudentSection("الرئيسية");
      return;
    }

    const parent = db.parents.find(
      (p) =>
        (p.email.toLowerCase() === idClean || p.phone === idClean) &&
        p.password === passClean
    );
    if (parent) {
      setAuthError("");
      setAdminVerified(false);
      setCurrentUser({ ...parent, role: "ولي أمر" });
      setSelectedChildId(parent.childIds?.[0] || "");
      return;
    }

    setAuthError("بيانات الدخول غير صحيحة.");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAdminVerified(false);
    setIdentifier("");
    setPassword("");
    setAuthError("");
  };

  // إجراءات الإدارة
  const handleAdminAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    const assignedTeacher = newStudentTeacherId || db.teachers[0]?.id || "";
    const created = {
      id: `stu-${Date.now()}`,
      name: newStudentName.trim(),
      email: newStudentEmail.trim() || `student${Date.now()}@academy.com`,
      phone: `011${Math.floor(10000000 + Math.random() * 89999999)}`,
      password: "123",
      teacherId: assignedTeacher,
      parentEmail: newStudentParentEmail.trim(),
      todayLessonTitle: "حلقة القرآن الكريم",
      todayLessonMinutesFromNow: 8,
      durationMinutes: 60,
      zoomUrl: DEFAULT_ZOOM_URL,
      status: "حضر",
      memorizationReport: "لم يُسجل بعد",
      reviewReport: "لم يُسجل بعد",
      excellenceLevel: "جيد",
    };

    setDb((prev) => ({
      ...prev,
      students: [...prev.students, created],
    }));
    setNewStudentName("");
    setNewStudentEmail("");
    setNewStudentParentEmail("");
    showNotice(`تمت إضافة الطالب ${created.name} وربطه بالمعلم`);
  };

  const handleReassignTeacher = (studentId, teacherId) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, teacherId } : s
      ),
    }));
    showNotice("تم تحديث المعلم المرتبط بالطالب");
  };

  const handleAddBook = (e) => {
    e.preventDefault();
    if (!newBookTitle.trim()) return;
    const bk = {
      id: `bk-${Date.now()}`,
      title: newBookTitle.trim(),
      notes: newBookNotes.trim(),
    };
    setDb((prev) => ({
      ...prev,
      books: [bk, ...prev.books],
    }));
    setNewBookTitle("");
    setNewBookNotes("");
    showNotice("تمت إضافة الكتاب وإتاحته لجميع المعلمين");
  };

  // إجراءات المعلم
  const handleTeacherDurationChange = (studentId, mins) => {
    const numMins = Math.max(1, Number(mins) || 60);
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, durationMinutes: numMins } : s
      ),
    }));
  };

  const handleTeacherStatusChange = (studentId, status) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, status } : s
      ),
    }));
    showNotice(`تم تحديث الحالة إلى: ${status}`);
  };

  const handleStartLessonToZoom = (teacher, student) => {
    const hoursAdded = Number(((student.durationMinutes || 60) / 60).toFixed(2));
    const url = buildZoomLink(student.zoomUrl, teacher, student);

    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacher.id
          ? {
              ...t,
              hoursWorked: Number(((t.hoursWorked || 0) + hoursAdded).toFixed(2)),
            }
          : t
      ),
    }));

    window.open(url, "_blank", "noopener,noreferrer");
    showNotice(`تم بدء الحلقة مع ${student.name} والانتقال إلى تطبيق Zoom`);
  };

  const handleStudentJoinZoom = (teacher, student) => {
    const url = buildZoomLink(student.zoomUrl, teacher, student);
    window.open(url, "_blank", "noopener,noreferrer");
    showNotice("جاري فتح الحلقة على تطبيق Zoom...");
  };

  const handleUpdateStudentReport = (studentId, field, value) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, [field]: value } : s
      ),
    }));
  };

  const handleTeacherSendHomework = (e, teacherId) => {
    e.preventDefault();
    if (!newHwTitle.trim()) return;
    const targetStudentId =
      newHwStudentId ||
      db.students.find((s) => s.teacherId === teacherId)?.id ||
      "";
    if (!targetStudentId) return;

    const item = {
      id: `hw-${Date.now()}`,
      studentId: targetStudentId,
      teacherId,
      title: newHwTitle.trim(),
      studentSubmission: "",
      updatedAt: "الآن",
    };

    setDb((prev) => ({
      ...prev,
      homeworks: [item, ...prev.homeworks],
    }));
    setNewHwTitle("");
    showNotice("تم إرسال الواجب إلى خانة واجباتي للطالب");
  };

  // إجراءات الطالب
  const handleStudentSubmitHomework = (hwId) => {
    const text = (submissionDrafts[hwId] || "").trim();
    if (!text) return;
    setDb((prev) => ({
      ...prev,
      homeworks: prev.homeworks.map((h) =>
        h.id === hwId
          ? { ...h, studentSubmission: text, updatedAt: "تم الإرسال" }
          : h
      ),
    }));
    setSubmissionDrafts((prev) => ({ ...prev, [hwId]: "" }));
    showNotice("تم إرسال الواجب إلى المعلم");
  };

  const handleSendChatMessage = (
    e,
    senderRole,
    senderName,
    studentId,
    teacherId
  ) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    const msg = {
      id: `msg-${Date.now()}`,
      studentId,
      teacherId,
      senderRole,
      senderName,
      text: clean,
      time: new Date().toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setDb((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
    }));
    setChatInput("");
  };

  // نافذة كلمة مرور الإدارة
  const adminModal = adminModalOpen ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div
        dir="rtl"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <h2 className="text-base font-extrabold text-[#0d3b2e]">
          دخول الإدارة
        </h2>
        <p className="mt-1 text-xs text-slate-500">أدخل كلمة مرور الإدارة</p>
        <form onSubmit={handleAdminUnlock} className="mt-4 space-y-3">
          <input
            type="password"
            value={adminPassInput}
            onChange={(e) => {
              setAdminPassInput(e.target.value);
              if (adminPassError) setAdminPassError("");
            }}
            placeholder="كلمة المرور"
            autoFocus
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          {adminPassError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {adminPassError}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#0d3b2e] py-2.5 text-xs font-bold text-white"
            >
              دخول
            </button>
            <button
              type="button"
              onClick={() => setAdminModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  ) : null;

  // شاشة الدخول
  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#f6f4ee] px-4 py-8 text-slate-900"
      >
        {adminModal}
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0d3b2e] text-xl font-bold text-amber-300">
              ۞
            </div>
            <h1 className="text-xl font-extrabold text-[#0d3b2e]">
              أكاديمية رسالة القرآن
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              تسجيل الدخول الموحد
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="البريد الإلكتروني أو رقم الهاتف"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة السر"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            {authError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0d3b2e] py-3 text-sm font-bold text-white hover:bg-[#144d3c]"
            >
              دخول
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs">
            <button
              type="button"
              onClick={() => {
                setCurrentUser({ ...db.teachers[0], role: "معلم" });
                setTeacherSection("لوحة معلوماتي");
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700"
            >
              دخول معلم
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentUser({ ...db.students[0], role: "طالب" });
                setStudentSection("الرئيسية");
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700"
            >
              دخول طالب
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentUser({ ...db.parents[0], role: "ولي أمر" });
                setSelectedChildId(db.parents[0]?.childIds?.[0] || "");
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700"
            >
              دخول ولي أمر
            </button>
            <button
              type="button"
              onClick={openAdminPrompt}
              className="rounded-lg bg-[#0d3b2e] px-3.5 py-1.5 font-extrabold text-amber-300"
            >
              إدارة
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = currentUser.role === "إدارة" && adminVerified;

  return (
    <div dir="rtl" className="min-h-screen bg-[#f6f4ee] text-slate-900">
      {adminModal}

      <header className="flex items-center justify-between bg-[#0d3b2e] px-4 py-3 text-white shadow-sm">
        <div>
          <p className="text-sm font-bold">أكاديمية رسالة القرآن</p>
          <p className="text-[11px] text-emerald-200">
            {currentUser.name} • {currentUser.role}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={openAdminPrompt}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-amber-300"
            >
              إدارة
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold"
          >
            خروج
          </button>
        </div>
      </header>

      {notice && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        {/* ==================== الإدارة ==================== */}
        {isAdmin && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h1 className="mb-3 text-lg font-extrabold text-[#0d3b2e]">
                المعلمون المسجلون وساعات عملهم
              </h1>
              <div className="space-y-2.5">
                {db.teachers.map((tch) => {
                  const tchStudents = db.students.filter(
                    (s) => s.teacherId === tch.id
                  );
                  return (
                    <div
                      key={tch.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:text-sm"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {tch.name}
                        </span>{" "}
                        <span className="text-slate-500">
                          ({tchStudents.length} طلاب)
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold text-[#0d3b2e]">
                          {tch.hoursWorked || 0} ساعة
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectedTeacherId(tch.id)}
                          className="rounded-lg bg-[#0d3b2e] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          دخول على المعلم
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* تفاصيل العلاقة بين المعلم وطلابه */}
            {(() => {
              const selectedTch =
                db.teachers.find((t) => t.id === inspectedTeacherId) ||
                db.teachers[0];
              if (!selectedTch) return null;
              const tchStudents = db.students.filter(
                (s) => s.teacherId === selectedTch.id
              );

              return (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                  <h2 className="text-base font-extrabold text-[#0d3b2e]">
                    تفاصيل المعلم: {selectedTch.name} — ساعات العمل:{" "}
                    {selectedTch.hoursWorked || 0} ساعة
                  </h2>
                  {tchStudents.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      لا يوجد طلاب مرتبطون بهذا المعلم حالياً.
                    </p>
                  ) : (
                    tchStudents.map((st) => (
                      <div
                        key={st.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:text-sm space-y-1"
                      >
                        <p className="font-bold text-slate-900">
                          الطالب: {st.name} • المدة: {st.durationMinutes} دقيقة
                          • الحالة: {st.status}
                        </p>
                        <p className="text-slate-600">
                          الحفظ: {st.memorizationReport} | المراجعة:{" "}
                          {st.reviewReport} | المستوى: {st.excellenceLevel}
                        </p>
                      </div>
                    ))
                  )}
                </section>
              );
            })()}

            {/* إضافة طالب للمعلم وتعديل المعلم */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-[#0d3b2e]">
                إضافة طالب للمعلم
              </h2>
              <form
                onSubmit={handleAdminAddStudent}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
              >
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="اسم الطالب"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
                <input
                  type="email"
                  value={newStudentEmail}
                  onChange={(e) => setNewStudentEmail(e.target.value)}
                  placeholder="إيميل الطالب"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
                <input
                  type="email"
                  value={newStudentParentEmail}
                  onChange={(e) => setNewStudentParentEmail(e.target.value)}
                  placeholder="إيميل ولي الأمر (اختياري)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
                <select
                  value={newStudentTeacherId}
                  onChange={(e) => setNewStudentTeacherId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2 lg:col-span-4">
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white sm:text-sm"
                  >
                    إضافة الطالب للمعلم
                  </button>
                </div>
              </form>

              <div className="space-y-2 pt-2">
                {db.students.map((st) => (
                  <div
                    key={st.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm"
                  >
                    <span className="font-bold">{st.name}</span>
                    <select
                      value={st.teacherId || ""}
                      onChange={(e) =>
                        handleReassignTeacher(st.id, e.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      {db.teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>

            {/* إضافة كتب للمعلمين */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-base font-extrabold text-[#0d3b2e]">
                إضافة كتب لجميع المعلمين
              </h2>
              <form
                onSubmit={handleAddBook}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                <input
                  type="text"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  placeholder="اسم الكتاب"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={newBookNotes}
                  onChange={(e) => setNewBookNotes(e.target.value)}
                  placeholder="وصف أو ملاحظة مختصرة"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0d3b2e] px-4 py-2 text-xs font-bold text-white sm:text-sm"
                >
                  إضافة كتاب
                </button>
              </form>
              <div className="space-y-2">
                {db.books.map((bk) => (
                  <div
                    key={bk.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs sm:text-sm"
                  >
                    <p className="font-bold">{bk.title}</p>
                    {bk.notes && <p className="text-slate-500">{bk.notes}</p>}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ==================== المعلم ==================== */}
        {currentUser.role === "معلم" && (
          <div className="space-y-5">
            {(() => {
              const teacher =
                db.teachers.find((t) => t.id === currentUser.id) || currentUser;
              const myStudents = db.students.filter(
                (s) => s.teacherId === teacher.id
              );

              return (
                <>
                  {/* عداد الساعات التي عملها المعلم في الأعلى */}
                  <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#0d3b2e] bg-white p-4 shadow-sm">
                    <div>
                      <p className="text-xs font-bold text-slate-500">
                        إجمالي ساعات العمل للمعلم
                      </p>
                      <p className="text-2xl font-extrabold text-[#0d3b2e]">
                        {teacher.hoursWorked || 0} ساعة
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "لوحة معلوماتي",
                        "التقارير",
                        "الكتب",
                        "حسابي",
                      ].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setTeacherSection(sec)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            teacherSection === sec
                              ? "bg-[#0d3b2e] text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {sec}
                        </button>
                      ))}
                    </div>
                  </section>

                  {teacherSection === "لوحة معلوماتي" && (
                    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h1 className="text-base font-extrabold text-[#0d3b2e]">
                        لوحة معلوماتي — طلابي وحلقاتي
                      </h1>

                      {myStudents.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          لا يوجد طلاب مضافون لك بعد.
                        </p>
                      ) : (
                        myStudents.map((st) => (
                          <div
                            key={st.id}
                            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-extrabold text-slate-900">
                                {st.name}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  handleStartLessonToZoom(teacher, st)
                                }
                                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                              >
                                بدء الحلقة (Zoom)
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-xs font-bold text-slate-700">
                                  مدة الحصة (بالدقائق)
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                  {DURATION_PRESETS.map((mins) => (
                                    <button
                                      key={mins}
                                      type="button"
                                      onClick={() =>
                                        handleTeacherDurationChange(
                                          st.id,
                                          mins
                                        )
                                      }
                                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                                        st.durationMinutes === mins
                                          ? "bg-[#0d3b2e] text-white"
                                          : "border border-slate-300 bg-white text-slate-700"
                                      }`}
                                    >
                                      {mins} د
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-bold text-slate-700">
                                  الحالة / التفاصيل
                                </label>
                                <div className="flex flex-wrap gap-1.5">
                                  {LESSON_STATUSES.map((stt) => (
                                    <button
                                      key={stt}
                                      type="button"
                                      onClick={() =>
                                        handleTeacherStatusChange(st.id, stt)
                                      }
                                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                                        st.status === stt
                                          ? "bg-amber-600 text-white"
                                          : "border border-slate-300 bg-white text-slate-700"
                                      }`}
                                    >
                                      {stt}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}

                      {/* إرسال واجب للطالب */}
                      <form
                        onSubmit={(e) =>
                          handleTeacherSendHomework(e, teacher.id)
                        }
                        className="space-y-2.5 border-t border-slate-200 pt-4"
                      >
                        <p className="text-xs font-extrabold text-[#0d3b2e]">
                          إرسال واجب للطالب
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <select
                            value={newHwStudentId || myStudents[0]?.id || ""}
                            onChange={(e) => setNewHwStudentId(e.target.value)}
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                          >
                            {myStudents.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={newHwTitle}
                            onChange={(e) => setNewHwTitle(e.target.value)}
                            placeholder="اكتب الواجب المطلوب..."
                            className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2 sm:text-sm"
                          />
                        </div>
                        <button
                          type="submit"
                          className="rounded-xl bg-[#0d3b2e] px-4 py-2 text-xs font-bold text-white"
                        >
                          إرسال الواجب
                        </button>
                      </form>
                    </section>
                  )}

                  {teacherSection === "التقارير" && (
                    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-base font-extrabold text-[#0d3b2e]">
                        التقارير — حفظ ومراجعة الطلاب
                      </h2>
                      {myStudents.map((st) => (
                        <div
                          key={st.id}
                          className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
                        >
                          <div>
                            <label className="mb-1 block text-xs font-bold">
                              الحفظ ({st.name})
                            </label>
                            <input
                              type="text"
                              value={st.memorizationReport || ""}
                              onChange={(e) =>
                                handleUpdateStudentReport(
                                  st.id,
                                  "memorizationReport",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold">
                              المراجعة
                            </label>
                            <input
                              type="text"
                              value={st.reviewReport || ""}
                              onChange={(e) =>
                                handleUpdateStudentReport(
                                  st.id,
                                  "reviewReport",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold">
                              مستوى التفوق
                            </label>
                            <input
                              type="text"
                              value={st.excellenceLevel || ""}
                              onChange={(e) =>
                                handleUpdateStudentReport(
                                  st.id,
                                  "excellenceLevel",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {teacherSection === "الكتب" && (
                    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-base font-extrabold text-[#0d3b2e]">
                        الكتب المتاحة للمعلمين
                      </h2>
                      {db.books.map((bk) => (
                        <div
                          key={bk.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm"
                        >
                          <p className="font-bold text-slate-900">{bk.title}</p>
                          {bk.notes && (
                            <p className="mt-1 text-slate-600">{bk.notes}</p>
                          )}
                        </div>
                      ))}
                    </section>
                  )}

                  {teacherSection === "حسابي" && (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2 text-sm">
                      <h2 className="text-base font-extrabold text-[#0d3b2e]">
                        حسابي
                      </h2>
                      <p>الاسم: {teacher.name}</p>
                      <p>البريد الإلكتروني: {teacher.email}</p>
                      <p>إجمالي الساعات: {teacher.hoursWorked || 0} ساعة</p>
                    </section>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* ==================== الطالب ==================== */}
        {currentUser.role === "طالب" && (
          <div className="space-y-5">
            {(() => {
              const student =
                db.students.find((s) => s.id === currentUser.id) || currentUser;
              const myTeacher = db.teachers.find(
                (t) => t.id === student.teacherId
              );
              const myHomeworks = db.homeworks.filter(
                (h) => h.studentId === student.id
              );
              const myChats = db.messages.filter(
                (m) => m.studentId === student.id
              );

              return (
                <>
                  <div className="flex flex-wrap gap-2">
                    {["الرئيسية", "واجباتي", "محادثة المعلم"].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setStudentSection(sec)}
                        className={`rounded-xl px-4 py-2 text-xs font-bold ${
                          studentSection === sec
                            ? "bg-[#0d3b2e] text-white"
                            : "bg-white text-slate-700 border border-slate-200"
                        }`}
                      >
                        {sec}
                      </button>
                    ))}
                  </div>

                  {studentSection === "الرئيسية" && (
                    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                        تذكير: يتبقى {student.todayLessonMinutesFromNow || 10}{" "}
                        دقائق على موعد الحلقة اليوم (تنبيه قبل الحلقة بـ 10
                        دقائق).
                      </div>

                      <h1 className="text-lg font-extrabold text-[#0d3b2e]">
                        مرحباً {student.name}
                      </h1>
                      <p className="text-sm text-slate-700">
                        المعلم الخاص بك:{" "}
                        <span className="font-bold">
                          {myTeacher?.name || "لم يتم التحديد"}
                        </span>
                      </p>
                      <p className="text-sm text-slate-700">
                        حلقة اليوم:{" "}
                        <span className="font-bold">
                          {student.todayLessonTitle || "حلقة القرآن"}
                        </span>{" "}
                        ({student.durationMinutes || 60} دقيقة)
                      </p>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleStudentJoinZoom(myTeacher, student)
                          }
                          className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
                        >
                          بدء الحلقة (Zoom)
                        </button>
                      </div>
                    </section>
                  )}

                  {studentSection === "واجباتي" && (
                    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-base font-extrabold text-[#0d3b2e]">
                        واجباتي
                      </h2>
                      {myHomeworks.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          لا توجد واجبات حالياً.
                        </p>
                      ) : (
                        myHomeworks.map((hw) => (
                          <div
                            key={hw.id}
                            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm"
                          >
                            <p className="font-bold text-slate-900">
                              الواجب: {hw.title}
                            </p>
                            {hw.studentSubmission && (
                              <p className="rounded-lg bg-emerald-50 p-2 text-emerald-900">
                                إرسالك للمعلم: {hw.studentSubmission}
                              </p>
                            )}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={submissionDrafts[hw.id] || ""}
                                onChange={(e) =>
                                  setSubmissionDrafts((prev) => ({
                                    ...prev,
                                    [hw.id]: e.target.value,
                                  }))
                                }
                                placeholder="اكتب الواجب لإرساله للمعلم..."
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleStudentSubmitHomework(hw.id)
                                }
                                className="rounded-xl bg-[#0d3b2e] px-4 py-2 text-xs font-bold text-white"
                              >
                                إرسال للمعلم
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </section>
                  )}

                  {studentSection === "محادثة المعلم" && (
                    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-base font-extrabold text-[#0d3b2e]">
                        التواصل مع المعلم ({myTeacher?.name || "المعلم"}) خارج
                        الحصة
                      </h2>

                      <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3">
                        {myChats.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-lg bg-white p-2.5 text-xs shadow-sm sm:text-sm"
                          >
                            <span className="font-bold text-[#0d3b2e]">
                              {m.senderName}:
                            </span>{" "}
                            <span>{m.text}</span>
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) =>
                          handleSendChatMessage(
                            e,
                            "طالب",
                            student.name,
                            student.id,
                            student.teacherId
                          )
                        }
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="اسأل معلمك عن أي شيء..."
                          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                        >
                          إرسال
                        </button>
                      </form>
                    </section>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* ==================== ولي الأمر ==================== */}
        {currentUser.role === "ولي أمر" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-extrabold text-[#0d3b2e]">
              متابعة الأبناء والتقارير
            </h1>

            {(() => {
              const myChildren = db.students.filter((s) =>
                (currentUser.childIds || []).includes(s.id)
              );
              const activeChild =
                myChildren.find((c) => c.id === selectedChildId) ||
                myChildren[0];
              const childTeacher = db.teachers.find(
                (t) => t.id === activeChild?.teacherId
              );

              if (!activeChild) {
                return (
                  <p className="text-xs text-slate-500">
                    لا يوجد أبناء مرتبطون بهذا الحساب.
                  </p>
                );
              }

              return (
                <>
                  <div className="flex flex-wrap gap-2">
                    {myChildren.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChildId(ch.id)}
                        className={`rounded-xl px-4 py-2 text-xs font-bold ${
                          activeChild.id === ch.id
                            ? "bg-[#0d3b2e] text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {ch.name}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm">
                    <p className="font-bold text-slate-900">
                      الابن: {activeChild.name} • المعلم:{" "}
                      {childTeacher?.name || "-"}
                    </p>
                    <p>الحالة: {activeChild.status}</p>
                    <p>الحفظ: {activeChild.memorizationReport}</p>
                    <p>المراجعة: {activeChild.reviewReport}</p>
                    <p>مدى التفوق: {activeChild.excellenceLevel}</p>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </main>
    </div>
  );
}
