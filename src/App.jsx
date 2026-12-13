import React, { useState, useEffect, useRef } from "react";

const ADMIN_PASSWORD = "Risaltelquran###21112007";
const STORAGE_KEY = "resalat_quran_full_platform_v5";
const CENTER_NAME = "مركز رسالة القرآن";
const CENTER_EMAIL = "center@resalat-alquran.org";
const DEFAULT_ZOOM_URL = "https://zoom.us/j/8889990000";

const SUPABASE_URL = "https://lemwhzaewqrlzlhnamxc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_C55lFhd4-E6yN4XHNaSjrw_JnYM-87k";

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

function normalizePlatformData(raw) {
  if (!raw || typeof raw !== "object") return INITIAL_DATA;
  return {
    teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
    students: Array.isArray(raw.students) ? raw.students : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    records: Array.isArray(raw.records) ? raw.records : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
  };
}

async function fetchCloudState() {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/platform_state?id=eq.main&select=data`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const raw = rows?.[0]?.data;
    if (!raw || typeof raw !== "object") return null;
    return normalizePlatformData(raw);
  } catch {
    return null;
  }
}

async function saveCloudState(nextData) {
  try {
    const cleanData = normalizePlatformData(nextData);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/platform_state?id=eq.main`, {
      method: "PATCH",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ data: cleanData }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function loadLocalData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return INITIAL_DATA;
    return normalizePlatformData(JSON.parse(saved));
  } catch {
    return INITIAL_DATA;
  }
}

function generateCode(prefix) {
  const randomPart = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}-${randomPart}`;
}

function parseSessionDateTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const combined = new Date(`${dateStr}T${timeStr}:00`);
  return Number.isNaN(combined.getTime()) ? null : combined;
}

export default function App() {
  const [data, setData] = useState(() => loadLocalData());
  const [syncStatus, setSyncStatus] = useState("جاري المزامنة...");
  const [role, setRole] = useState("student"); // "student" | "teacher" | "admin"
  const [toast, setToast] = useState("");

  // بوابات الدخول
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [teacherCodeInput, setTeacherCodeInput] = useState("");
  const [loggedTeacher, setLoggedTeacher] = useState(null);

  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [loggedStudent, setLoggedStudent] = useState(null);

  // نماذج الإضافة
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    phone: "",
    specialty: "تحفيظ وتجويد",
    zoomUrl: DEFAULT_ZOOM_URL,
  });

  const [studentForm, setStudentForm] = useState({
    name: "",
    phone: "",
    teacherId: "",
    plan: "مراجعة وحفظ منتظم",
  });

  const [sessionForm, setSessionForm] = useState({
    title: "حلقة قرآن وتجويد",
    teacherId: "",
    studentId: "",
    date: new Date().toISOString().slice(0, 10),
    time: "18:00",
    duration: 45,
    zoomUrl: DEFAULT_ZOOM_URL,
  });

  const [recordForm, setRecordForm] = useState({
    studentId: "",
    sessionId: "",
    rating: "ممتاز",
    action: "حضور وتسميع",
    notes: "",
  });

  const sentTenMinRemindersRef = useRef(new Set());
  const isHydratingFromCloudRef = useRef(true);
  const lastLocalMutationAtRef = useRef(0);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 3500);
  };

  const commitDataUpdate = async (updaterFn, statusMessage = "جاري الحفظ أونلاين...") => {
    lastLocalMutationAtRef.current = Date.now();
    let computedNext = null;

    setData((prev) => {
      const next = normalizePlatformData(
        typeof updaterFn === "function" ? updaterFn(prev) : updaterFn
      );
      computedNext = next;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // تجاهل خطأ التخزين المحلي
      }
      return next;
    });

    if (computedNext) {
      setSyncStatus(statusMessage);
      const ok = await saveCloudState(computedNext);
      setSyncStatus(ok ? "محفوظ أونلاين" : "محفوظ محلياً");
    }
  };

  useEffect(() => {
    let mounted = true;

    const pullCloud = async (initial = false) => {
      if (!initial && Date.now() - lastLocalMutationAtRef.current < 4000) {
        return;
      }

      const cloudData = await fetchCloudState();
      if (!mounted) return;

      if (cloudData) {
        isHydratingFromCloudRef.current = true;
        setData(cloudData);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudData));
        } catch {
          // تجاهل أخطاء التخزين المحلي
        }
        setSyncStatus("محفوظ أونلاين");
        setTimeout(() => {
          if (mounted) isHydratingFromCloudRef.current = false;
        }, 120);
      } else if (initial) {
        isHydratingFromCloudRef.current = false;
        setSyncStatus("وضع محلي (تحقق من الاتصال)");
      }
    };

    pullCloud(true);
    const interval = setInterval(() => pullCloud(false), 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (isHydratingFromCloudRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, [data]);

  useEffect(() => {
    const checkReminders = () => {
      const now = Date.now();
      const newAlerts = [];

      data.sessions.forEach((session) => {
        if (session.status === "ملغاة") return;
        const start = parseSessionDateTime(session.date, session.time);
        if (!start) return;
        const diffMinutes = (start.getTime() - now) / (1000 * 60);
        const reminderKey = `${session.id}-10m`;

        if (
          diffMinutes > 0 &&
          diffMinutes <= 10 &&
          !sentTenMinRemindersRef.current.has(reminderKey)
        ) {
          sentTenMinRemindersRef.current.add(reminderKey);
          const student = data.students.find((s) => s.id === session.studentId);
          newAlerts.push({
            id: `notif-${Date.now()}-${session.id}`,
            createdAt: new Date().toLocaleTimeString("ar-EG", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            studentId: session.studentId,
            sessionId: session.id,
            title: `تذكير قبل الحصة بـ 10 دقائق: ${session.title}`,
            message: `تنبيه للطالب ${student?.name || "المشارك"}: تبدأ الحصة خلال ${Math.ceil(
              diffMinutes
            )} دقائق عبر زووم.`,
            zoomUrl: session.zoomUrl || DEFAULT_ZOOM_URL,
            read: false,
          });
        }
      });

      if (newAlerts.length > 0) {
        commitDataUpdate(
          (prev) => ({
            ...prev,
            notifications: [...newAlerts, ...prev.notifications],
          }),
          "إرسال تذكير الحصة..."
        );
        showToast("تم إرسال تذكير تلقائي قبل الحصة بـ 10 دقائق");
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, [data.sessions, data.students]);

  useEffect(() => {
    if (loggedTeacher) {
      const updated = data.teachers.find((t) => t.id === loggedTeacher.id);
      if (updated) {
        setLoggedTeacher(updated);
      } else if (!isHydratingFromCloudRef.current) {
        setLoggedTeacher(null);
      }
    }
    if (loggedStudent) {
      const updated = data.students.find((s) => s.id === loggedStudent.id);
      if (updated) {
        setLoggedStudent(updated);
      } else if (!isHydratingFromCloudRef.current) {
        setLoggedStudent(null);
      }
    }
  }, [data.teachers, data.students, loggedTeacher, loggedStudent]);

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassInput.trim() === ADMIN_PASSWORD) {
      setAdminUnlocked(true);
      setAdminPassInput("");
      showToast("مرحباً بك في لوحة إدارة مركز رسالت القرآن");
    } else {
      showToast("كلمة مرور الإدارة غير صحيحة");
    }
  };

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    if (!teacherForm.name.trim()) return showToast("يرجى إدخال اسم المعلم");
    const newTeacher = {
      id: `tch-${Date.now()}`,
      code: generateCode("TCH"),
      name: teacherForm.name.trim(),
      phone: teacherForm.phone.trim(),
      specialty: teacherForm.specialty.trim() || "تحفيظ وتجويد",
      zoomUrl: teacherForm.zoomUrl.trim() || DEFAULT_ZOOM_URL,
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));

    setTeacherForm({
      name: "",
      phone: "",
      specialty: "تحفيظ وتجويد",
      zoomUrl: DEFAULT_ZOOM_URL,
    });
    showToast(`تم إضافة المعلم بكود: ${newTeacher.code}`);
  };

  const handleDeleteTeacher = async (teacherId, teacherName) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف المعلم "${teacherName}" لأنه لم يعد يدرس في المركز؟`
    );
    if (!confirmed) return;

    await commitDataUpdate((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
      students: prev.students.map((s) =>
        s.teacherId === teacherId ? { ...s, teacherId: "" } : s
      ),
      sessions: prev.sessions.map((ses) =>
        ses.teacherId === teacherId ? { ...ses, teacherId: "" } : ses
      ),
    }));

    if (loggedTeacher?.id === teacherId) {
      setLoggedTeacher(null);
    }
    showToast(`تم حذف المعلم "${teacherName}" ومزامنة التغيير`);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return showToast("يرجى إدخال اسم الطالب");
    const newStudent = {
      id: `std-${Date.now()}`,
      code: generateCode("STD"),
      name: studentForm.name.trim(),
      phone: studentForm.phone.trim(),
      teacherId: studentForm.teacherId || data.teachers[0]?.id || "",
      plan: studentForm.plan.trim() || "مراجعة وحفظ منتظم",
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));

    setStudentForm({
      name: "",
      phone: "",
      teacherId: studentForm.teacherId,
      plan: "مراجعة وحفظ منتظم",
    });
    showToast(`تم إنشاء حساب الطالب بكود: ${newStudent.code}`);
  };

  const handleDeleteStudent = async (studentId, studentName) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الطالب "${studentName}" لانتهاء فترته في المركز؟ سيتم حذف حصصه وسجلاته وتنبيهاته.`
    );
    if (!confirmed) return;

    await commitDataUpdate((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      sessions: prev.sessions.filter((ses) => ses.studentId !== studentId),
      records: prev.records.filter((rec) => rec.studentId !== studentId),
      notifications: prev.notifications.filter((n) => n.studentId !== studentId),
    }));

    if (loggedStudent?.id === studentId) {
      setLoggedStudent(null);
      setStudentCodeInput("");
    }
    showToast(`تم حذف الطالب "${studentName}" ومزامنة التغيير`);
  };

  const handleTeacherLogin = async (e) => {
    e.preventDefault();
    const code = teacherCodeInput.trim().toUpperCase();
    const latest = (await fetchCloudState()) || data;
    setData(latest);
    const found = latest.teachers.find((t) => t.code.toUpperCase() === code);
    if (found) {
      setLoggedTeacher(found);
      setSessionForm((prev) => ({
        ...prev,
        teacherId: found.id,
        zoomUrl: found.zoomUrl || DEFAULT_ZOOM_URL,
      }));
      showToast(`أهلاً بك أستاذ ${found.name}`);
    } else {
      showToast("كود المعلم غير موجود، تأكد من الكود أو أعد المحاولة");
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    const activeTeacherId =
      loggedTeacher?.id || sessionForm.teacherId || data.teachers[0]?.id || "";
    const activeStudentId = sessionForm.studentId || data.students[0]?.id || "";
    const teacherObj = data.teachers.find((t) => t.id === activeTeacherId);

    const newSession = {
      id: `ses-${Date.now()}`,
      title: sessionForm.title.trim() || "حلقة قرآن وتجويد",
      teacherId: activeTeacherId,
      studentId: activeStudentId,
      date: sessionForm.date,
      time: sessionForm.time,
      duration: Number(sessionForm.duration) || 45,
      zoomUrl:
        sessionForm.zoomUrl.trim() || teacherObj?.zoomUrl || DEFAULT_ZOOM_URL,
      status: "مجدولة",
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));

    showToast("تم جدولة الحصة وربطها برابط زووم");
  };

  const handleStartZoomSession = async (session) => {
    const url = session.zoomUrl || DEFAULT_ZOOM_URL;
    await commitDataUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === session.id ? { ...s, status: "جارية الآن" } : s
      ),
      notifications: [
        {
          id: `notif-start-${Date.now()}`,
          createdAt: new Date().toLocaleTimeString("ar-EG", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          studentId: session.studentId,
          sessionId: session.id,
          title: `بدأت الحصة الآن: ${session.title}`,
          message: "المعلم فتح غرفة زووم، يمكنك الانضمام الآن.",
          zoomUrl: url,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("تم بدء الحصة وإرسال إشعار الانضمام");
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    const targetStudentId = recordForm.studentId || data.students[0]?.id || "";
    if (!targetStudentId) return showToast("اختر طالباً أولاً");

    const newRecord = {
      id: `rec-${Date.now()}`,
      studentId: targetStudentId,
      sessionId: recordForm.sessionId || "",
      rating: recordForm.rating,
      action: recordForm.action,
      notes: recordForm.notes.trim(),
      date: new Date().toLocaleDateString("ar-EG"),
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));

    setRecordForm((prev) => ({ ...prev, notes: "" }));
    showToast("تم تسجيل التقييم والمتابعة بنجاح");
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    const code = studentCodeInput.trim().toUpperCase();
    if (!code) return showToast("يرجى إدخال كود الطالب");

    setSyncStatus("جاري التحقق من الكود...");
    const latest = (await fetchCloudState()) || data;
    setData(latest);
    setSyncStatus("محفوظ أونلاين");

    const found = latest.students.find((s) => s.code.toUpperCase() === code);
    if (found) {
      setLoggedStudent(found);
      showToast(`مرحباً بك يا ${found.name}`);
    } else {
      showToast("الكود غير صحيح أو غير مسجل أو تم حذف الحساب");
    }
  };

  const studentSessions = loggedStudent
    ? data.sessions.filter((s) => s.studentId === loggedStudent.id || !s.studentId)
    : [];

  const studentRecords = loggedStudent
    ? data.records.filter((r) => r.studentId === loggedStudent.id)
    : [];

  const studentNotifications = loggedStudent
    ? data.notifications.filter((n) => n.studentId === loggedStudent.id || !n.studentId)
    : data.notifications;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#FAF6EE] text-[#102E22] font-sans selection:bg-[#D4AF37]/30"
    >
      <header className="sticky top-0 z-30 border-b-2 border-[#D4AF37]/60 bg-[#0B3B2E] text-[#FAF6EE] shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold tracking-wide text-[#F7D774]">
              منصة {CENTER_NAME} التعليمية
            </h1>
            <p className="text-xs text-[#E8DFC8]">
              تحفيظ • تجويد • متابعة فورية عبر جميع الأجهزة ({CENTER_EMAIL})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#D4AF37]/60 bg-[#124E3D] px-3 py-1 text-xs font-semibold text-[#F7D774]">
              {syncStatus}
            </span>
          </div>
        </div>

        <div className="border-t border-[#D4AF37]/25 bg-[#072920]">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                role === "student"
                  ? "bg-[#D4AF37] text-[#0B3B2E]"
                  : "text-[#FAF6EE] hover:bg-[#124E3D]"
              }`}
            >
              بوابة الطالب
            </button>
            <button
              type="button"
              onClick={() => setRole("teacher")}
              className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                role === "teacher"
                  ? "bg-[#D4AF37] text-[#0B3B2E]"
                  : "text-[#FAF6EE] hover:bg-[#124E3D]"
              }`}
            >
              بوابة المعلم
            </button>
            <button
              type="button"
              onClick={() => setRole("admin")}
              className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                role === "admin"
                  ? "bg-[#D4AF37] text-[#0B3B2E]"
                  : "text-[#FAF6EE] hover:bg-[#124E3D]"
              }`}
            >
              لوحة الإدارة
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 left-5 z-50 rounded-xl border border-[#D4AF37] bg-[#0B3B2E] px-4 py-3 text-sm font-bold text-[#F7D774] shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {role === "student" && (
          <section className="space-y-6">
            {!loggedStudent ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الطالب بكوده الخاص</h2>
                <p className="mt-1 text-sm text-[#4A6358]">
                  أدخل كود الطالب الذي استلمته من الإدارة لفتح حصصك ومتابعتك من أي جهاز.
                </p>

                <form onSubmit={handleStudentLogin} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-[#0B3B2E]">
                      كود الطالب
                    </label>
                    <input
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => setStudentCodeInput(e.target.value)}
                      placeholder="مثال: STD-12345"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-4 py-2.5 text-sm font-semibold uppercase focus:border-[#0B3B2E] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] transition hover:bg-[#124E3D]"
                  >
                    دخول إلى حسابي
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-5 shadow-sm">
                  <div>
                    <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                      الكود: {loggedStudent.code}
                    </span>
                    <h2 className="mt-1.5 text-xl font-bold text-[#0B3B2E]">
                      مرحباً يا {loggedStudent.name}
                    </h2>
                    <p className="text-sm text-[#4A6358]">البرنامج: {loggedStudent.plan}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoggedStudent(null);
                      setStudentCodeInput("");
                    }}
                    className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E] hover:bg-[#FAF6EE]"
                  >
                    تسجيل الخروج
                  </button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">حصصي ومواعيد زووم</h3>
                    <div className="mt-4 space-y-3">
                      {studentSessions.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا توجد حصص مجدولة حالياً.</p>
                      ) : (
                        studentSessions.map((ses) => (
                          <div
                            key={ses.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3.5"
                          >
                            <div>
                              <p className="font-bold text-[#0B3B2E]">{ses.title}</p>
                              <p className="text-xs text-[#4A6358]">
                                {ses.date} • الساعة {ses.time} • {ses.duration} دقيقة
                              </p>
                              <span className="mt-1 inline-block rounded bg-[#0B3B2E]/10 px-2 py-0.5 text-xs font-semibold text-[#0B3B2E]">
                                {ses.status}
                              </span>
                            </div>
                            <a
                              href={ses.zoomUrl || DEFAULT_ZOOM_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-xl bg-[#0B3B2E] px-3.5 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                            >
                              دخول زووم
                            </a>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      التنبيهات والتذكيرات (قبل الحصة بـ 10 دقائق)
                    </h3>
                    <div className="mt-4 space-y-3">
                      {studentNotifications.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا توجد تنبيهات جديدة.</p>
                      ) : (
                        studentNotifications.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl border border-[#D4AF37]/40 bg-[#FAF6EE] p-3.5"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-bold text-[#0B3B2E]">{n.title}</p>
                              <span className="text-xs text-[#5C7268]">{n.createdAt}</span>
                            </div>
                            <p className="mt-1 text-xs text-[#4A6358]">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                  <h3 className="text-lg font-bold text-[#0B3B2E]">سجل التسميع والمتابعة</h3>
                  <div className="mt-4 space-y-2.5">
                    {studentRecords.length === 0 ? (
                      <p className="text-sm text-[#5C7268]">لم يتم تسجيل تقييمات بعد.</p>
                    ) : (
                      studentRecords.map((rec) => (
                        <div
                          key={rec.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3 text-sm"
                        >
                          <div>
                            <span className="font-bold text-[#0B3B2E]">{rec.action}</span> •{" "}
                            <span className="font-semibold text-[#9A7415]">
                              التقدير: {rec.rating}
                            </span>
                            {rec.notes && <p className="mt-1 text-xs text-[#4A6358]">{rec.notes}</p>}
                          </div>
                          <span className="text-xs text-[#5C7268]">{rec.date}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {role === "teacher" && (
          <section className="space-y-6">
            {!loggedTeacher ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[#0B3B2E]">دخول المعلم</h2>
                <p className="mt-1 text-sm text-[#4A6358]">
                  أدخل كود المعلم لإدارة الحصص، فتح غرف زووم، وتسجيل تقييمات الطلاب.
                </p>
                <form onSubmit={handleTeacherLogin} className="mt-4 space-y-4">
                  <input
                    type="text"
                    value={teacherCodeInput}
                    onChange={(e) => setTeacherCodeInput(e.target.value)}
                    placeholder="مثال: TCH-12345"
                    className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-4 py-2.5 text-sm font-semibold uppercase focus:border-[#0B3B2E] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                  >
                    دخول بوابة المعلم
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-5 shadow-sm">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B3B2E]">
                      أهلاً أستاذ {loggedTeacher.name} ({loggedTeacher.code})
                    </h2>
                    <p className="text-sm text-[#4A6358]">التخصص: {loggedTeacher.specialty}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoggedTeacher(null)}
                    className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E]"
                  >
                    خروج
                  </button>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <form
                    onSubmit={handleCreateSession}
                    className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm"
                  >
                    <h3 className="text-lg font-bold text-[#0B3B2E]">جدولة حصة زووم جديدة</h3>
                    <input
                      type="text"
                      value={sessionForm.title}
                      onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })}
                      placeholder="عنوان الحلقة"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <select
                      value={sessionForm.studentId}
                      onChange={(e) => setSessionForm({ ...sessionForm, studentId: e.target.value })}
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    >
                      <option value="">جميع الطلاب / اختر طالباً</option>
                      {data.students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={sessionForm.date}
                        onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                        className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-sm"
                      />
                      <input
                        type="time"
                        value={sessionForm.time}
                        onChange={(e) => setSessionForm({ ...sessionForm, time: e.target.value })}
                        className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-sm"
                      />
                      <select
                        value={sessionForm.duration}
                        onChange={(e) =>
                          setSessionForm({ ...sessionForm, duration: Number(e.target.value) })
                        }
                        className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-sm"
                      >
                        {STUDY_DURATIONS.map((d) => (
                          <option key={d} value={d}>
                            {d} د
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="url"
                      value={sessionForm.zoomUrl}
                      onChange={(e) => setSessionForm({ ...sessionForm, zoomUrl: e.target.value })}
                      placeholder="رابط اجتماع Zoom"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      حفظ وجدولة الحصة
                    </button>
                  </form>

                  <form
                    onSubmit={handleAddRecord}
                    className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm"
                  >
                    <h3 className="text-lg font-bold text-[#0B3B2E]">تسجيل متابعة وتقييم طالب</h3>
                    <select
                      value={recordForm.studentId}
                      onChange={(e) => setRecordForm({ ...recordForm, studentId: e.target.value })}
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    >
                      <option value="">اختر الطالب</option>
                      {data.students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={recordForm.action}
                        onChange={(e) => setRecordForm({ ...recordForm, action: e.target.value })}
                        className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3 py-2 text-sm"
                      >
                        <option value="حضور وتسميع">حضور وتسميع</option>
                        {OTHER_ACTIONS.map((act) => (
                          <option key={act} value={act}>
                            {act}
                          </option>
                        ))}
                      </select>
                      <select
                        value={recordForm.rating}
                        onChange={(e) => setRecordForm({ ...recordForm, rating: e.target.value })}
                        className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3 py-2 text-sm"
                      >
                        {RATINGS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      value={recordForm.notes}
                      onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                      placeholder="ملاحظات الحفظ أو التجويد..."
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      إرسال التقييم للطالب
                    </button>
                  </form>
                </div>

                <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                  <h3 className="text-lg font-bold text-[#0B3B2E]">الحصص المجدولة</h3>
                  <div className="mt-4 space-y-3">
                    {data.sessions.map((ses) => (
                      <div
                        key={ses.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3.5"
                      >
                        <div>
                          <p className="font-bold text-[#0B3B2E]">{ses.title}</p>
                          <p className="text-xs text-[#4A6358]">
                            {ses.date} • {ses.time} • الحالة: {ses.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartZoomSession(ses)}
                          className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                        >
                          بدء الحصة عبر Zoom
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {role === "admin" && (
          <section className="space-y-6">
            {!adminUnlocked ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الإدارة</h2>
                <p className="mt-1 text-sm text-[#4A6358]">
                  أدخل كلمة مرور الإدارة لإضافة المعلمين والطلاب وتوليد الأكواد وحذف الحسابات.
                </p>
                <form onSubmit={handleAdminLogin} className="mt-4 space-y-4">
                  <input
                    type="password"
                    value={adminPassInput}
                    onChange={(e) => setAdminPassInput(e.target.value)}
                    placeholder="كلمة مرور الإدارة"
                    className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-4 py-2.5 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                  >
                    فتح لوحة الإدارة
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-5 shadow-sm">
                  <div>
                    <h2 className="text-xl font-bold text-[#0B3B2E]">
                      لوحة إدارة {CENTER_NAME}
                    </h2>
                    <p className="text-sm text-[#4A6358]">
                      المعلمون: {data.teachers.length} • الطلاب: {data.students.length} • الحصص:{" "}
                      {data.sessions.length}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminUnlocked(false)}
                    className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E]"
                  >
                    قفل الإدارة
                  </button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <form
                    onSubmit={handleAddTeacher}
                    className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm"
                  >
                    <h3 className="text-lg font-bold text-[#0B3B2E]">إضافة معلم جديد</h3>
                    <input
                      type="text"
                      value={teacherForm.name}
                      onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                      placeholder="اسم المعلم"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={teacherForm.phone}
                      onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                      placeholder="رقم الهاتف"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="url"
                      value={teacherForm.zoomUrl}
                      onChange={(e) => setTeacherForm({ ...teacherForm, zoomUrl: e.target.value })}
                      placeholder="رابط زووم الخاص بالمعلم"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      إضافة المعلم وتوليد كود
                    </button>
                  </form>

                  <form
                    onSubmit={handleAddStudent}
                    className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm"
                  >
                    <h3 className="text-lg font-bold text-[#0B3B2E]">إضافة طالب جديد</h3>
                    <input
                      type="text"
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      placeholder="اسم الطالب"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                      placeholder="رقم هاتف الطالب أو ولي الأمر"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={studentForm.plan}
                      onChange={(e) => setStudentForm({ ...studentForm, plan: e.target.value })}
                      placeholder="خطة الحفظ أو المراجعة"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      إضافة الطالب وتوليد كود
                    </button>
                  </form>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">قائمة المعلمين وأكوادهم</h3>
                    <div className="mt-3 space-y-2">
                      {data.teachers.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] px-3.5 py-2.5 text-sm"
                        >
                          <span className="font-semibold text-[#0B3B2E]">{t.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#0B3B2E] px-2.5 py-1 text-xs font-bold text-[#F7D774]">
                              {t.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(t.id, t.name)}
                              className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">قائمة الطلاب وأكوادهم</h3>
                    <div className="mt-3 space-y-2">
                      {data.students.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] px-3.5 py-2.5 text-sm"
                        >
                          <span className="font-semibold text-[#0B3B2E]">{s.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#0B3B2E] px-2.5 py-1 text-xs font-bold text-[#F7D774]">
                              {s.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s.id, s.name)}
                              className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
