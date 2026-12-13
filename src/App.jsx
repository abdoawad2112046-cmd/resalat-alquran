import React, { useState, useEffect, useRef, useMemo } from "react";

const ADMIN_PASSWORD = "Risaltelquran###21112007";
const STORAGE_KEY = "resalat_quran_full_platform_v5";
const CENTER_NAME = "مركز رسالت القرآن";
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

function formatHoursAndMinutes(totalMinutes) {
  const safeMins = Math.max(0, Number(totalMinutes) || 0);
  const hours = Math.floor(safeMins / 60);
  const minutes = safeMins % 60;
  const decimalHours = (safeMins / 60).toFixed(1);
  if (hours === 0) return `${minutes} دقيقة (${decimalHours} ساعة)`;
  if (minutes === 0) return `${hours} ساعة`;
  return `${hours} ساعة و ${minutes} دقيقة (${decimalHours} س)`;
}

function CenterEmblem({ size = "md" }) {
  const dims = size === "lg" ? "h-14 w-14 text-2xl" : "h-11 w-11 text-xl";
  return (
    <div
      className={`relative flex ${dims} shrink-0 items-center justify-center rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-br from-[#06241B] via-[#0E4737] to-[#185E4A] text-[#F7D774] shadow-inner`}
      title={CENTER_NAME}
    >
      <span className="leading-none">۞</span>
      <span className="absolute -bottom-1 rounded-full border border-[#D4AF37] bg-[#0B3B2E] px-1.5 text-[9px] font-bold text-[#F7D774]">
        رسالت
      </span>
    </div>
  );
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

  // تطبيق تغيير فوري وحفظه محلياً وفي Supabase لمنع رجوع البيانات المحذوفة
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

  // سحب البيانات من Supabase عند الفتح وكل 15 ثانية (مع احترام التعديلات المحلية الحديثة)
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

  // مزامنة تلقائية لأي تحديث عبر setData المباشر
  useEffect(() => {
    if (isHydratingFromCloudRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, [data]);

  // تنبيه تلقائي قبل الحصة بـ 10 دقائق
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

  // إبقاء بيانات المعلم والطالب المسجلين محدثة أو تسجيل خروجهم تلقائياً إذا تم حذف حسابهم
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

  // حساب ساعات العمل لكل معلم وتحديد "المعلم الشائع" (الأعلى ساعات)
  const teachersWithHours = useMemo(() => {
    const stats = data.teachers.map((teacher) => {
      const teacherSessions = data.sessions.filter(
        (ses) => ses.teacherId === teacher.id && ses.status !== "ملغاة"
      );
      const totalMinutes = teacherSessions.reduce(
        (sum, ses) => sum + (Number(ses.duration) || 0),
        0
      );
      const studentsCount = data.students.filter((st) => st.teacherId === teacher.id).length;

      return {
        ...teacher,
        totalMinutes,
        totalHoursDecimal: Number((totalMinutes / 60).toFixed(2)),
        sessionsCount: teacherSessions.length,
        studentsCount,
      };
    });

    return stats.sort((a, b) => b.totalMinutes - a.totalMinutes);
  }, [data.teachers, data.sessions, data.students]);

  const popularTeacher = useMemo(() => {
    if (teachersWithHours.length === 0) return null;
    return teachersWithHours[0];
  }, [teachersWithHours]);

  // دخول الإدارة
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

  // إضافة وحذف معلم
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

  // إضافة وحذف طالب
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

  // دخول المعلم وإدارة الحصص والتقييمات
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

    showToast("تم جدولة الحصة وتحديث ساعات المعلم تلقائياً");
  };

  const handleToggleSessionCompleted = async (session) => {
    const nextStatus = session.status === "مكتملة" ? "مجدولة" : "مكتملة";
    await commitDataUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === session.id ? { ...s, status: nextStatus } : s
      ),
    }));
    showToast(`تم تحديث حالة الحصة إلى: ${nextStatus}`);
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

  // دخول الطالب عبر الكود من أي جهاز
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

  const currentLoggedTeacherStats = loggedTeacher
    ? teachersWithHours.find((t) => t.id === loggedTeacher.id)
    : null;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#FAF6EE] text-[#102E22] font-sans selection:bg-[#D4AF37]/30"
    >
      {/* شريط علوي بهوية رسالت القرآن */}
      <header className="sticky top-0 z-30 border-b-2 border-[#D4AF37]/60 bg-[#0B3B2E] text-[#FAF6EE] shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <CenterEmblem size="md" />
            <div>
              <h1 className="text-lg font-bold tracking-wide text-[#F7D774]">
                منصة {CENTER_NAME} التعليمية
              </h1>
              <p className="text-xs text-[#E8DFC8]">
                تحفيظ • تجويد • متابعة فورية عبر جميع الأجهزة ({CENTER_EMAIL})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#D4AF37]/60 bg-[#124E3D] px-3 py-1 text-xs font-semibold text-[#F7D774]">
              {syncStatus}
            </span>
          </div>
        </div>

        {/* أزرار البوابات */}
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

      {/* إشعار منبثق */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 rounded-xl border border-[#D4AF37] bg-[#0B3B2E] px-4 py-3 text-sm font-bold text-[#F7D774] shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* بوابة الطالب */}
        {role === "student" && (
          <section className="space-y-6">
            {!loggedStudent ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-3 border-b border-[#EFE6CE] pb-3">
                  <CenterEmblem size="md" />
                  <div>
                    <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الطالب بكوده الخاص</h2>
                    <p className="text-xs text-[#4C655A]">{CENTER_NAME}</p>
                  </div>
                </div>
                <p className="text-sm text-[#4A6358]">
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
                  <div className="flex items-center gap-3">
                    <CenterEmblem size="md" />
                    <div>
                      <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                        الكود: {loggedStudent.code}
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-[#0B3B2E]">
                        مرحباً يا {loggedStudent.name}
                      </h2>
                      <p className="text-sm text-[#4A6358]">البرنامج: {loggedStudent.plan}</p>
                    </div>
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

                {/* حصص زووم والتنبيهات */}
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

                {/* سجل التقييمات والمتابعة */}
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

        {/* بوابة المعلم */}
        {role === "teacher" && (
          <section className="space-y-6">
            {/* إظهار ساعات المعلمين وفوق بطاقة "المعلم الشائع" */}
            <div className="space-y-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6CE] pb-3">
                <div className="flex items-center gap-2.5">
                  <CenterEmblem size="md" />
                  <div>
                    <h2 className="text-lg font-bold text-[#0B3B2E]">
                      ساعات عمل المعلمين والمعلم الشائع
                    </h2>
                    <p className="text-xs text-[#4A6358]">
                      إجمالي الساعات المحتسبة لكل معلم حسب الحصص المسجلة في المنصة
                    </p>
                  </div>
                </div>
              </div>

              {/* بطاقة المعلم الشائع مع عرض ساعاته بوضوح */}
              {popularTeacher && (
                <div className="rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-l from-[#0B3B2E] to-[#135341] p-4 text-[#FAF6EE] shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="inline-block rounded-full bg-[#D4AF37] px-3 py-0.5 text-xs font-extrabold text-[#0B3B2E]">
                        ★ المعلم الشائع (الأعلى ساعات)
                      </span>
                      <h3 className="mt-2 text-xl font-bold text-[#F7D774]">
                        أستاذ {popularTeacher.name}
                      </h3>
                      <p className="text-xs text-[#E8DFC8]">
                        الكود: {popularTeacher.code} • عدد الحصص: {popularTeacher.sessionsCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#D4AF37]/50 bg-[#072920]/80 px-4 py-3 text-center">
                      <p className="text-[11px] text-[#E8DFC8]">إجمالي الساعات المنجزة</p>
                      <p className="mt-0.5 text-lg font-extrabold text-[#F7D774]">
                        {formatHoursAndMinutes(popularTeacher.totalMinutes)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* قائمة ساعات جميع المعلمين */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {teachersWithHours.length === 0 ? (
                  <p className="text-sm text-[#5C7268]">لا يوجد معلمون مسجلون حالياً.</p>
                ) : (
                  teachersWithHours.map((tch, idx) => (
                    <div
                      key={tch.id}
                      className="rounded-xl border border-[#E4DAC0] bg-[#FAF6EE] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0B3B2E]">
                          {idx === 0 ? "★ " : ""}
                          {tch.name}
                        </span>
                        <span className="rounded bg-[#0B3B2E] px-2 py-0.5 text-[11px] font-bold text-[#F7D774]">
                          {tch.code}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-extrabold text-[#8F6A0E]">
                        الساعات المنجزة: {formatHoursAndMinutes(tch.totalMinutes)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#4A6358]">
                        الحصص: {tch.sessionsCount} • الطلاب: {tch.studentsCount}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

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
                    <p className="text-sm text-[#4A6358]">
                      إجمالي ساعاتك:{" "}
                      <strong className="text-[#8F6A0E]">
                        {formatHoursAndMinutes(currentLoggedTeacherStats?.totalMinutes || 0)}
                      </strong>
                    </p>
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
                  {/* جدولة حصة جديدة */}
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

                  {/* تسجيل متابعة وتقييم */}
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

                {/* قائمة الحصص وزر بدء زووم */}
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
                            {ses.date} • {ses.time} • {ses.duration} دقيقة • الحالة: {ses.status}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSessionCompleted(ses)}
                            className="rounded-xl border border-[#0B3B2E]/30 bg-white px-3 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFE6CE]"
                          >
                            {ses.status === "مكتملة" ? "إلغاء الاكتمال" : "تحديد كمكتملة"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartZoomSession(ses)}
                            className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                          >
                            بدء الحصة عبر Zoom
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* لوحة الإدارة */}
        {role === "admin" && (
          <section className="space-y-6">
            {!adminUnlocked ? (
              <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-6 shadow-sm">
                <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الإدارة</h2>
                <p className="mt-1 text-sm text-[#4A6358]">
                  أدخل كلمة مرور الإدارة لإدارة المعلمين والطلاب وساعات العمل وحذف الحسابات
                  المنتهية.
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
                  <div className="flex items-center gap-3">
                    <CenterEmblem size="md" />
                    <div>
                      <h2 className="text-xl font-bold text-[#0B3B2E]">
                        لوحة إدارة {CENTER_NAME}
                      </h2>
                      <p className="text-sm text-[#4A6358]">
                        المعلمون: {data.teachers.length} • الطلاب: {data.students.length} • الحصص:{" "}
                        {data.sessions.length}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminUnlocked(false)}
                    className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E]"
                  >
                    قفل الإدارة
                  </button>
                </div>

                {/* تقرير ساعات عمل كل معلم في الإدارة */}
                <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9] p-5 shadow-sm">
                  <h3 className="text-lg font-bold text-[#0B3B2E]">
                    تقرير ساعات عمل المعلمين في المركز
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4A6358]">
                    يوضح إجمالي الساعات والدقائق لكل معلم بناءً على الحصص المسجلة.
                  </p>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-right text-sm">
                      <thead>
                        <tr className="border-b border-[#D4AF37]/40 bg-[#FAF6EE] text-[#0B3B2E]">
                          <th className="p-3 font-bold">المعلم</th>
                          <th className="p-3 font-bold">الكود</th>
                          <th className="p-3 font-bold">عدد الحصص</th>
                          <th className="p-3 font-bold">إجمالي الساعات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teachersWithHours.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-4 text-center text-[#5C7268]">
                              لا توجد بيانات ساعات لمعلمين حالياً.
                            </td>
                          </tr>
                        ) : (
                          teachersWithHours.map((tch) => (
                            <tr
                              key={tch.id}
                              className="border-b border-[#EFE6CE] hover:bg-[#FAF6EE]/60"
                            >
                              <td className="p-3 font-bold text-[#0B3B2E]">{tch.name}</td>
                              <td className="p-3 font-mono text-xs">{tch.code}</td>
                              <td className="p-3">{tch.sessionsCount} حصة</td>
                              <td className="p-3 font-extrabold text-[#8F6A0E]">
                                {formatHoursAndMinutes(tch.totalMinutes)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* إضافة معلم وطالب */}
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
                    {data.teachers.length > 0 && (
                      <select
                        value={studentForm.teacherId}
                        onChange={(e) =>
                          setStudentForm({ ...studentForm, teacherId: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                      >
                        <option value="">اختر المعلم المسؤول (اختياري)</option>
                        {data.teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.code})
                          </option>
                        ))}
                      </select>
                    )}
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

                {/* قوائم المعلمين والطلاب مع زر الحذف */}
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      قائمة المعلمين وأكوادهم وساعاتهم
                    </h3>
                    <div className="mt-3 space-y-2.5">
                      {teachersWithHours.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا يوجد معلمون مسجلون حالياً.</p>
                      ) : (
                        teachersWithHours.map((t) => (
                          <div
                            key={t.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] px-3.5 py-2.5 text-sm"
                          >
                            <div>
                              <p className="font-bold text-[#0B3B2E]">{t.name}</p>
                              <p className="text-xs text-[#8F6A0E]">
                                الساعات: {formatHoursAndMinutes(t.totalMinutes)}
                              </p>
                            </div>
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
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">قائمة الطلاب وأكوادهم</h3>
                    <div className="mt-3 space-y-2.5">
                      {data.students.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا يوجد طلاب مسجلون حالياً.</p>
                      ) : (
                        data.students.map((s) => (
                          <div
                            key={s.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] px-3.5 py-2.5 text-sm"
                          >
                            <div>
                              <p className="font-bold text-[#0B3B2E]">{s.name}</p>
                              <p className="text-xs text-[#4A6358]">{s.plan}</p>
                            </div>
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
                        ))
                      )}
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
