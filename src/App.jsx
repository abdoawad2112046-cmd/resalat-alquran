import React, { useState, useEffect, useRef, useMemo } from "react";

const ADMIN_PASSWORD = "Risaltelquran###21112007";
const STORAGE_KEY = "resalat_quran_full_platform_v5";
const CENTER_NAME = "مركز رسالت القرآن";
const CENTER_EMAIL = "center@resalat-alquran.org";
const DEFAULT_ZOOM_URL = "https://zoom.us/j/8889990000";
const CENTER_LOGO_SRC = "/logo.png";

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

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentMonthPrefix() {
  return getTodayIsoDate().slice(0, 7);
}

function isDateInCurrentMonth(dateStr) {
  if (!dateStr) return false;
  const monthPrefix = getCurrentMonthPrefix();
  if (String(dateStr).startsWith(monthPrefix)) return true;

  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return (
      parsed.getFullYear() === now.getFullYear() &&
      parsed.getMonth() === now.getMonth()
    );
  }

  const normalized = String(dateStr).replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );
  const parts = normalized.split(/[/-]/);
  if (parts.length === 3) {
    const now = new Date();
    const currentYear = String(now.getFullYear());
    const currentMonth = String(now.getMonth() + 1);
    return (
      parts.includes(currentYear) &&
      (parts.includes(currentMonth) || parts.includes(currentMonth.padStart(2, "0")))
    );
  }

  return false;
}

function isDateToday(dateStr) {
  if (!dateStr) return false;
  const todayIso = getTodayIsoDate();
  if (String(dateStr).startsWith(todayIso)) return true;

  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return (
      parsed.getFullYear() === now.getFullYear() &&
      parsed.getMonth() === now.getMonth() &&
      parsed.getDate() === now.getDate()
    );
  }

  const todayAr = new Date().toLocaleDateString("ar-EG");
  const todayEn = new Date().toLocaleDateString("en-GB");
  return String(dateStr).trim() === todayAr || String(dateStr).trim() === todayEn;
}

function formatDurationText(totalMinutes) {
  const safeMins = Math.max(0, Number(totalMinutes) || 0);
  const hours = Math.floor(safeMins / 60);
  const minutes = safeMins % 60;
  const decimalHours = (safeMins / 60).toFixed(1);
  if (hours === 0) return `${minutes} دقيقة (${decimalHours} ساعة)`;
  if (minutes === 0) return `${hours} ساعة`;
  return `${hours} ساعة و ${minutes} دقيقة (${decimalHours} س)`;
}

function isAttendanceRecord(actionStr) {
  const act = String(actionStr || "").trim();
  if (!act) return false;
  if (act.includes("غياب") || act.includes("ملغي") || act.includes("اعتذار")) {
    return false;
  }
  return act.includes("حضور") || act.includes("تسميع");
}

export default function App() {
  const [data, setData] = useState(() => loadLocalData());
  const [syncStatus, setSyncStatus] = useState("جاري المزامنة...");
  const [role, setRole] = useState("student"); // "student" | "parent" | "teacher" | "admin"
  const [showSplash, setShowSplash] = useState(true);
  const [logoAvailable, setLogoAvailable] = useState(false);
  const [toast, setToast] = useState("");

  // فحص وجود صورة شعار المركز في public/logo.png
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogoAvailable(true);
    img.onerror = () => setLogoAvailable(false);
    img.src = CENTER_LOGO_SRC;
  }, []);

  // إخفاء الشاشة الافتتاحية الإيمانية تلقائياً بعد 3.5 ثانية مع إمكانية الدخول الفوري
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 3500);
    return () => clearTimeout(t);
  }, []);

  // بوابات الدخول
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [teacherCodeInput, setTeacherCodeInput] = useState("");
  const [loggedTeacher, setLoggedTeacher] = useState(null);

  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [loggedStudent, setLoggedStudent] = useState(null);

  const [parentCodeInput, setParentCodeInput] = useState("");
  const [linkedStudentForParent, setLinkedStudentForParent] = useState(null);

  // نماذج الإضافة (إضافة الطالب تستخدم إيميل الطالب بدل أرقام الهواتف)
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    phone: "",
    specialty: "تحفيظ وتجويد",
    zoomUrl: DEFAULT_ZOOM_URL,
  });

  const [studentForm, setStudentForm] = useState({
    name: "",
    email: "",
    teacherId: "",
    plan: "مراجعة وحفظ منتظم",
  });

  const [sessionForm, setSessionForm] = useState({
    title: "حلقة قرآن وتجويد",
    teacherId: "",
    studentId: "",
    date: getTodayIsoDate(),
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
    if (linkedStudentForParent) {
      const updated = data.students.find((s) => s.id === linkedStudentForParent.id);
      if (updated) {
        setLinkedStudentForParent(updated);
      } else if (!isHydratingFromCloudRef.current) {
        setLinkedStudentForParent(null);
      }
    }
  }, [
    data.teachers,
    data.students,
    loggedTeacher,
    loggedStudent,
    linkedStudentForParent,
  ]);

  // حساب رابط الحلقة الموحد للمعلم والطالب
  const resolveSessionZoomUrl = (session) => {
    if (session?.zoomUrl && session.zoomUrl.trim()) {
      return session.zoomUrl.trim();
    }
    const teacher = data.teachers.find((t) => t.id === session?.teacherId);
    if (teacher?.zoomUrl && teacher.zoomUrl.trim()) {
      return teacher.zoomUrl.trim();
    }
    return DEFAULT_ZOOM_URL;
  };

  // تفاصيل كل معلم في لوحة الإدارة
  const detailedTeachers = useMemo(() => {
    return data.teachers.map((teacher) => {
      const teacherSessions = data.sessions.filter(
        (ses) => ses.teacherId === teacher.id && ses.status !== "ملغاة"
      );
      const monthSessions = teacherSessions.filter((ses) =>
        isDateInCurrentMonth(ses.date)
      );
      const monthMinutes = monthSessions.reduce(
        (sum, ses) => sum + (Number(ses.duration) || 0),
        0
      );

      const assignedStudents = data.students.filter(
        (st) => st.teacherId === teacher.id
      );
      const assignedStudentIds = new Set(assignedStudents.map((st) => st.id));
      const teacherSessionIds = new Set(
        data.sessions.filter((s) => s.teacherId === teacher.id).map((s) => s.id)
      );

      const teacherRecords = data.records.filter(
        (rec) =>
          assignedStudentIds.has(rec.studentId) ||
          (rec.sessionId && teacherSessionIds.has(rec.sessionId))
      );

      return {
        ...teacher,
        monthMinutes,
        monthSessionsCount: monthSessions.length,
        totalSessionsCount: teacherSessions.length,
        assignedStudents,
        teacherSessions,
        teacherRecords,
      };
    });
  }, [data.teachers, data.sessions, data.students, data.records]);

  // تفاصيل كل طالب في لوحة الإدارة
  const detailedStudents = useMemo(() => {
    return data.students.map((student) => {
      const primaryTeacher = data.teachers.find((t) => t.id === student.teacherId);

      const studentAttendanceRecords = data.records.filter(
        (rec) => rec.studentId === student.id && isAttendanceRecord(rec.action)
      );

      const studentSessions = data.sessions.filter(
        (ses) => ses.studentId === student.id && ses.status !== "ملغاة"
      );

      const todayAttendanceCount =
        studentAttendanceRecords.filter((rec) => isDateToday(rec.date)).length > 0
          ? studentAttendanceRecords.filter((rec) => isDateToday(rec.date)).length
          : studentSessions.filter(
              (ses) => isDateToday(ses.date) && ses.status === "مكتملة"
            ).length;

      const monthAttendanceCount =
        studentAttendanceRecords.filter((rec) => isDateInCurrentMonth(rec.date))
          .length > 0
          ? studentAttendanceRecords.filter((rec) => isDateInCurrentMonth(rec.date))
              .length
          : studentSessions.filter(
              (ses) => isDateInCurrentMonth(ses.date) && ses.status === "مكتملة"
            ).length;

      const teacherNamesSet = new Set();
      if (primaryTeacher?.name) teacherNamesSet.add(primaryTeacher.name);
      studentSessions.forEach((ses) => {
        const sesTeacher = data.teachers.find((t) => t.id === ses.teacherId);
        if (sesTeacher?.name) teacherNamesSet.add(sesTeacher.name);
      });

      const teachersList = Array.from(teacherNamesSet);
      const teacherLabel =
        teachersList.length > 0 ? teachersList.join(" ، ") : "غير محدد بعد";

      const studentAllRecords = data.records.filter((r) => r.studentId === student.id);

      return {
        ...student,
        primaryTeacher,
        teacherLabel,
        todayAttendanceCount,
        monthAttendanceCount,
        studentSessions,
        studentAllRecords,
      };
    });
  }, [data.students, data.teachers, data.sessions, data.records]);

  const activeTeacherDetail = useMemo(() => {
    if (!selectedTeacherId) return null;
    return detailedTeachers.find((t) => t.id === selectedTeacherId) || null;
  }, [detailedTeachers, selectedTeacherId]);

  const activeStudentDetail = useMemo(() => {
    if (!selectedStudentId) return null;
    return detailedStudents.find((s) => s.id === selectedStudentId) || null;
  }, [detailedStudents, selectedStudentId]);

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

    if (selectedTeacherId === teacherId) setSelectedTeacherId("");
    if (loggedTeacher?.id === teacherId) setLoggedTeacher(null);
    showToast(`تم حذف المعلم "${teacherName}" ومزامنة التغيير`);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return showToast("يرجى إدخال اسم الطالب");
    const newStudent = {
      id: `std-${Date.now()}`,
      code: generateCode("STD"),
      name: studentForm.name.trim(),
      email: studentForm.email.trim(),
      teacherId: studentForm.teacherId || data.teachers[0]?.id || "",
      plan: studentForm.plan.trim() || "مراجعة وحفظ منتظم",
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));

    setStudentForm({
      name: "",
      email: "",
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

    if (selectedStudentId === studentId) setSelectedStudentId("");
    if (loggedStudent?.id === studentId) {
      setLoggedStudent(null);
      setStudentCodeInput("");
    }
    if (linkedStudentForParent?.id === studentId) {
      setLinkedStudentForParent(null);
      setParentCodeInput("");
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

  // المعلم يضغط "بدء الحصة الآن" فيفتح Zoom ويحدّث حالة الحلقة للطالب
  const handleTeacherStartSessionNow = async (session) => {
    const url = resolveSessionZoomUrl(session);
    await commitDataUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === session.id ? { ...s, status: "جارية الآن", zoomUrl: url } : s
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
          message: "المعلم بدأ الحصة الآن على زووم، اضغط بدء الحصة الآن للدخول معه.",
          zoomUrl: url,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("تم بدء الحصة وفتح زووم للطالب والمعلم");
  };

  // الطالب أو ولي الأمر يضغط "بدء الحصة الآن" فيدخل على نفس حلقة Zoom التي عند المعلم
  const handleStudentJoinSessionNow = (session) => {
    const url = resolveSessionZoomUrl(session);
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("جاري الدخول إلى نفس حلقة الزووم الخاصة بالمعلم");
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
      date: getTodayIsoDate(),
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

  const handleParentLogin = async (e) => {
    e.preventDefault();
    const code = parentCodeInput.trim().toUpperCase();
    if (!code) return showToast("يرجى إدخال كود المتابعة المرسل من الإدارة");

    setSyncStatus("جاري التحقق من الكود...");
    const latest = (await fetchCloudState()) || data;
    setData(latest);
    setSyncStatus("محفوظ أونلاين");

    const found = latest.students.find(
      (s) =>
        s.code.toUpperCase() === code ||
        (s.parentCode && s.parentCode.toUpperCase() === code)
    );
    if (found) {
      setLinkedStudentForParent(found);
      showToast(`تم فتح متابعة الطالب: ${found.name}`);
    } else {
      showToast("الكود غير صحيح أو غير مسجل");
    }
  };

  const activeStudentObj = loggedStudent || linkedStudentForParent;

  const studentSessions = activeStudentObj
    ? data.sessions.filter(
        (s) =>
          s.studentId === activeStudentObj.id ||
          (!s.studentId && (!activeStudentObj.teacherId || s.teacherId === activeStudentObj.teacherId))
      )
    : [];

  const studentRecords = activeStudentObj
    ? data.records.filter((r) => r.studentId === activeStudentObj.id)
    : [];

  const studentNotifications = activeStudentObj
    ? data.notifications.filter(
        (n) => n.studentId === activeStudentObj.id || !n.studentId
      )
    : data.notifications;

  return (
    <div
      dir="rtl"
      className="relative min-h-screen bg-[#FAF6EE] text-[#102E22] font-sans selection:bg-[#D4AF37]/30"
    >
      {/* شعار المركز في الخلفية (يظهر تلقائياً عند وجود /logo.png) */}
      {logoAvailable && (
        <div
          aria-hidden="true"
          style={{ backgroundImage: `url(${CENTER_LOGO_SRC})` }}
          className="pointer-events-none fixed inset-0 z-0 bg-center bg-no-repeat bg-[length:280px_280px] md:bg-[length:380px_380px] opacity-[0.09]"
        />
      )}

      {/* شاشة افتتاحية إيمانية أول ما يضغط على اللينك */}
      {showSplash && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B3B2E] px-6 text-center text-[#FAF6EE]">
          {logoAvailable && (
            <img
              src={CENTER_LOGO_SRC}
              alt={CENTER_NAME}
              className="mb-5 h-24 w-24 object-contain drop-shadow"
            />
          )}
          <p className="text-2xl font-extrabold leading-relaxed text-[#F7D774] md:text-3xl">
            ﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾
          </p>
          <p className="mt-4 max-w-xl text-lg font-bold leading-relaxed text-[#FAF6EE] md:text-xl">
            اللهم اجعل القرآن ربيع قلبي وجلاء همي وحزني
          </p>
          <p className="mt-2 text-xs text-[#E8DFC8]">{CENTER_NAME}</p>
          <button
            type="button"
            onClick={() => setShowSplash(false)}
            className="mt-7 rounded-xl border border-[#D4AF37] bg-[#124E3D] px-6 py-2.5 text-sm font-bold text-[#F7D774] transition hover:bg-[#D4AF37] hover:text-[#0B3B2E]"
          >
            متابعة إلى المنصة
          </button>
        </div>
      )}

      <div className="relative z-10">
        <header className="sticky top-0 z-30 border-b-2 border-[#D4AF37]/60 bg-[#0B3B2E] text-[#FAF6EE] shadow-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              {logoAvailable && (
                <img
                  src={CENTER_LOGO_SRC}
                  alt={CENTER_NAME}
                  className="h-11 w-11 rounded-xl border border-[#D4AF37]/60 bg-[#FAF6EE] object-contain p-1"
                />
              )}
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
              <button
                type="button"
                onClick={() => setShowSplash(true)}
                className="rounded-full border border-[#D4AF37]/40 bg-[#124E3D] px-3 py-1 text-xs font-semibold text-[#FAF6EE] hover:border-[#D4AF37]"
              >
                الرسالة الإيمانية
              </button>
              <span className="rounded-full border border-[#D4AF37]/60 bg-[#124E3D] px-3 py-1 text-xs font-semibold text-[#F7D774]">
                {syncStatus}
              </span>
            </div>
          </div>

          <div className="border-t border-[#D4AF37]/25 bg-[#072920]">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                  role === "student"
                    ? "bg-[#D4AF37] text-[#0B3B2E]"
                    : "text-[#FAF6EE] hover:bg-[#124E3D]"
                }`}
              >
                طالب
              </button>
              <button
                type="button"
                onClick={() => setRole("parent")}
                className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${
                  role === "parent"
                    ? "bg-[#D4AF37] text-[#0B3B2E]"
                    : "text-[#FAF6EE] hover:bg-[#124E3D]"
                }`}
              >
                ولي أمر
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
                معلم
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
                الإدارة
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
          {/* بوابة الطالب */}
          {role === "student" && (
            <section className="space-y-6">
              {!loggedStudent ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الطالب بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته لك الإدارة للدخول إلى حسابك وحصصك.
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
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div>
                      <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                        الكود: {loggedStudent.code}
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-[#0B3B2E]">
                        مرحباً يا {loggedStudent.name}
                      </h2>
                      <p className="text-sm text-[#4A6358]">
                        البرنامج: {loggedStudent.plan}
                        {loggedStudent.email ? ` • ${loggedStudent.email}` : ""}
                      </p>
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
                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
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
                              <button
                                type="button"
                                onClick={() => handleStudentJoinSessionNow(ses)}
                                className="rounded-xl bg-[#0B3B2E] px-3.5 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                              >
                                بدء الحصة الآن
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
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

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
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

          {/* بوابة ولي الأمر */}
          {role === "parent" && (
            <section className="space-y-6">
              {!linkedStudentForParent ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول ولي الأمر بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته الإدارة لمتابعة حصص وتقييمات الطالب.
                  </p>
                  <form onSubmit={handleParentLogin} className="mt-4 space-y-4">
                    <input
                      type="text"
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="مثال: STD-12345"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-4 py-2.5 text-sm font-semibold uppercase focus:border-[#0B3B2E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      عرض متابعة الطالب
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div>
                      <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                        كود الطالب: {linkedStudentForParent.code}
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-[#0B3B2E]">
                        متابعة الطالب: {linkedStudentForParent.name}
                      </h2>
                      <p className="text-sm text-[#4A6358]">البرنامج: {linkedStudentForParent.plan}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLinkedStudentForParent(null);
                        setParentCodeInput("");
                      }}
                      className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E]"
                    >
                      خروج
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">حصص الطالب على زووم</h3>
                    <div className="mt-4 space-y-3">
                      {studentSessions.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا توجد حصص مسجلة حالياً.</p>
                      ) : (
                        studentSessions.map((ses) => (
                          <div
                            key={ses.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3.5"
                          >
                            <div>
                              <p className="font-bold text-[#0B3B2E]">{ses.title}</p>
                              <p className="text-xs text-[#4A6358]">
                                {ses.date} • الساعة {ses.time} • الحالة: {ses.status}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStudentJoinSessionNow(ses)}
                              className="rounded-xl bg-[#0B3B2E] px-3.5 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                            >
                              بدء الحصة الآن
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">سجل التقييمات والمتابعة</h3>
                    <div className="mt-4 space-y-2.5">
                      {studentRecords.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا توجد تقارير مسجلة بعد.</p>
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
              {!loggedTeacher ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول المعلم بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته لك الإدارة لفتح حصص زووم وتسجيل المتابعة.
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
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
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
                      className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm"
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
                        onChange={(e) =>
                          setSessionForm({ ...sessionForm, studentId: e.target.value })
                        }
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
                        onChange={(e) =>
                          setSessionForm({ ...sessionForm, zoomUrl: e.target.value })
                        }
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
                      className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm"
                    >
                      <h3 className="text-lg font-bold text-[#0B3B2E]">تسجيل متابعة وتقييم طالب</h3>
                      <select
                        value={recordForm.studentId}
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, studentId: e.target.value })
                        }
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
                          onChange={(e) =>
                            setRecordForm({ ...recordForm, action: e.target.value })
                          }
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
                          onChange={(e) =>
                            setRecordForm({ ...recordForm, rating: e.target.value })
                          }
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
                        onChange={(e) =>
                          setRecordForm({ ...recordForm, notes: e.target.value })
                        }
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

                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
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
                          <button
                            type="button"
                            onClick={() => handleTeacherStartSessionNow(ses)}
                            className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                          >
                            بدء الحصة الآن
                          </button>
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
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الإدارة</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل كلمة مرور الإدارة لعرض تفاصيل المعلمين والطلاب وإدارة الحسابات.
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
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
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

                  {/* تفاصيل كل معلم */}
                  <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div className="border-b border-[#EFE6CE] pb-3">
                      <h3 className="text-lg font-bold text-[#0B3B2E]">
                        تفاصيل المعلمين (ساعات الشهر الحالي • عدد الحصص • الطلاب • التقارير)
                      </h3>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      {detailedTeachers.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا يوجد معلمون مسجلون حالياً.</p>
                      ) : (
                        detailedTeachers.map((tch) => (
                          <div
                            key={tch.id}
                            className="rounded-2xl border border-[#E2D7BC] bg-[#FAF6EE] p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h4 className="text-base font-bold text-[#0B3B2E]">
                                  أستاذ {tch.name}{" "}
                                  <span className="rounded bg-[#0B3B2E] px-2 py-0.5 text-xs text-[#F7D774]">
                                    {tch.code}
                                  </span>
                                </h4>
                                <p className="mt-1 text-xs font-bold text-[#8F6A0E]">
                                  ساعات الشهر: {formatDurationText(tch.monthMinutes)} • عدد الحصص:{" "}
                                  {tch.totalSessionsCount} ({tch.monthSessionsCount} هذا الشهر)
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedTeacherId((prev) =>
                                    prev === tch.id ? "" : tch.id
                                  )
                                }
                                className="rounded-lg border border-[#0B3B2E]/30 bg-white px-3 py-1 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFE6CE]"
                              >
                                {selectedTeacherId === tch.id ? "إخفاء التفاصيل" : "عرض التقارير"}
                              </button>
                            </div>

                            <div className="mt-3 border-t border-[#E6DEC8] pt-2.5 text-xs">
                              <p className="font-bold text-[#0B3B2E]">
                                الطلاب الذين معه ({tch.assignedStudents.length}):
                              </p>
                              {tch.assignedStudents.length === 0 ? (
                                <p className="mt-1 text-[#5C7268]">لا يوجد طلاب مرتبطون به حالياً.</p>
                              ) : (
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {tch.assignedStudents.map((st) => (
                                    <span
                                      key={st.id}
                                      className="rounded-lg border border-[#D4AF37]/40 bg-white px-2.5 py-1 font-semibold text-[#102E22]"
                                    >
                                      {st.name} ({st.code})
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="mt-3 border-t border-[#E6DEC8] pt-2.5 text-xs">
                              <p className="font-bold text-[#0B3B2E]">
                                تقارير المعلم ({tch.teacherRecords.length} تقرير):
                              </p>
                              {tch.teacherRecords.length === 0 ? (
                                <p className="mt-1 text-[#5C7268]">لا توجد تقارير مسجلة بعد.</p>
                              ) : (
                                <div className="mt-1.5 space-y-1.5">
                                  {tch.teacherRecords.slice(0, 3).map((rec) => {
                                    const stObj = data.students.find(
                                      (s) => s.id === rec.studentId
                                    );
                                    return (
                                      <div
                                        key={rec.id}
                                        className="rounded-lg bg-white p-2 text-[#4A6358]"
                                      >
                                        <span className="font-bold text-[#0B3B2E]">
                                          {stObj?.name || "طالب"}
                                        </span>{" "}
                                        • {rec.action} • التقدير: {rec.rating} ({rec.date})
                                        {rec.notes ? ` — ${rec.notes}` : ""}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {activeTeacherDetail && (
                      <div className="mt-4 rounded-2xl border-2 border-[#D4AF37] bg-white p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#EFE6CE] pb-2">
                          <h4 className="font-bold text-[#0B3B2E]">
                            التقرير الكامل للمعلم: {activeTeacherDetail.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setSelectedTeacherId("")}
                            className="font-bold text-[#8F6A0E]"
                          >
                            إغلاق
                          </button>
                        </div>
                        <div className="mt-3 grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-bold text-[#0B3B2E]">
                              الحصص ({activeTeacherDetail.teacherSessions.length}):
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {activeTeacherDetail.teacherSessions.length === 0 ? (
                                <p className="text-[#5C7268]">لا توجد حصص.</p>
                              ) : (
                                activeTeacherDetail.teacherSessions.map((ses) => (
                                  <div
                                    key={ses.id}
                                    className="rounded-lg bg-[#FAF6EE] p-2.5"
                                  >
                                    <p className="font-bold text-[#0B3B2E]">{ses.title}</p>
                                    <p className="text-[#4A6358]">
                                      {ses.date} • {ses.time} • {ses.duration} دقيقة •{" "}
                                      {ses.status}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                          <div>
                            <p className="font-bold text-[#0B3B2E]">
                              التقارير ({activeTeacherDetail.teacherRecords.length}):
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {activeTeacherDetail.teacherRecords.length === 0 ? (
                                <p className="text-[#5C7268]">لا توجد تقارير.</p>
                              ) : (
                                activeTeacherDetail.teacherRecords.map((rec) => {
                                  const stObj = data.students.find(
                                    (s) => s.id === rec.studentId
                                  );
                                  return (
                                    <div
                                      key={rec.id}
                                      className="rounded-lg bg-[#FAF6EE] p-2.5"
                                    >
                                      <p className="font-bold text-[#0B3B2E]">
                                        الطالب: {stObj?.name || "غير محدد"} — {rec.action}
                                      </p>
                                      <p className="text-[#4A6358]">
                                        التقدير: {rec.rating} • التاريخ: {rec.date}
                                      </p>
                                      {rec.notes && (
                                        <p className="mt-1 text-[#102E22]">ملاحظات: {rec.notes}</p>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* تفاصيل كل طالب */}
                  <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div className="border-b border-[#EFE6CE] pb-3">
                      <h3 className="text-lg font-bold text-[#0B3B2E]">
                        تفاصيل الطلاب (حضور اليوم • حضور الشهر الحالي • المعلم المسؤول • الإيميل)
                      </h3>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full border-collapse text-right text-sm">
                        <thead>
                          <tr className="border-b border-[#D4AF37]/40 bg-[#FAF6EE] text-[#0B3B2E]">
                            <th className="p-3 font-bold">الطالب</th>
                            <th className="p-3 font-bold">الكود</th>
                            <th className="p-3 font-bold">إيميل الطالب</th>
                            <th className="p-3 font-bold">بياخد مع مين</th>
                            <th className="p-3 font-bold">حضور النهاردة</th>
                            <th className="p-3 font-bold">حضور الشهر</th>
                            <th className="p-3 font-bold">تفاصيل</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailedStudents.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-4 text-center text-[#5C7268]">
                                لا يوجد طلاب مسجلون حالياً.
                              </td>
                            </tr>
                          ) : (
                            detailedStudents.map((st) => (
                              <tr
                                key={st.id}
                                className="border-b border-[#EFE6CE] hover:bg-[#FAF6EE]/60"
                              >
                                <td className="p-3 font-bold text-[#0B3B2E]">{st.name}</td>
                                <td className="p-3 font-mono text-xs">{st.code}</td>
                                <td className="p-3 text-xs text-[#4A6358]">
                                  {st.email || "—"}
                                </td>
                                <td className="p-3 font-semibold text-[#102E22]">
                                  {st.teacherLabel}
                                </td>
                                <td className="p-3 font-extrabold text-[#0B3B2E]">
                                  {st.todayAttendanceCount} مرة
                                </td>
                                <td className="p-3 font-extrabold text-[#8F6A0E]">
                                  {st.monthAttendanceCount} مرة
                                </td>
                                <td className="p-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedStudentId((prev) =>
                                        prev === st.id ? "" : st.id
                                      )
                                    }
                                    className="rounded-lg border border-[#0B3B2E]/30 bg-white px-2.5 py-1 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFE6CE]"
                                  >
                                    {selectedStudentId === st.id ? "إخفاء" : "سجل الطالب"}
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {activeStudentDetail && (
                      <div className="mt-4 rounded-2xl border-2 border-[#D4AF37] bg-white p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#EFE6CE] pb-2">
                          <h4 className="font-bold text-[#0B3B2E]">
                            تفاصيل الطالب: {activeStudentDetail.name} ({activeStudentDetail.code})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setSelectedStudentId("")}
                            className="font-bold text-[#8F6A0E]"
                          >
                            إغلاق
                          </button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-4">
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">إيميل الطالب</p>
                            <p className="mt-1 font-bold text-[#0B3B2E]">
                              {activeStudentDetail.email || "غير مسجل"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">بياخد مع مين</p>
                            <p className="mt-1 font-bold text-[#0B3B2E]">
                              {activeStudentDetail.teacherLabel}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">حضور النهاردة</p>
                            <p className="mt-1 font-extrabold text-[#0B3B2E]">
                              {activeStudentDetail.todayAttendanceCount} مرة
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">حضور الشهر</p>
                            <p className="mt-1 font-extrabold text-[#8F6A0E]">
                              {activeStudentDetail.monthAttendanceCount} مرة
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 space-y-1.5">
                          <p className="font-bold text-[#0B3B2E]">سجلات المتابعة والتسميع:</p>
                          {activeStudentDetail.studentAllRecords.length === 0 ? (
                            <p className="text-[#5C7268]">لا توجد سجلات متابعة للطالب.</p>
                          ) : (
                            activeStudentDetail.studentAllRecords.map((r) => (
                              <div key={r.id} className="rounded-lg bg-[#FAF6EE] p-2.5">
                                <span className="font-bold text-[#0B3B2E]">{r.action}</span> •{" "}
                                التقدير: {r.rating} • التاريخ: {r.date}
                                {r.notes ? ` — ${r.notes}` : ""}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* إضافة معلم وطالب (إضافة الطالب تحتوي على إيميل الطالب بدل أرقام الهواتف) */}
                  <div className="grid gap-6 md:grid-cols-2">
                    <form
                      onSubmit={handleAddTeacher}
                      className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm"
                    >
                      <h3 className="text-lg font-bold text-[#0B3B2E]">إضافة معلم جديد</h3>
                      <input
                        type="text"
                        value={teacherForm.name}
                        onChange={(e) =>
                          setTeacherForm({ ...teacherForm, name: e.target.value })
                        }
                        placeholder="اسم المعلم"
                        className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={teacherForm.phone}
                        onChange={(e) =>
                          setTeacherForm({ ...teacherForm, phone: e.target.value })
                        }
                        placeholder="رقم الهاتف"
                        className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                      />
                      <input
                        type="url"
                        value={teacherForm.zoomUrl}
                        onChange={(e) =>
                          setTeacherForm({ ...teacherForm, zoomUrl: e.target.value })
                        }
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
                      className="space-y-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm"
                    >
                      <h3 className="text-lg font-bold text-[#0B3B2E]">إضافة طالب جديد</h3>
                      <input
                        type="text"
                        value={studentForm.name}
                        onChange={(e) =>
                          setStudentForm({ ...studentForm, name: e.target.value })
                        }
                        placeholder="اسم الطالب"
                        className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-sm"
                      />
                      <input
                        type="email"
                        value={studentForm.email}
                        onChange={(e) =>
                          setStudentForm({ ...studentForm, email: e.target.value })
                        }
                        placeholder="إيميل الطالب"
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
                        onChange={(e) =>
                          setStudentForm({ ...studentForm, plan: e.target.value })
                        }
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
                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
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

                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                      <h3 className="text-lg font-bold text-[#0B3B2E]">قائمة الطلاب وأكوادهم</h3>
                      <div className="mt-3 space-y-2">
                        {data.students.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] px-3.5 py-2.5 text-sm"
                          >
                            <div>
                              <p className="font-semibold text-[#0B3B2E]">{s.name}</p>
                              {s.email && (
                                <p className="text-xs text-[#4A6358]">{s.email}</p>
                              )}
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
    </div>
  );
}
