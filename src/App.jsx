import React, { useState, useEffect, useRef, useMemo } from "react";

const ADMIN_PASSWORD = "Risaltelquran###21112007";
const STORAGE_KEY = "resalat_quran_full_platform_v5";
const CENTER_NAME = "مركز رسالة القرآن";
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

// حالة زر بدء الحلقة للطالب: مخفي، رصاصي (قبل الموعد بنصف ساعة)، أو أزرق (عند حلول الموعد)
function getStudentJoinButtonState(session, nowMs) {
  if (!session || session.status === "ملغي") {
    return { mode: "hidden", label: "" };
  }
  const start = parseSessionDateTime(session.date, session.time);
  if (!start) {
    return { mode: "blue", label: "بدء الحلقة الآن" };
  }
  const diffMinutes = (start.getTime() - nowMs) / (1000 * 60);

  if (diffMinutes <= 0) {
    return { mode: "blue", label: "بدء الحلقة الآن" };
  }
  if (diffMinutes <= 30) {
    return { mode: "gray", label: "بدء الحلقة الآن" };
  }
  return { mode: "hidden", label: "" };
}

export default function App() {
  const [data, setData] = useState(() => loadLocalData());
  const [syncStatus, setSyncStatus] = useState("جاري المزامنة...");
  const [role, setRole] = useState("student"); // "student" | "parent" | "teacher" | "admin"
  const [showSplash, setShowSplash] = useState(true);
  const [logoAvailable, setLogoAvailable] = useState(false);
  const [toast, setToast] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogoAvailable(true);
    img.onerror = () => setLogoAvailable(false);
    img.src = CENTER_LOGO_SRC;
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 3500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const clock = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(clock);
  }, []);

  // بوابات الدخول
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  // المعلم أو الطالب المحدد في لوحة الإدارة لعرض كل تفاصيله
  const [inspectedTeacherId, setInspectedTeacherId] = useState("");
  const [inspectedStudentId, setInspectedStudentId] = useState("");

  const [teacherCodeInput, setTeacherCodeInput] = useState("");
  const [loggedTeacher, setLoggedTeacher] = useState(null);

  // تحكم كل طالب في بوابة المعلم (التفاصيل، الإجراء الآخر، وتقرير التقييم)
  const [openDetailsStudentId, setOpenDetailsStudentId] = useState("");
  const [studentRowDrafts, setStudentRowDrafts] = useState({});

  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [loggedStudent, setLoggedStudent] = useState(null);

  const [parentCodeInput, setParentCodeInput] = useState("");
  const [linkedStudentForParent, setLinkedStudentForParent] = useState(null);

  // نماذج إضافة معلم وطالب وموعد حلقة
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
    scheduleDate: getTodayIsoDate(),
    scheduleTime: "18:00",
    scheduleDuration: 45,
    scheduleTitle: "حلقة قرآن وتجويد",
  });

  const sentFiveMinRemindersRef = useRef(new Set());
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

  // إرسال إشعار تلقائي للطالب قبل موعد الحلقة بـ 5 دقائق
  useEffect(() => {
    const checkFiveMinReminders = () => {
      const now = Date.now();
      const newAlerts = [];

      data.sessions.forEach((session) => {
        if (session.status === "ملغي") return;
        const start = parseSessionDateTime(session.date, session.time);
        if (!start) return;
        const diffMinutes = (start.getTime() - now) / (1000 * 60);
        const reminderKey = `${session.id}-5m`;

        if (
          diffMinutes > 0 &&
          diffMinutes <= 5 &&
          !sentFiveMinRemindersRef.current.has(reminderKey)
        ) {
          sentFiveMinRemindersRef.current.add(reminderKey);
          const student = data.students.find((s) => s.id === session.studentId);
          newAlerts.push({
            id: `notif-5m-${Date.now()}-${session.id}`,
            createdAt: new Date().toLocaleTimeString("ar-EG", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            studentId: session.studentId,
            sessionId: session.id,
            title: `تذكير: يتبقى 5 دقائق على موعد الحلقة (${session.title})`,
            message: `تنبيه للطالب ${student?.name || "المشارك"}: تبدأ حلقتك الساعة ${session.time} بعد 5 دقائق، استعد للدخول.`,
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
          "إرسال تذكير قبل الحلقة بـ 5 دقائق..."
        );
        showToast("تم إرسال إشعار للطالب قبل الحلقة بـ 5 دقائق");
      }
    };

    checkFiveMinReminders();
    const timer = setInterval(checkFiveMinReminders, 20000);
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

  const resolveZoomUrlForStudent = (student, teacherIdOverride = "") => {
    const targetTeacherId = teacherIdOverride || student?.teacherId;
    const teacher = data.teachers.find((t) => t.id === targetTeacherId);
    if (teacher?.zoomUrl && teacher.zoomUrl.trim()) {
      return teacher.zoomUrl.trim();
    }
    const existingSession = data.sessions.find(
      (s) => s.studentId === student?.id && s.zoomUrl
    );
    if (existingSession?.zoomUrl) return existingSession.zoomUrl.trim();
    return DEFAULT_ZOOM_URL;
  };

  // بيانات كل معلم كاملة للإدارة
  const detailedTeachers = useMemo(() => {
    return data.teachers.map((teacher) => {
      const teacherSessions = data.sessions.filter(
        (ses) => ses.teacherId === teacher.id && ses.status !== "ملغي"
      );
      const totalMinutes = teacherSessions.reduce(
        (sum, ses) => sum + (Number(ses.duration) || 0),
        0
      );
      const monthMinutes = teacherSessions
        .filter((ses) => isDateInCurrentMonth(ses.date))
        .reduce((sum, ses) => sum + (Number(ses.duration) || 0), 0);

      const assignedStudents = data.students.filter(
        (st) => st.teacherId === teacher.id
      );
      const assignedStudentIds = new Set(assignedStudents.map((st) => st.id));
      const teacherSessionIds = new Set(
        data.sessions.filter((s) => s.teacherId === teacher.id).map((s) => s.id)
      );

      const teacherRecords = data.records.filter(
        (rec) =>
          rec.teacherId === teacher.id ||
          assignedStudentIds.has(rec.studentId) ||
          (rec.sessionId && teacherSessionIds.has(rec.sessionId))
      );

      return {
        ...teacher,
        totalMinutes,
        monthMinutes,
        totalSessionsCount: teacherSessions.length,
        assignedStudents,
        teacherSessions,
        teacherRecords,
      };
    });
  }, [data.teachers, data.sessions, data.students, data.records]);

  // بيانات كل طالب كاملة للإدارة
  const detailedStudents = useMemo(() => {
    return data.students.map((student) => {
      const primaryTeacher = data.teachers.find((t) => t.id === student.teacherId);

      const studentAttendanceRecords = data.records.filter(
        (rec) => rec.studentId === student.id && isAttendanceRecord(rec.action)
      );

      const studentSessions = data.sessions.filter(
        (ses) => ses.studentId === student.id && ses.status !== "ملغي"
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
      const studentNotifications = data.notifications.filter(
        (n) => n.studentId === student.id
      );

      return {
        ...student,
        primaryTeacher,
        teacherLabel,
        todayAttendanceCount,
        monthAttendanceCount,
        studentSessions,
        studentAllRecords,
        studentNotifications,
      };
    });
  }, [data.students, data.teachers, data.sessions, data.records, data.notifications]);

  const inspectedTeacher = useMemo(() => {
    if (!inspectedTeacherId) return null;
    return detailedTeachers.find((t) => t.id === inspectedTeacherId) || null;
  }, [detailedTeachers, inspectedTeacherId]);

  const inspectedStudent = useMemo(() => {
    if (!inspectedStudentId) return null;
    return detailedStudents.find((s) => s.id === inspectedStudentId) || null;
  }, [detailedStudents, inspectedStudentId]);

  // طلاب المعلم المسجل بالترتيب
  const orderedTeacherStudents = useMemo(() => {
    if (!loggedTeacher) return [];
    const mine = data.students.filter((s) => s.teacherId === loggedTeacher.id);
    return mine.length > 0 ? mine : data.students;
  }, [data.students, loggedTeacher]);

  const getDraftForStudent = (studentId) => {
    return (
      studentRowDrafts[studentId] || {
        otherAction: OTHER_ACTIONS[0],
        rating: "ممتاز",
        notes: "",
        scheduleDate: getTodayIsoDate(),
        scheduleTime: "18:00",
        scheduleDuration: 45,
      }
    );
  };

  const updateDraftForStudent = (studentId, patch) => {
    setStudentRowDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...getDraftForStudent(studentId),
        ...patch,
      },
    }));
  };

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

    if (inspectedTeacherId === teacherId) setInspectedTeacherId("");
    if (loggedTeacher?.id === teacherId) setLoggedTeacher(null);
    showToast(`تم حذف المعلم "${teacherName}" ومزامنة التغيير`);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return showToast("يرجى إدخال اسم الطالب");
    const newStudentId = `std-${Date.now()}`;
    const assignedTeacherId = studentForm.teacherId || data.teachers[0]?.id || "";
    const zoomUrl = resolveZoomUrlForStudent(
      { id: newStudentId, teacherId: assignedTeacherId },
      assignedTeacherId
    );

    const newStudent = {
      id: newStudentId,
      code: generateCode("STD"),
      name: studentForm.name.trim(),
      email: studentForm.email.trim(),
      teacherId: assignedTeacherId,
      plan: studentForm.plan.trim() || "مراجعة وحفظ منتظم",
    };

    const initialSession = {
      id: `ses-${Date.now()}`,
      title: studentForm.scheduleTitle.trim() || "حلقة قرآن وتجويد",
      teacherId: assignedTeacherId,
      studentId: newStudentId,
      date: studentForm.scheduleDate || getTodayIsoDate(),
      time: studentForm.scheduleTime || "18:00",
      duration: Number(studentForm.scheduleDuration) || 45,
      zoomUrl,
      status: "مجدولة",
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      sessions: [initialSession, ...prev.sessions],
    }));

    setStudentForm({
      name: "",
      email: "",
      teacherId: studentForm.teacherId,
      plan: "مراجعة وحفظ منتظم",
      scheduleDate: getTodayIsoDate(),
      scheduleTime: "18:00",
      scheduleDuration: 45,
      scheduleTitle: "حلقة قرآن وتجويد",
    });
    showToast(`تم إضافة الطالب بكود: ${newStudent.code}`);
  };

  const handleDeleteStudent = async (studentId, studentName) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الطالب "${studentName}" لانتهاء فترته في المركز؟`
    );
    if (!confirmed) return;

    await commitDataUpdate((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      sessions: prev.sessions.filter((ses) => ses.studentId !== studentId),
      records: prev.records.filter((rec) => rec.studentId !== studentId),
      notifications: prev.notifications.filter((n) => n.studentId !== studentId),
    }));

    if (inspectedStudentId === studentId) setInspectedStudentId("");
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
      showToast(`أهلاً بك أستاذ ${found.name}`);
    } else {
      showToast("كود المعلم غير موجود، تأكد من الكود أو أعد المحاولة");
    }
  };

  // المعلم يضغط "بدء الحلقة" لطالب معين فيفتح برنامج Zoom مباشرة
  const handleTeacherStartStudentEpisode = async (student) => {
    const zoomUrl = resolveZoomUrlForStudent(student, loggedTeacher?.id);
    const existing = data.sessions.find((s) => s.studentId === student.id);

    await commitDataUpdate((prev) => {
      const hasSession = prev.sessions.some((s) => s.studentId === student.id);
      const updatedSessions = hasSession
        ? prev.sessions.map((s) =>
            s.studentId === student.id
              ? { ...s, status: "جارية الآن", zoomUrl, teacherId: loggedTeacher?.id || s.teacherId }
              : s
          )
        : [
            {
              id: `ses-${Date.now()}-${student.id}`,
              title: `حلقة ${student.name}`,
              teacherId: loggedTeacher?.id || "",
              studentId: student.id,
              date: getTodayIsoDate(),
              time: new Date().toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              }),
              duration: 45,
              zoomUrl,
              status: "جارية الآن",
            },
            ...prev.sessions,
          ];

      return {
        ...prev,
        sessions: updatedSessions,
        notifications: [
          {
            id: `notif-start-${Date.now()}-${student.id}`,
            createdAt: new Date().toLocaleTimeString("ar-EG", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            studentId: student.id,
            sessionId: existing?.id || "",
            title: `بدأت الحلقة الآن مع المعلم ${loggedTeacher?.name || ""}`,
            message: "المعلم بدأ الحلقة على زووم، اضغط بدء الحلقة الآن للانضمام.",
            zoomUrl,
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });

    window.open(zoomUrl, "_blank", "noopener,noreferrer");
    showToast(`تم فتح زووم لبدء الحلقة مع ${student.name}`);
  };

  // تطبيق إجراء آخر للطالب (ملغي / غياب المعلم / غياب الطالب / اعتذار)
  const handleApplyOtherAction = async (student) => {
    const draft = getDraftForStudent(student.id);
    const chosenAction = draft.otherAction || OTHER_ACTIONS[0];
    const zoomUrl = resolveZoomUrlForStudent(student, loggedTeacher?.id);

    await commitDataUpdate((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.studentId === student.id && s.status !== "مكتملة"
          ? { ...s, status: chosenAction }
          : s
      ),
      records: [
        {
          id: `rec-act-${Date.now()}-${student.id}`,
          studentId: student.id,
          teacherId: loggedTeacher?.id || "",
          rating: chosenAction,
          action: chosenAction,
          notes: draft.notes.trim() || `إجراء مسجل بواسطة المعلم: ${chosenAction}`,
          date: getTodayIsoDate(),
        },
        ...prev.records,
      ],
      notifications: [
        {
          id: `notif-act-${Date.now()}-${student.id}`,
          createdAt: new Date().toLocaleTimeString("ar-EG", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          studentId: student.id,
          title: `تحديث حالة الحلقة: ${chosenAction}`,
          message: `تم تسجيل إجراء (${chosenAction}) للطالب ${student.name}.`,
          zoomUrl,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    showToast(`تم تسجيل الإجراء (${chosenAction}) للطالب ${student.name}`);
  };

  // تحديث موعد الحلقة للطالب من داخل التفاصيل
  const handleUpdateStudentSchedule = async (student) => {
    const draft = getDraftForStudent(student.id);
    const zoomUrl = resolveZoomUrlForStudent(student, loggedTeacher?.id);

    await commitDataUpdate((prev) => {
      const existingIndex = prev.sessions.findIndex(
        (s) => s.studentId === student.id && s.status !== "ملغي"
      );
      const nextSession = {
        id: existingIndex >= 0 ? prev.sessions[existingIndex].id : `ses-${Date.now()}-${student.id}`,
        title:
          existingIndex >= 0
            ? prev.sessions[existingIndex].title
            : `حلقة ${student.name}`,
        teacherId: loggedTeacher?.id || student.teacherId || "",
        studentId: student.id,
        date: draft.scheduleDate || getTodayIsoDate(),
        time: draft.scheduleTime || "18:00",
        duration: Number(draft.scheduleDuration) || 45,
        zoomUrl,
        status: "مجدولة",
      };

      const nextSessions =
        existingIndex >= 0
          ? prev.sessions.map((s, i) => (i === existingIndex ? nextSession : s))
          : [nextSession, ...prev.sessions];

      return {
        ...prev,
        sessions: nextSessions,
      };
    });

    showToast(`تم تحديث موعد الحلقة للطالب ${student.name}`);
  };

  // إرسال التقرير إلى الطالب (ويظهر تلقائياً للطالب وولي الأمر)
  const handleSendReportToStudent = async (student) => {
    const draft = getDraftForStudent(student.id);
    const zoomUrl = resolveZoomUrlForStudent(student, loggedTeacher?.id);

    const reportItem = {
      id: `rec-rep-${Date.now()}-${student.id}`,
      studentId: student.id,
      teacherId: loggedTeacher?.id || "",
      action: "تقييم وتقرير الحلقة",
      rating: draft.rating || "ممتاز",
      notes: draft.notes.trim(),
      date: getTodayIsoDate(),
      sentToStudent: true,
    };

    await commitDataUpdate((prev) => ({
      ...prev,
      records: [reportItem, ...prev.records],
      notifications: [
        {
          id: `notif-rep-${Date.now()}-${student.id}`,
          createdAt: new Date().toLocaleTimeString("ar-EG", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          studentId: student.id,
          title: `تقرير جديد من المعلم (${reportItem.rating})`,
          message: reportItem.notes
            ? `${reportItem.notes}`
            : `تم إرسال تقييم (${reportItem.rating}) للطالب ${student.name}.`,
          zoomUrl,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    updateDraftForStudent(student.id, { notes: "" });
    showToast(`تم إرسال التقرير إلى الطالب ${student.name}`);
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
    if (!code) return showToast("يرجى إدخال الكود المرسل من الإدارة");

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
      showToast(`تم فتح تقييمات ومتابعة الطالب: ${found.name}`);
    } else {
      showToast("الكود غير صحيح أو غير مسجل");
    }
  };

  const activeStudentObj = loggedStudent || linkedStudentForParent;

  const studentScheduleList = activeStudentObj
    ? data.sessions.filter(
        (s) =>
          s.status !== "ملغي" &&
          (s.studentId === activeStudentObj.id ||
            (!s.studentId &&
              (!activeStudentObj.teacherId ||
                s.teacherId === activeStudentObj.teacherId)))
      )
    : [];

  const studentEvaluationsList = activeStudentObj
    ? data.records.filter((r) => r.studentId === activeStudentObj.id)
    : [];

  const studentNotificationsList = activeStudentObj
    ? data.notifications.filter(
        (n) => n.studentId === activeStudentObj.id || !n.studentId
      )
    : data.notifications;

  return (
    <div
      dir="rtl"
      className="relative min-h-screen bg-[#FAF6EE] text-[#102E22] font-sans selection:bg-[#D4AF37]/30"
    >
      {/* شعار المركز في الخلفية */}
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
          <button
            type="button"
            onClick={() => setShowSplash(false)}
            className="mt-7 rounded-xl border border-[#D4AF37] bg-[#124E3D] px-6 py-2.5 text-sm font-bold text-[#F7D774] transition hover:bg-[#D4AF37] hover:text-[#0B3B2E]"
          >
            متابعة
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
                  تحفيظ • تجويد • متابعة فورية ({CENTER_EMAIL})
                </p>
              </div>
            </div>

            <span className="rounded-full border border-[#D4AF37]/60 bg-[#124E3D] px-3 py-1 text-xs font-semibold text-[#F7D774]">
              {syncStatus}
            </span>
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
          {/* قسم الطالب */}
          {role === "student" && (
            <section className="space-y-6">
              {!loggedStudent ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الطالب بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته لك الإدارة للدخول إلى مواعيدك وتقاريرك.
                  </p>
                  <form onSubmit={handleStudentLogin} className="mt-4 space-y-4">
                    <input
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => setStudentCodeInput(e.target.value)}
                      placeholder="مثال: STD-12345"
                      className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-4 py-2.5 text-sm font-semibold uppercase focus:border-[#0B3B2E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                    >
                      دخول
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div>
                      <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                        {loggedStudent.code}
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
                      className="rounded-xl border border-[#0B3B2E]/30 px-4 py-2 text-sm font-semibold text-[#0B3B2E]"
                    >
                      خروج
                    </button>
                  </div>

                  {/* جدول المواعيد الخاصة بالطالب */}
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">جدول المواعيد الخاصة بي</h3>
                    <p className="mt-0.5 text-xs text-[#4A6358]">
                      يظهر زر (بدء الحلقة الآن) رصاصياً قبل الموعد بنصف ساعة، ويتحول للأزرق عند دخول وقت الحلقة، ويصلك إشعار قبل الحلقة بـ 5 دقائق.
                    </p>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full border-collapse text-right text-sm">
                        <thead>
                          <tr className="border-b border-[#D4AF37]/40 bg-[#FAF6EE] text-[#0B3B2E]">
                            <th className="p-3 font-bold">الحلقة</th>
                            <th className="p-3 font-bold">التاريخ</th>
                            <th className="p-3 font-bold">الموعد</th>
                            <th className="p-3 font-bold">المدة</th>
                            <th className="p-3 font-bold">الدخول</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentScheduleList.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="p-4 text-center text-[#5C7268]">
                                لا توجد مواعيد مجدولة حالياً.
                              </td>
                            </tr>
                          ) : (
                            studentScheduleList.map((ses) => {
                              const btnState = getStudentJoinButtonState(ses, nowMs);
                              const zoomUrl = resolveZoomUrlForStudent(
                                loggedStudent,
                                ses.teacherId
                              );

                              return (
                                <tr
                                  key={ses.id}
                                  className="border-b border-[#EFE6CE] hover:bg-[#FAF6EE]/60"
                                >
                                  <td className="p-3 font-bold text-[#0B3B2E]">{ses.title}</td>
                                  <td className="p-3 text-xs">{ses.date}</td>
                                  <td className="p-3 font-semibold">{ses.time}</td>
                                  <td className="p-3 text-xs">{ses.duration} دقيقة</td>
                                  <td className="p-3">
                                    {btnState.mode === "blue" && (
                                      <a
                                        href={zoomUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-block rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow transition hover:bg-blue-700"
                                      >
                                        {btnState.label}
                                      </a>
                                    )}
                                    {btnState.mode === "gray" && (
                                      <a
                                        href={zoomUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-block rounded-xl bg-gray-400 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-gray-500"
                                      >
                                        {btnState.label}
                                      </a>
                                    )}
                                    {btnState.mode === "hidden" && (
                                      <span className="text-xs text-[#6B8076]">
                                        يظهر قبل الموعد بـ 30 دقيقة
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* إشعارات قبل الحلقة بـ 5 دقائق والتقارير المرسلة */}
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                      <h3 className="text-lg font-bold text-[#0B3B2E]">
                        إشعارات المواعيد (قبل الحلقة بـ 5 دقائق)
                      </h3>
                      <div className="mt-4 space-y-2.5">
                        {studentNotificationsList.length === 0 ? (
                          <p className="text-sm text-[#5C7268]">لا توجد إشعارات حالياً.</p>
                        ) : (
                          studentNotificationsList.map((n) => (
                            <div
                              key={n.id}
                              className="rounded-xl border border-[#D4AF37]/40 bg-[#FAF6EE] p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-[#0B3B2E]">{n.title}</p>
                                <span className="text-[11px] text-[#5C7268]">{n.createdAt}</span>
                              </div>
                              <p className="mt-1 text-xs text-[#4A6358]">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 shadow-sm">
                      <h3 className="text-lg font-bold text-[#0B3B2E]">
                        التقييمات والتقارير المرسلة من المعلم
                      </h3>
                      <div className="mt-4 space-y-2.5">
                        {studentEvaluationsList.length === 0 ? (
                          <p className="text-sm text-[#5C7268]">لا توجد تقارير مرسلة بعد.</p>
                        ) : (
                          studentEvaluationsList.map((rec) => (
                            <div
                              key={rec.id}
                              className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3 text-sm"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#0B3B2E]">{rec.action}</span>
                                <span className="text-xs text-[#5C7268]">{rec.date}</span>
                              </div>
                              <p className="mt-1 text-xs font-bold text-[#8F6A0E]">
                                التقييم: {rec.rating}
                              </p>
                              {rec.notes && (
                                <p className="mt-1 text-xs text-[#4A6358]">{rec.notes}</p>
                              )}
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

          {/* قسم ولي الأمر: يرى التقييمات التي أرسلها المعلم للطالب */}
          {role === "parent" && (
            <section className="space-y-6">
              {!linkedStudentForParent ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول ولي الأمر بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته الإدارة للاطلاع على تقييمات المعلم للطالب.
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
                      عرض تقييمات الطالب
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <div>
                      <span className="rounded-md border border-[#D4AF37]/50 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#0B3B2E]">
                        {linkedStudentForParent.code}
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-[#0B3B2E]">
                        تقييمات الطالب: {linkedStudentForParent.name}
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
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      التقييمات التي أرسلها المعلم للطالب
                    </h3>
                    <div className="mt-4 space-y-3">
                      {studentEvaluationsList.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">
                          لم يرسل المعلم تقييمات لهذا الطالب حتى الآن.
                        </p>
                      ) : (
                        studentEvaluationsList.map((rec) => {
                          const tchObj = data.teachers.find((t) => t.id === rec.teacherId);
                          return (
                            <div
                              key={rec.id}
                              className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-4 text-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#0B3B2E]">{rec.action}</span>
                                <span className="text-xs text-[#5C7268]">{rec.date}</span>
                              </div>
                              <p className="mt-1 text-sm font-extrabold text-[#8F6A0E]">
                                التقييم: {rec.rating}
                              </p>
                              {tchObj && (
                                <p className="mt-0.5 text-xs text-[#4A6358]">
                                  المعلم: أستاذ {tchObj.name}
                                </p>
                              )}
                              {rec.notes && (
                                <p className="mt-1.5 text-xs text-[#102E22]">{rec.notes}</p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* قسم المعلم: طلابه بالترتيب وتحت كل طالب (التفاصيل، بدء الحلقة، الإجراءات الأخرى، إرسال التقرير) */}
          {role === "teacher" && (
            <section className="space-y-6">
              {!loggedTeacher ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول المعلم بالكود</h2>
                  <p className="mt-1 text-sm text-[#4A6358]">
                    أدخل الكود الذي أرسلته لك الإدارة لعرض طلابك وإدارة الحلقات والتقارير.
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
                      دخول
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

                  {/* أسماء الطلاب بالترتيب وراء بعض وتحت كل طالب أدواته */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      طلاب المعلم ({orderedTeacherStudents.length})
                    </h3>

                    {orderedTeacherStudents.length === 0 ? (
                      <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9]/95 p-5 text-sm text-[#5C7268]">
                        لا يوجد طلاب مسجلون حالياً.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {orderedTeacherStudents.map((st, index) => {
                          const draft = getDraftForStudent(st.id);
                          const isDetailsOpen = openDetailsStudentId === st.id;
                          const stSessions = data.sessions.filter(
                            (s) => s.studentId === st.id
                          );

                          return (
                            <div
                              key={st.id}
                              className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6CE] pb-3">
                                <div className="flex items-center gap-2.5">
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B3B2E] text-xs font-extrabold text-[#F7D774]">
                                    {index + 1}
                                  </span>
                                  <div>
                                    <h4 className="text-base font-bold text-[#0B3B2E]">
                                      {st.name}
                                    </h4>
                                    <p className="text-xs text-[#4A6358]">
                                      الكود: {st.code} • الخطة: {st.plan}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* الأزرار تحت الطالب: التفاصيل، بدء الحلقة، الإجراءات الأخرى، إرسال التقرير */}
                              <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                                {/* 1. التفاصيل */}
                                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3">
                                  <p className="text-xs font-bold text-[#0B3B2E]">التفاصيل</p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenDetailsStudentId((prev) =>
                                        prev === st.id ? "" : st.id
                                      )
                                    }
                                    className="mt-2 w-full rounded-lg border border-[#0B3B2E]/30 bg-white px-3 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFE6CE]"
                                  >
                                    {isDetailsOpen ? "إخفاء التفاصيل" : "التفاصيل"}
                                  </button>
                                </div>

                                {/* 2. بدء الحلقة */}
                                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3">
                                  <p className="text-xs font-bold text-[#0B3B2E]">بدء الحلقة</p>
                                  <button
                                    type="button"
                                    onClick={() => handleTeacherStartStudentEpisode(st)}
                                    className="mt-2 w-full rounded-lg bg-[#0B3B2E] px-3 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                                  >
                                    بدء الحلقة
                                  </button>
                                </div>

                                {/* 3. الإجراءات الأخرى */}
                                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3">
                                  <p className="text-xs font-bold text-[#0B3B2E]">
                                    الإجراءات الأخرى
                                  </p>
                                  <div className="mt-2 flex items-center gap-1.5">
                                    <select
                                      value={draft.otherAction}
                                      onChange={(e) =>
                                        updateDraftForStudent(st.id, {
                                          otherAction: e.target.value,
                                        })
                                      }
                                      className="w-full rounded-lg border border-[#CBB98A] bg-white px-2 py-2 text-xs font-semibold text-[#0B3B2E]"
                                    >
                                      {OTHER_ACTIONS.map((act) => (
                                        <option key={act} value={act}>
                                          {act}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleApplyOtherAction(st)}
                                      className="shrink-0 rounded-lg border border-[#0B3B2E]/40 bg-white px-2.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFE6CE]"
                                    >
                                      تطبيق
                                    </button>
                                  </div>
                                </div>

                                {/* 4. إرسال التقرير إلى الطالب */}
                                <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF6EE] p-3">
                                  <p className="text-xs font-bold text-[#0B3B2E]">
                                    إرسال التقرير إلى الطالب
                                  </p>
                                  <div className="mt-2 flex items-center gap-1.5">
                                    <select
                                      value={draft.rating}
                                      onChange={(e) =>
                                        updateDraftForStudent(st.id, {
                                          rating: e.target.value,
                                        })
                                      }
                                      className="rounded-lg border border-[#CBB98A] bg-white px-2 py-2 text-xs font-semibold text-[#0B3B2E]"
                                    >
                                      {RATINGS.map((r) => (
                                        <option key={r} value={r}>
                                          {r}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleSendReportToStudent(st)}
                                      className="w-full rounded-lg bg-[#0B3B2E] px-2.5 py-2 text-xs font-bold text-[#F7D774] hover:bg-[#124E3D]"
                                    >
                                      إرسال التقرير
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* حقل ملاحظات التقرير */}
                              <div className="mt-3">
                                <input
                                  type="text"
                                  value={draft.notes}
                                  onChange={(e) =>
                                    updateDraftForStudent(st.id, { notes: e.target.value })
                                  }
                                  placeholder="ملاحظات التقييم أو التسميع (اختياري)..."
                                  className="w-full rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-3.5 py-2 text-xs"
                                />
                              </div>

                              {/* تفاصيل الحلقة الخاصة بالطالب عند الضغط على "التفاصيل" */}
                              {isDetailsOpen && (
                                <div className="mt-4 rounded-xl border border-[#D4AF37] bg-white p-4 text-xs">
                                  <h5 className="font-bold text-[#0B3B2E]">
                                    التفاصيل الخاصة بالحلقة ({st.name})
                                  </h5>
                                  <p className="mt-1 text-[#4A6358]">
                                    الإيميل: {st.email || "—"} • رابط زووم:{" "}
                                    {resolveZoomUrlForStudent(st, loggedTeacher?.id)}
                                  </p>

                                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                    <input
                                      type="date"
                                      value={draft.scheduleDate}
                                      onChange={(e) =>
                                        updateDraftForStudent(st.id, {
                                          scheduleDate: e.target.value,
                                        })
                                      }
                                      className="rounded-lg border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-1.5"
                                    />
                                    <input
                                      type="time"
                                      value={draft.scheduleTime}
                                      onChange={(e) =>
                                        updateDraftForStudent(st.id, {
                                          scheduleTime: e.target.value,
                                        })
                                      }
                                      className="rounded-lg border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-1.5"
                                    />
                                    <select
                                      value={draft.scheduleDuration}
                                      onChange={(e) =>
                                        updateDraftForStudent(st.id, {
                                          scheduleDuration: Number(e.target.value),
                                        })
                                      }
                                      className="rounded-lg border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-1.5"
                                    >
                                      {STUDY_DURATIONS.map((d) => (
                                        <option key={d} value={d}>
                                          {d} دقيقة
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleUpdateStudentSchedule(st)}
                                    className="mt-2.5 rounded-lg bg-[#0B3B2E] px-3.5 py-1.5 text-xs font-bold text-[#F7D774]"
                                  >
                                    حفظ موعد الحلقة
                                  </button>

                                  <div className="mt-3 space-y-1.5 border-t border-[#EFE6CE] pt-2.5">
                                    <p className="font-bold text-[#0B3B2E]">حلقات الطالب:</p>
                                    {stSessions.length === 0 ? (
                                      <p className="text-[#5C7268]">لا توجد حلقات مسجلة.</p>
                                    ) : (
                                      stSessions.map((ses) => (
                                        <div
                                          key={ses.id}
                                          className="rounded-lg bg-[#FAF6EE] p-2 text-[#4A6358]"
                                        >
                                          {ses.title} — {ses.date} الساعة {ses.time} ({ses.duration}{" "}
                                          دقيقة) — الحالة: {ses.status}
                                        </div>
                                      ))
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* قسم الإدارة: المعلمون وساعاتهم وعند الضغط على المعلم يظهر كل شيء يخصه، وعند الضغط على الطالب يظهر كل شيء يخصه */}
          {role === "admin" && (
            <section className="space-y-6">
              {!adminUnlocked ? (
                <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-6 shadow-sm">
                  <h2 className="text-xl font-bold text-[#0B3B2E]">دخول الإدارة</h2>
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
                      فتح الإدارة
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
                        المعلمون: {data.teachers.length} • الطلاب: {data.students.length}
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

                  {/* المعلمون وعدد الساعات التي اشتغلوها + الضغط على اسم المعلم يظهر كل ما يخصه */}
                  <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      المعلمون وساعات العمل (اضغط على اسم المعلم لعرض كل شيء يخصه)
                    </h3>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {detailedTeachers.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا يوجد معلمون مسجلون حالياً.</p>
                      ) : (
                        detailedTeachers.map((tch) => (
                          <div
                            key={tch.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D7BC] bg-[#FAF6EE] p-3.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedStudentId("");
                                setInspectedTeacherId((prev) =>
                                  prev === tch.id ? "" : tch.id
                                );
                              }}
                              className="text-right"
                            >
                              <p className="font-bold text-[#0B3B2E] underline decoration-[#D4AF37]">
                                {tch.name}
                              </p>
                              <p className="mt-1 text-xs font-extrabold text-[#8F6A0E]">
                                الساعات: {formatDurationText(tch.totalMinutes)}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(tch.id, tch.name)}
                              className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {inspectedTeacher && (
                      <div className="mt-4 rounded-2xl border-2 border-[#D4AF37] bg-white p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#EFE6CE] pb-2">
                          <h4 className="text-sm font-bold text-[#0B3B2E]">
                            كل تفاصيل المعلم: {inspectedTeacher.name} ({inspectedTeacher.code})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setInspectedTeacherId("")}
                            className="font-bold text-[#8F6A0E]"
                          >
                            إغلاق
                          </button>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">إجمالي الساعات</p>
                            <p className="mt-1 font-extrabold text-[#8F6A0E]">
                              {formatDurationText(inspectedTeacher.totalMinutes)}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">ساعات هذا الشهر</p>
                            <p className="mt-1 font-extrabold text-[#0B3B2E]">
                              {formatDurationText(inspectedTeacher.monthMinutes)}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">رابط زووم</p>
                            <p className="mt-1 truncate font-semibold text-[#0B3B2E]">
                              {inspectedTeacher.zoomUrl || DEFAULT_ZOOM_URL}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-bold text-[#0B3B2E]">
                              الطلاب التابعون للمعلم ({inspectedTeacher.assignedStudents.length}):
                            </p>
                            <div className="mt-1.5 space-y-1.5">
                              {inspectedTeacher.assignedStudents.length === 0 ? (
                                <p className="text-[#5C7268]">لا يوجد طلاب حالياً.</p>
                              ) : (
                                inspectedTeacher.assignedStudents.map((st) => (
                                  <div key={st.id} className="rounded-lg bg-[#FAF6EE] p-2">
                                    {st.name} ({st.code}) — {st.plan}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <div>
                            <p className="font-bold text-[#0B3B2E]">
                              كل ما يفعله المعلم (الحصص والتقارير والإجراءات):
                            </p>
                            <div className="mt-1.5 space-y-1.5">
                              {inspectedTeacher.teacherRecords.length === 0 &&
                              inspectedTeacher.teacherSessions.length === 0 ? (
                                <p className="text-[#5C7268]">لا توجد أنشطة مسجلة بعد.</p>
                              ) : (
                                <>
                                  {inspectedTeacher.teacherSessions.map((ses) => (
                                    <div key={ses.id} className="rounded-lg bg-[#FAF6EE] p-2">
                                      حلقة: {ses.title} ({ses.date} {ses.time}) — الحالة:{" "}
                                      {ses.status}
                                    </div>
                                  ))}
                                  {inspectedTeacher.teacherRecords.map((rec) => {
                                    const stObj = data.students.find(
                                      (s) => s.id === rec.studentId
                                    );
                                    return (
                                      <div key={rec.id} className="rounded-lg bg-[#FAF6EE] p-2">
                                        {rec.action} للطالب {stObj?.name || ""} — التقييم:{" "}
                                        {rec.rating} ({rec.date})
                                        {rec.notes ? ` — ${rec.notes}` : ""}
                                      </div>
                                    );
                                  })}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* الطلاب: الضغط على اسم الطالب يظهر كل شيء يخصه */}
                  <div className="rounded-2xl border border-[#D4AF37]/50 bg-[#FFFDF9]/95 p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-[#0B3B2E]">
                      الطلاب (اضغط على اسم الطالب لعرض كل شيء يخصه)
                    </h3>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {detailedStudents.length === 0 ? (
                        <p className="text-sm text-[#5C7268]">لا يوجد طلاب مسجلون حالياً.</p>
                      ) : (
                        detailedStudents.map((st) => (
                          <div
                            key={st.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D7BC] bg-[#FAF6EE] p-3.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedTeacherId("");
                                setInspectedStudentId((prev) =>
                                  prev === st.id ? "" : st.id
                                );
                              }}
                              className="text-right"
                            >
                              <p className="font-bold text-[#0B3B2E] underline decoration-[#D4AF37]">
                                {st.name}
                              </p>
                              <p className="mt-1 text-xs text-[#4A6358]">
                                الكود: {st.code} • المعلم: {st.teacherLabel}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(st.id, st.name)}
                              className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                            >
                              حذف
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {inspectedStudent && (
                      <div className="mt-4 rounded-2xl border-2 border-[#D4AF37] bg-white p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#EFE6CE] pb-2">
                          <h4 className="text-sm font-bold text-[#0B3B2E]">
                            كل تفاصيل الطالب: {inspectedStudent.name} ({inspectedStudent.code})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setInspectedStudentId("")}
                            className="font-bold text-[#8F6A0E]"
                          >
                            إغلاق
                          </button>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-4">
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">إيميل الطالب</p>
                            <p className="mt-1 font-bold text-[#0B3B2E]">
                              {inspectedStudent.email || "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">المعلم</p>
                            <p className="mt-1 font-bold text-[#0B3B2E]">
                              {inspectedStudent.teacherLabel}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">حضور النهاردة</p>
                            <p className="mt-1 font-extrabold text-[#0B3B2E]">
                              {inspectedStudent.todayAttendanceCount} مرة
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF6EE] p-3">
                            <p className="text-[#4A6358]">حضور الشهر</p>
                            <p className="mt-1 font-extrabold text-[#8F6A0E]">
                              {inspectedStudent.monthAttendanceCount} مرة
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="font-bold text-[#0B3B2E]">مواعيد الطالب:</p>
                            <div className="mt-1.5 space-y-1.5">
                              {inspectedStudent.studentSessions.length === 0 ? (
                                <p className="text-[#5C7268]">لا توجد مواعيد.</p>
                              ) : (
                                inspectedStudent.studentSessions.map((ses) => (
                                  <div key={ses.id} className="rounded-lg bg-[#FAF6EE] p-2">
                                    {ses.title} — {ses.date} الساعة {ses.time} ({ses.duration}{" "}
                                    دقيقة) — {ses.status}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>

                          <div>
                            <p className="font-bold text-[#0B3B2E]">تقارير وتقييمات الطالب:</p>
                            <div className="mt-1.5 space-y-1.5">
                              {inspectedStudent.studentAllRecords.length === 0 ? (
                                <p className="text-[#5C7268]">لا توجد تقارير.</p>
                              ) : (
                                inspectedStudent.studentAllRecords.map((rec) => (
                                  <div key={rec.id} className="rounded-lg bg-[#FAF6EE] p-2">
                                    {rec.action} — التقييم: {rec.rating} ({rec.date})
                                    {rec.notes ? ` — ${rec.notes}` : ""}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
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
                          <option value="">اختر المعلم المسؤول</option>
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
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="date"
                          value={studentForm.scheduleDate}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              scheduleDate: e.target.value,
                            })
                          }
                          className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-xs"
                        />
                        <input
                          type="time"
                          value={studentForm.scheduleTime}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              scheduleTime: e.target.value,
                            })
                          }
                          className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-xs"
                        />
                        <select
                          value={studentForm.scheduleDuration}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              scheduleDuration: Number(e.target.value),
                            })
                          }
                          className="rounded-xl border border-[#CBB98A] bg-[#FAF6EE] px-2.5 py-2 text-xs"
                        >
                          {STUDY_DURATIONS.map((d) => (
                            <option key={d} value={d}>
                              {d} د
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-sm font-bold text-[#F7D774] hover:bg-[#124E3D]"
                      >
                        إضافة الطالب وتوليد كود
                      </button>
                    </form>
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
