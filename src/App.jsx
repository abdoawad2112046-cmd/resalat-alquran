import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  BookOpen,
  Users,
  UserCheck,
  ShieldCheck,
  Video,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Check,
  LogOut,
  FileText,
  Share2,
  Bell,
  Sparkles,
  RefreshCw,
  Cloud,
  HardDrive,
  Search,
  KeyRound,
  GraduationCap,
  Phone,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Award,
  Layers,
  Filter,
} from "lucide-react";

const SUPABASE_URL = "https://lemwhzaewqrlzlhnamxc.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlbXdoemFld3FybHpsaG5hbXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MzY2NTMsImV4cCI6MjA4MTMxMjY1M30.yJhbGc101JIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlbXdoemFld3FybHpsaG5hbXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MzY2NTMsImV4cCI6MjA4MTMxMjY1M30.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlbXdoemFld3FybHpsaG5hbXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MzY2NTMsImV4cCI6MjA4MTMxMjY1M30";

const ADMIN_PASSCODE = "Risaltelquran###21112007";
const LOCAL_STORAGE_KEY = "resalat_alquran_platform_state_v2";

const INITIAL_STATE = {
  teachers: [],
  students: [],
  sessions: [],
  records: [],
  notifications: [],
};

function generateCode(prefix) {
  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}-${randomDigits}`;
}

function normalizeState(raw) {
  if (!raw || typeof raw !== "object") return { ...INITIAL_STATE };
  return {
    teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
    students: Array.isArray(raw.students) ? raw.students : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    records: Array.isArray(raw.records) ? raw.records : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
  };
}

function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  const hours = (mins / 60).toFixed(1);
  return `${mins} دقيقة (${hours} ساعة)`;
}

function formatDateTimeDisplay(isoOrLocal) {
  if (!isoOrLocal) return "غير محدد";
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return isoOrLocal;
  return d.toLocaleString("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function isValidUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

async function fetchCloudState() {
  const endpoint = `${SUPABASE_URL}/rest/v1/platform_state?id=eq.main&select=data`;
  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  return normalizeState(rows[0].data);
}

async function saveCloudState(stateObj) {
  const cleanState = normalizeState(stateObj);
  const endpoint = `${SUPABASE_URL}/rest/v1/platform_state?on_conflict=id`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify([
      {
        id: "main",
        data: cleanState,
      },
    ]),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return true;
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? normalizeState(JSON.parse(saved)) : { ...INITIAL_STATE };
    } catch {
      return { ...INITIAL_STATE };
    }
  });

  const [cloudStatus, setCloudStatus] = useState("checking"); // "online" | "local" | "saving" | "checking"
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [toast, setToast] = useState(null);

  // Role & Auth states
  const [activeRole, setActiveRole] = useState("student"); // "student" | "parent" | "teacher" | "admin"
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminPassError, setAdminPassError] = useState("");

  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [loggedInStudentId, setLoggedInStudentId] = useState(null);

  const [parentCodeInput, setParentCodeInput] = useState("");
  const [loggedInParentStudentId, setLoggedInParentStudentId] = useState(null);

  const [teacherCodeInput, setTeacherCodeInput] = useState("");
  const [loggedInTeacherId, setLoggedInTeacherId] = useState(null);

  const [authError, setAuthError] = useState("");

  // Admin form states
  const [teacherName, setTeacherName] = useState("");
  const [teacherPhone, setTeacherPhone] = useState("");
  const [teacherSpecialty, setTeacherSpecialty] = useState("تحفيظ وتجويد");
  const [teacherZoom, setTeacherZoom] = useState("");
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [expandedTeacherId, setExpandedTeacherId] = useState(null);

  const [studentName, setStudentName] = useState("");
  const [studentAge, setStudentAge] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [studentParentPhone, setStudentParentPhone] = useState("");
  const [studentTeacherId, setStudentTeacherId] = useState("");
  const [studentZoom, setStudentZoom] = useState("");
  const [studentZoomCustom, setStudentZoomCustom] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [expandedStudentId, setExpandedStudentId] = useState(null);

  const [adminSearch, setAdminSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  // Session & Attendance states for Teacher
  const [sessionStudentId, setSessionStudentId] = useState("");
  const [sessionDateTime, setSessionDateTime] = useState("");
  const [sessionDurationMins, setSessionDurationMins] = useState(30);
  const [sessionTopic, setSessionTopic] = useState("");
  const [sessionHomework, setSessionHomework] = useState("");
  const [sessionAttendance, setSessionAttendance] = useState("present");
  const [sessionNotes, setSessionNotes] = useState("");

  // Active live session tracker
  const [liveSession, setLiveSession] = useState(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const notifiedSessionIdsRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);

  const showToast = (message, type = "success") => {
    setToast({ id: Date.now(), message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Live clock for 5-minute pre-session reminders & session timer
  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Initial load from Supabase
  const syncFromCloud = async (silent = false) => {
    if (!silent) setCloudStatus("checking");
    try {
      const cloudData = await fetchCloudState();
      if (cloudData) {
        setState((prev) => {
          const hasLocalData =
            prev.teachers.length > 0 ||
            prev.students.length > 0 ||
            prev.sessions.length > 0 ||
            prev.records.length > 0;
          const cloudEmpty =
            cloudData.teachers.length === 0 &&
            cloudData.students.length === 0 &&
            cloudData.sessions.length === 0 &&
            cloudData.records.length === 0;
          if (hasLocalData && cloudEmpty) {
            saveCloudState(prev).catch(() => {});
            return prev;
          }
          return cloudData;
        });
      } else {
        await saveCloudState(state);
      }
      setCloudStatus("online");
      setLastSyncTime(new Date());
      if (!silent) showToast("تم الاتصال بقاعدة البيانات السحابية بنجاح", "success");
    } catch {
      setCloudStatus("local");
      if (!silent) {
        showToast("تعذر الوصول للسحابة؛ يتم العمل محلياً حالياً", "warning");
      }
    }
  };

  useEffect(() => {
    syncFromCloud(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push updates to Supabase when state changes after initial mount
  useEffect(() => {
    if (isFirstLoadRef.current) {
      isFirstLoadRef.current = false;
      return;
    }
    let cancelled = false;
    const pushUpdate = async () => {
      setCloudStatus("saving");
      try {
        await saveCloudState(state);
        if (!cancelled) {
          setCloudStatus("online");
          setLastSyncTime(new Date());
        }
      } catch {
        if (!cancelled) {
          setCloudStatus("local");
        }
      }
    };
    const timer = setTimeout(pushUpdate, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state]);

  // Whenever selected teacher in Student form changes, sync student zoom if not manually overridden
  useEffect(() => {
    if (studentZoomCustom) return;
    const selectedTeacher = state.teachers.find((t) => t.id === studentTeacherId);
    setStudentZoom(selectedTeacher?.zoomUrl || "");
  }, [studentTeacherId, state.teachers, studentZoomCustom]);

  // 5-minute pre-session reminder check
  useEffect(() => {
    const fiveMinsMs = 5 * 60 * 1000;
    state.sessions.forEach((sess) => {
      if (!sess.scheduledAt || sess.status === "completed") return;
      const targetTime = new Date(sess.scheduledAt).getTime();
      if (Number.isNaN(targetTime)) return;
      const diff = targetTime - nowTick;
      if (diff > 0 && diff <= fiveMinsMs && !notifiedSessionIdsRef.current.has(sess.id)) {
        notifiedSessionIdsRef.current.add(sess.id);
        const st = state.students.find((s) => s.id === sess.studentId);
        const tch = state.teachers.find((t) => t.id === sess.teacherId);
        showToast(
          `تنبيه: يتبقى 5 دقائق على حصة الطالب (${st?.name || "طالب"}) مع المعلم (${tch?.name || "معلم"})`,
          "info"
        );
      }
    });
  }, [nowTick, state.sessions, state.students, state.teachers]);

  // Helpers to look up entities
  const getTeacherById = (id) => state.teachers.find((t) => t.id === id) || null;
  const getStudentById = (id) => state.students.find((s) => s.id === id) || null;

  const getStudentZoomLink = (student) => {
    if (!student) return "";
    if (student.zoomUrl && student.zoomUrl.trim()) return student.zoomUrl.trim();
    const tch = getTeacherById(student.teacherId);
    return tch?.zoomUrl?.trim() || "";
  };

  const getTeacherMinutesTotal = (teacherId) => {
    return state.records
      .filter((r) => r.teacherId === teacherId && r.attendance !== "absent")
      .reduce((acc, r) => acc + (Number(r.durationMins) || 0), 0);
  };

  const getTeacherMinutesThisMonth = (teacherId) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    return state.records
      .filter((r) => {
        if (r.teacherId !== teacherId || r.attendance === "absent") return false;
        const d = new Date(r.date || r.createdAt);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((acc, r) => acc + (Number(r.durationMins) || 0), 0);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      showToast(`تم نسخ الكود: ${text}`, "success");
      setTimeout(() => setCopiedCode(""), 2000);
    } catch {
      showToast("تعذر النسخ تلقائياً، انسخ الكود يدوياً", "warning");
    }
  };

  // Admin unlock
  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassInput.trim() === ADMIN_PASSCODE) {
      setAdminUnlocked(true);
      setAdminPassError("");
      setAdminPassInput("");
      showToast("مرحباً بك في لوحة إدارة مركز رسالة القرآن", "success");
    } else {
      setAdminPassError("كلمة مرور الإدارة غير صحيحة، حاول مرة أخرى.");
    }
  };

  // Teacher CRUD
  const resetTeacherForm = () => {
    setTeacherName("");
    setTeacherPhone("");
    setTeacherSpecialty("تحفيظ وتجويد");
    setTeacherZoom("");
    setEditingTeacherId(null);
  };

  const handleSaveTeacher = (e) => {
    e.preventDefault();
    if (!teacherName.trim()) {
      showToast("يرجى إدخال اسم المعلم", "warning");
      return;
    }
    const cleanZoom = teacherZoom.trim();

    if (editingTeacherId) {
      setState((prev) => {
        const updatedTeachers = prev.teachers.map((t) =>
          t.id === editingTeacherId
            ? {
                ...t,
                name: teacherName.trim(),
                phone: teacherPhone.trim(),
                specialty: teacherSpecialty.trim() || "تحفيظ وتجويد",
                zoomUrl: cleanZoom,
              }
            : t
        );
        // Also update students assigned to this teacher if they didn't set a custom zoom
        const updatedStudents = prev.students.map((s) => {
          if (s.teacherId === editingTeacherId && !s.hasCustomZoom) {
            return { ...s, zoomUrl: cleanZoom };
          }
          return s;
        });
        return {
          ...prev,
          teachers: updatedTeachers,
          students: updatedStudents,
        };
      });
      showToast("تم تحديث بيانات المعلم ورابط الزوم الثابت بنجاح", "success");
      resetTeacherForm();
      return;
    }

    const newTeacher = {
      id: `tch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      code: generateCode("TCH"),
      name: teacherName.trim(),
      phone: teacherPhone.trim(),
      specialty: teacherSpecialty.trim() || "تحفيظ وتجويد",
      zoomUrl: cleanZoom,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));
    showToast(`تم إضافة المعلم (${newTeacher.name}) بكود: ${newTeacher.code}`, "success");
    resetTeacherForm();
  };

  const handleEditTeacher = (tch) => {
    setEditingTeacherId(tch.id);
    setTeacherName(tch.name || "");
    setTeacherPhone(tch.phone || "");
    setTeacherSpecialty(tch.specialty || "تحفيظ وتجويد");
    setTeacherZoom(tch.zoomUrl || "");
  };

  const handleDeleteTeacher = (id) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
      students: prev.students.map((s) =>
        s.teacherId === id ? { ...s, teacherId: "" } : s
      ),
    }));
    if (expandedTeacherId === id) setExpandedTeacherId(null);
    if (editingTeacherId === id) resetTeacherForm();
    showToast("تم حذف المعلم", "info");
  };

  // Student CRUD (automatically inherits teacher's fixed Zoom link)
  const resetStudentForm = () => {
    setStudentName("");
    setStudentAge("");
    setStudentPhone("");
    setStudentParentPhone("");
    setStudentTeacherId("");
    setStudentZoom("");
    setStudentZoomCustom(false);
    setEditingStudentId(null);
  };

  const handleSaveStudent = (e) => {
    e.preventDefault();
    if (!studentName.trim()) {
      showToast("يرجى إدخال اسم الطالب", "warning");
      return;
    }

    const assignedTeacher = getTeacherById(studentTeacherId);
    const resolvedZoom =
      studentZoom.trim() || assignedTeacher?.zoomUrl?.trim() || "";

    if (editingStudentId) {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === editingStudentId
            ? {
                ...s,
                name: studentName.trim(),
                age: studentAge.trim(),
                phone: studentPhone.trim(),
                parentPhone: studentParentPhone.trim(),
                teacherId: studentTeacherId,
                zoomUrl: resolvedZoom,
                hasCustomZoom:
                  Boolean(studentZoom.trim()) &&
                  studentZoom.trim() !== (assignedTeacher?.zoomUrl?.trim() || ""),
              }
            : s
        ),
      }));
      showToast("تم تحديث بيانات الطالب ورابط الزوم الخاص به بنجاح", "success");
      resetStudentForm();
      return;
    }

    const newStudent = {
      id: `std_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      code: generateCode("STD"),
      parentCode: generateCode("PRT"),
      name: studentName.trim(),
      age: studentAge.trim(),
      phone: studentPhone.trim(),
      parentPhone: studentParentPhone.trim(),
      teacherId: studentTeacherId,
      zoomUrl: resolvedZoom,
      hasCustomZoom:
        Boolean(studentZoom.trim()) &&
        studentZoom.trim() !== (assignedTeacher?.zoomUrl?.trim() || ""),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
    }));
    showToast(
      `تم إضافة الطالب (${newStudent.name}) — كود الطالب: ${newStudent.code} | كود ولي الأمر: ${newStudent.parentCode}`,
      "success"
    );
    resetStudentForm();
  };

  const handleEditStudent = (std) => {
    setEditingStudentId(std.id);
    setStudentName(std.name || "");
    setStudentAge(std.age || "");
    setStudentPhone(std.phone || "");
    setStudentParentPhone(std.parentPhone || "");
    setStudentTeacherId(std.teacherId || "");
    setStudentZoom(getStudentZoomLink(std));
    setStudentZoomCustom(Boolean(std.hasCustomZoom));
  };

  const handleDeleteStudent = (id) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      sessions: prev.sessions.filter((sess) => sess.studentId !== id),
      records: prev.records.filter((r) => r.studentId !== id),
    }));
    if (expandedStudentId === id) setExpandedStudentId(null);
    if (editingStudentId === id) resetStudentForm();
    showToast("تم حذف الطالب وسجلاته", "info");
  };

  // Teacher / Student / Parent code logins
  const handleTeacherCodeLogin = (e) => {
    e.preventDefault();
    const code = teacherCodeInput.trim().toUpperCase();
    const found = state.teachers.find((t) => t.code.toUpperCase() === code);
    if (found) {
      setLoggedInTeacherId(found.id);
      setAuthError("");
      const firstStudent = state.students.find((s) => s.teacherId === found.id);
      if (firstStudent) setSessionStudentId(firstStudent.id);
      showToast(`أهلاً بك يا معلم ${found.name}`, "success");
    } else {
      setAuthError("كود المعلم غير موجود، تأكد من الكود أو أعد المحاولة.");
    }
  };

  const handleStudentCodeLogin = (e) => {
    e.preventDefault();
    const code = studentCodeInput.trim().toUpperCase();
    const found = state.students.find((s) => s.code.toUpperCase() === code);
    if (found) {
      setLoggedInStudentId(found.id);
      setAuthError("");
      showToast(`أهلاً بك يا ${found.name}`, "success");
    } else {
      setAuthError("كود الطالب غير موجود، تأكد من الكود أو أعد المحاولة.");
    }
  };

  const handleParentCodeLogin = (e) => {
    e.preventDefault();
    const code = parentCodeInput.trim().toUpperCase();
    const found =
      state.students.find((s) => (s.parentCode || "").toUpperCase() === code) ||
      state.students.find((s) => s.code.toUpperCase() === code);
    if (found) {
      setLoggedInParentStudentId(found.id);
      setAuthError("");
      showToast(`تم فتح ملف المتابعة الخاص بالطالب ${found.name}`, "success");
    } else {
      setAuthError("كود ولي الأمر غير موجود، تأكد من الكود أو أعد المحاولة.");
    }
  };

  // Start Zoom session (for Teacher or Student/Parent)
  const startZoomSession = ({ actorRole, teacherId, studentId, zoomUrl }) => {
    const cleanUrl = (zoomUrl || "").trim();
    if (!cleanUrl) {
      showToast("لم يتم تحديد رابط زوم ثابت بعد؛ يرجى إضافته من الإدارة أو المعلم.", "warning");
      return;
    }
    if (!isValidUrl(cleanUrl)) {
      showToast("تأكد أن رابط الزوم يبدأ بـ https:// أو http://", "warning");
      return;
    }

    const sessionRecord = {
      id: `live_${Date.now()}`,
      actorRole,
      teacherId: teacherId || "",
      studentId: studentId || "",
      zoomUrl: cleanUrl,
      startedAt: Date.now(),
    };
    setLiveSession(sessionRecord);

    // Also create a scheduled/active session entry if teacher starts it
    if (actorRole === "teacher" && teacherId) {
      const newSess = {
        id: `sess_${Date.now()}`,
        teacherId,
        studentId: studentId || "",
        scheduledAt: new Date().toISOString(),
        zoomUrl: cleanUrl,
        status: "active",
      };
      setState((prev) => ({
        ...prev,
        sessions: [newSess, ...prev.sessions],
      }));
    }

    window.open(cleanUrl, "_blank", "noopener,noreferrer");
  };

  const finishLiveSession = () => {
    if (!liveSession) return;
    const elapsedMins = Math.max(
      1,
      Math.round((Date.now() - liveSession.startedAt) / 60000)
    );

    if (liveSession.actorRole === "teacher" && liveSession.teacherId) {
      const tch = getTeacherById(liveSession.teacherId);
      const std = getStudentById(liveSession.studentId);
      const record = {
        id: `rec_${Date.now()}`,
        teacherId: liveSession.teacherId,
        teacherName: tch?.name || "معلم",
        studentId: liveSession.studentId || "",
        studentName: std?.name || "حصة عامة",
        date: new Date().toISOString(),
        durationMins: elapsedMins,
        attendance: "present",
        topic: "حصة مباشرة عبر زوم",
        homework: "",
        notes: `تم إنهاء الحصة المباشرة تلقائياً (${elapsedMins} دقيقة)`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        records: [record, ...prev.records],
      }));
      showToast(`تم إنهاء الحصة وتسجيل ${elapsedMins} دقيقة في سجل المعلم`, "success");
    } else {
      showToast("تم إنهاء جلسة الزوم", "info");
    }
    setLiveSession(null);
  };

  // Schedule upcoming session with 5-minute reminder
  const handleScheduleSession = (e, teacherId) => {
    e.preventDefault();
    const tch = getTeacherById(teacherId);
    const std = getStudentById(sessionStudentId);
    const zoomToUse = getStudentZoomLink(std) || tch?.zoomUrl || "";

    if (!sessionDateTime) {
      showToast("اختر موعد الحصة أولاً", "warning");
      return;
    }

    const newSession = {
      id: `sess_${Date.now()}`,
      teacherId,
      studentId: sessionStudentId,
      scheduledAt: new Date(sessionDateTime).toISOString(),
      zoomUrl: zoomToUse,
      status: "upcoming",
    };

    setState((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    setSessionDateTime("");
    showToast("تم جدولة الحصة وتفعيل تنبيه ما قبل الموعد بـ 5 دقائق", "success");
  };

  // Log attendance, duration, homework & report
  const handleAddRecord = (e, teacherId) => {
    e.preventDefault();
    const tch = getTeacherById(teacherId);
    const std = getStudentById(sessionStudentId);

    if (!std) {
      showToast("اختر الطالب لتسجيل الحصة والتقرير", "warning");
      return;
    }

    const mins = Math.max(0, Number(sessionDurationMins) || 0);
    const newRecord = {
      id: `rec_${Date.now()}`,
      teacherId,
      teacherName: tch?.name || "معلم",
      studentId: std.id,
      studentName: std.name,
      date: sessionDateTime ? new Date(sessionDateTime).toISOString() : new Date().toISOString(),
      durationMins: sessionAttendance === "absent" ? 0 : mins,
      attendance: sessionAttendance,
      topic: sessionTopic.trim() || "متابعة حفظ ومراجعة",
      homework: sessionHomework.trim(),
      notes: sessionNotes.trim(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      records: [newRecord, ...prev.records],
    }));

    setSessionTopic("");
    setSessionHomework("");
    setSessionNotes("");
    showToast(`تم حفظ تقرير الحصة وحضور الطالب (${std.name})`, "success");
  };

  const buildStudentReportText = (student) => {
    if (!student) return "";
    const tch = getTeacherById(student.teacherId);
    const stdRecords = state.records.filter((r) => r.studentId === student.id);
    const presentCount = stdRecords.filter((r) => r.attendance === "present").length;
    const absentCount = stdRecords.filter((r) => r.attendance === "absent").length;
    const totalMins = stdRecords.reduce(
      (sum, r) => sum + (Number(r.durationMins) || 0),
      0
    );
    const latest = stdRecords[0];

    return [
      `📖 تقرير متابعة — منصة مركز رسالة القرآن التعليمية`,
      `• الطالب: ${student.name} (كود: ${student.code})`,
      `• المعلم: ${tch?.name || "غير محدد"}`,
      `• رابط الزوم الثابت: ${getStudentZoomLink(student) || "غير مضاف"}`,
      `• إجمالي الحصص: ${stdRecords.length} | حضور: ${presentCount} | غياب: ${absentCount}`,
      `• إجمالي مدة الحصص: ${formatDuration(totalMins)}`,
      latest ? `• آخر حصة: ${latest.topic || "متابعة"} (${formatDateTimeDisplay(latest.date)})` : "",
      latest?.homework ? `• الواجب المطلوب: ${latest.homework}` : "",
      latest?.notes ? `• ملاحظات المعلم: ${latest.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const handleShareReport = async (student) => {
    const reportText = buildStudentReportText(student);
    if (!reportText) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `تقرير الطالب ${student.name}`,
          text: reportText,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    copyToClipboard(reportText);
  };

  // Filtered lists for Admin
  const filteredTeachers = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return state.teachers;
    return state.teachers.filter(
      (t) =>
        (t.name || "").toLowerCase().includes(q) ||
        (t.code || "").toLowerCase().includes(q) ||
        (t.specialty || "").toLowerCase().includes(q)
    );
  }, [state.teachers, adminSearch]);

  const filteredStudents = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return state.students;
    return state.students.filter((s) => {
      const tch = getTeacherById(s.teacherId);
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.code || "").toLowerCase().includes(q) ||
        (s.parentCode || "").toLowerCase().includes(q) ||
        (tch?.name || "").toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.students, state.teachers, adminSearch]);

  const loggedInTeacher = useMemo(
    () => state.teachers.find((t) => t.id === loggedInTeacherId) || null,
    [state.teachers, loggedInTeacherId]
  );

  const loggedInStudent = useMemo(
    () => state.students.find((s) => s.id === loggedInStudentId) || null,
    [state.students, loggedInStudentId]
  );

  const loggedInParentStudent = useMemo(
    () => state.students.find((s) => s.id === loggedInParentStudentId) || null,
    [state.students, loggedInParentStudentId]
  );

  const liveElapsedMinutes = liveSession
    ? Math.max(0, Math.floor((nowTick - liveSession.startedAt) / 60000))
    : 0;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-stone-100 text-stone-800 font-sans selection:bg-emerald-200 selection:text-emerald-950"
    >
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 max-w-md">
          <div
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-md transition-all ${
              toast.type === "success"
                ? "bg-emerald-900 text-emerald-50 border-emerald-700"
                : toast.type === "warning"
                ? "bg-amber-900 text-amber-50 border-amber-700"
                : toast.type === "info"
                ? "bg-slate-900 text-slate-50 border-slate-700"
                : "bg-stone-900 text-white border-stone-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
            ) : toast.type === "warning" ? (
              <AlertCircle className="w-5 h-5 text-amber-300 shrink-0" />
            ) : (
              <Bell className="w-5 h-5 text-sky-300 shrink-0" />
            )}
            <span className="leading-relaxed">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-teal-900 text-white shadow-lg border-b border-emerald-800/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Brand Title */}
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center shadow-inner">
                <BookOpen className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  منصة مركز رسالة القرآن التعليمية
                </h1>
                <p className="text-xs text-emerald-200/90 mt-0.5">
                  تحفيظ • تجويد • متابعة فورية (center@resalat-alquran.org)
                </p>
              </div>
            </div>

            {/* Cloud Sync Status & Manual Sync */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                  cloudStatus === "online"
                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                    : cloudStatus === "saving"
                    ? "bg-sky-500/20 text-sky-200 border-sky-400/40"
                    : cloudStatus === "checking"
                    ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                    : "bg-amber-500/20 text-amber-200 border-amber-400/40"
                }`}
              >
                {cloudStatus === "online" ? (
                  <>
                    <Cloud className="w-4 h-4 text-emerald-300" />
                    <span>محفوظ أونلاين</span>
                  </>
                ) : cloudStatus === "saving" ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-sky-300 animate-spin" />
                    <span>جاري المزامنة...</span>
                  </>
                ) : cloudStatus === "checking" ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                    <span>جاري التحقق من الاتصال...</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-4 h-4 text-amber-300" />
                    <span>وضع محلي (تحقق من الاتصال)</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => syncFromCloud(false)}
                title="تحديث البيانات من السحابة"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 px-3 py-1.5 text-xs font-medium text-emerald-50 border border-white/15 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>مزامنة</span>
              </button>

              {lastSyncTime && cloudStatus === "online" && (
                <span className="hidden lg:inline text-[11px] text-emerald-200/75">
                  آخر مزامنة:{" "}
                  {lastSyncTime.toLocaleTimeString("ar-EG", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
          </div>

          {/* Role Navigation Tabs */}
          <nav className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: "student", label: "طالب", icon: GraduationCap },
              { id: "parent", label: "ولي أمر", icon: Users },
              { id: "teacher", label: "معلم", icon: UserCheck },
              { id: "admin", label: "الإدارة", icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeRole === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveRole(tab.id);
                    setAuthError("");
                  }}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-amber-400 text-emerald-950 shadow-md shadow-amber-950/20"
                      : "bg-white/10 text-emerald-50 hover:bg-white/15 border border-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active Live Zoom Session Banner */}
      {liveSession && (
        <div className="bg-amber-50 border-b border-amber-300">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-3 w-3 rounded-full bg-emerald-600 animate-ping" />
              <div className="text-sm font-semibold text-amber-950">
                حصة زوم جارية الآن • المدة المنقضية:{" "}
                <span className="font-bold text-emerald-800">
                  {liveElapsedMinutes} دقيقة
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={liveSession.zoomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-bold transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح نافذة زوم</span>
              </a>
              <button
                type="button"
                onClick={finishLiveSession}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>إنهاء الحصة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* ================= STUDENT VIEW ================= */}
        {activeRole === "student" && (
          <section className="space-y-6">
            {!loggedInStudent ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول الطالب بالكود
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل الكود الخاص بك لعرض حصصك، رابط الزوم الثابت، وواجباتك.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleStudentCodeLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود الطالب
                    </label>
                    <input
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => setStudentCodeInput(e.target.value)}
                      placeholder="مثال: STD-12345"
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    دخول
                  </button>
                </form>
              </div>
            ) : (
              <StudentPortalView
                student={loggedInStudent}
                teacher={getTeacherById(loggedInStudent.teacherId)}
                zoomUrl={getStudentZoomLink(loggedInStudent)}
                records={state.records.filter((r) => r.studentId === loggedInStudent.id)}
                sessions={state.sessions.filter((s) => s.studentId === loggedInStudent.id)}
                onStartZoom={() =>
                  startZoomSession({
                    actorRole: "student",
                    teacherId: loggedInStudent.teacherId,
                    studentId: loggedInStudent.id,
                    zoomUrl: getStudentZoomLink(loggedInStudent),
                  })
                }
                onShareReport={() => handleShareReport(loggedInStudent)}
                onLogout={() => {
                  setLoggedInStudentId(null);
                  setStudentCodeInput("");
                }}
              />
            )}
          </section>
        )}

        {/* ================= PARENT VIEW ================= */}
        {activeRole === "parent" && (
          <section className="space-y-6">
            {!loggedInParentStudent ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      متابعة ولي الأمر
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل كود ولي الأمر لمتابعة الحضور، الواجبات، رابط الزوم، ومشاركة التقرير.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleParentCodeLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود ولي الأمر
                    </label>
                    <input
                      type="text"
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="مثال: PRT-12345"
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    عرض ملف المتابعة
                  </button>
                </form>
              </div>
            ) : (
              <StudentPortalView
                student={loggedInParentStudent}
                teacher={getTeacherById(loggedInParentStudent.teacherId)}
                zoomUrl={getStudentZoomLink(loggedInParentStudent)}
                records={state.records.filter(
                  (r) => r.studentId === loggedInParentStudent.id
                )}
                sessions={state.sessions.filter(
                  (s) => s.studentId === loggedInParentStudent.id
                )}
                isParentView
                onStartZoom={() =>
                  startZoomSession({
                    actorRole: "parent",
                    teacherId: loggedInParentStudent.teacherId,
                    studentId: loggedInParentStudent.id,
                    zoomUrl: getStudentZoomLink(loggedInParentStudent),
                  })
                }
                onShareReport={() => handleShareReport(loggedInParentStudent)}
                onLogout={() => {
                  setLoggedInParentStudentId(null);
                  setParentCodeInput("");
                }}
              />
            )}
          </section>
        )}

        {/* ================= TEACHER VIEW ================= */}
        {activeRole === "teacher" && (
          <section className="space-y-6">
            {!loggedInTeacher ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول المعلم بالكود
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل الكود الذي أرسلته لك الإدارة لعرض طلابك وإدارة الحلقات والتقارير.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleTeacherCodeLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود المعلم
                    </label>
                    <input
                      type="text"
                      value={teacherCodeInput}
                      onChange={(e) => setTeacherCodeInput(e.target.value)}
                      placeholder="مثال: TCH-81093"
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    دخول
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Teacher Top Profile & Zoom Card */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 px-3 py-1 text-xs font-bold">
                          <UserCheck className="w-3.5 h-3.5" />
                          المعلم: {loggedInTeacher.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-700 px-3 py-1 text-xs font-mono font-semibold">
                          {loggedInTeacher.code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-semibold">
                          {loggedInTeacher.specialty || "تحفيظ وتجويد"}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 pt-1">
                        رابط الزوم الثابت:{" "}
                        <span className="font-mono text-stone-700 break-all">
                          {loggedInTeacher.zoomUrl || "غير مضاف حالياً"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          startZoomSession({
                            actorRole: "teacher",
                            teacherId: loggedInTeacher.id,
                            studentId: sessionStudentId,
                            zoomUrl: loggedInTeacher.zoomUrl,
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-bold shadow-sm transition"
                      >
                        <Video className="w-4 h-4" />
                        <span>بدء الحصة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setLoggedInTeacherId(null);
                          setTeacherCodeInput("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2.5 text-xs font-bold transition"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>خروج</span>
                      </button>
                    </div>
                  </div>

                  {/* Teacher Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-stone-100">
                    <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-4">
                      <div className="text-xs text-emerald-800 font-semibold">
                        إجمالي الساعات
                      </div>
                      <div className="text-base font-bold text-emerald-950 mt-1">
                        {formatDuration(getTeacherMinutesTotal(loggedInTeacher.id))}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-teal-50/70 border border-teal-100 p-4">
                      <div className="text-xs text-teal-800 font-semibold">
                        ساعات هذا الشهر
                      </div>
                      <div className="text-base font-bold text-teal-950 mt-1">
                        {formatDuration(
                          getTeacherMinutesThisMonth(loggedInTeacher.id)
                        )}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-amber-50/70 border border-amber-100 p-4">
                      <div className="text-xs text-amber-800 font-semibold">
                        الطلاب التابعون للمعلم
                      </div>
                      <div className="text-base font-bold text-amber-950 mt-1">
                        {
                          state.students.filter(
                            (s) => s.teacherId === loggedInTeacher.id
                          ).length
                        }{" "}
                        طالب
                      </div>
                    </div>
                  </div>
                </div>

                {/* Teacher Students & Quick Zoom */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6">
                  <h3 className="text-base font-bold text-stone-900 mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-700" />
                    <span>الطلاب التابعون لك</span>
                  </h3>

                  {state.students.filter((s) => s.teacherId === loggedInTeacher.id)
                    .length === 0 ? (
                    <p className="text-sm text-stone-500 bg-stone-50 rounded-2xl p-4 border border-stone-200/70">
                      لا يوجد طلاب مسجلون تحت حسابك حالياً.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {state.students
                        .filter((s) => s.teacherId === loggedInTeacher.id)
                        .map((std) => {
                          const zLink =
                            getStudentZoomLink(std) || loggedInTeacher.zoomUrl;
                          return (
                            <div
                              key={std.id}
                              className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 flex flex-col justify-between gap-3"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-stone-900">
                                    {std.name}
                                  </span>
                                  <span className="text-xs font-mono bg-white border border-stone-200 rounded-lg px-2.5 py-1 text-stone-700">
                                    {std.code}
                                  </span>
                                </div>
                                <p className="text-xs text-stone-500 mt-1">
                                  كود ولي الأمر:{" "}
                                  <span className="font-mono font-semibold text-stone-700">
                                    {std.parentCode || "—"}
                                  </span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2 pt-2 border-t border-stone-200/70">
                                <button
                                  type="button"
                                  onClick={() =>
                                    startZoomSession({
                                      actorRole: "teacher",
                                      teacherId: loggedInTeacher.id,
                                      studentId: std.id,
                                      zoomUrl: zLink,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs font-bold transition"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  <span>بدء الحصة</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleShareReport(std)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 px-3 py-2 text-xs font-bold transition"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                  <span>مشاركة التقرير</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                {/* Schedule Session & Log Attendance/Homework */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Schedule Upcoming Session */}
                  <form
                    onSubmit={(e) => handleScheduleSession(e, loggedInTeacher.id)}
                    className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4"
                  >
                    <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                      <Bell className="w-5 h-5 text-amber-600" />
                      <span>جدولة حصة وتنبيه قبل 5 دقائق</span>
                    </h3>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        اختر الطالب
                      </label>
                      <select
                        value={sessionStudentId}
                        onChange={(e) => setSessionStudentId(e.target.value)}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm"
                      >
                        <option value="">حصة عامة / جميع طلابي</option>
                        {state.students
                          .filter((s) => s.teacherId === loggedInTeacher.id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.code})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        موعد الحصة
                      </label>
                      <input
                        type="datetime-local"
                        value={sessionDateTime}
                        onChange={(e) => setSessionDateTime(e.target.value)}
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold py-2.5 text-sm transition"
                    >
                      حفظ موعد الحصة
                    </button>
                  </form>

                  {/* Log Attendance & Report */}
                  <form
                    onSubmit={(e) => handleAddRecord(e, loggedInTeacher.id)}
                    className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4"
                  >
                    <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-700" />
                      <span>تسجيل حضور، مدة، وواجب الطالب</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          الطالب
                        </label>
                        <select
                          value={sessionStudentId}
                          onChange={(e) => setSessionStudentId(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                        >
                          <option value="">اختر طالباً</option>
                          {state.students
                            .filter((s) => s.teacherId === loggedInTeacher.id)
                            .map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          الحضور
                        </label>
                        <select
                          value={sessionAttendance}
                          onChange={(e) => setSessionAttendance(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                        >
                          <option value="present">حاضر</option>
                          <option value="late">متأخر</option>
                          <option value="absent">غائب</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          مدة الحصة (بالدقائق)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={sessionDurationMins}
                          onChange={(e) => setSessionDurationMins(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          موضوع الحصة / السورة
                        </label>
                        <input
                          type="text"
                          value={sessionTopic}
                          onChange={(e) => setSessionTopic(e.target.value)}
                          placeholder="مثال: سورة الملك (1 - 10)"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        الواجب المطلوب
                      </label>
                      <input
                        type="text"
                        value={sessionHomework}
                        onChange={(e) => setSessionHomework(e.target.value)}
                        placeholder="مثال: حفظ الوجه الثاني + مراجعة"
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        ملاحظات للمتابعة
                      </label>
                      <input
                        type="text"
                        value={sessionNotes}
                        onChange={(e) => setSessionNotes(e.target.value)}
                        placeholder="ملاحظات التجويد أو الأداء..."
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-2.5 text-sm transition"
                    >
                      حفظ السجل والتقرير
                    </button>
                  </form>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= ADMIN VIEW ================= */}
        {activeRole === "admin" && (
          <section className="space-y-6">
            {!adminUnlocked ? (
              <div className="max-w-md mx-auto bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-900 text-amber-300 flex items-center justify-center">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول الإدارة
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل كلمة مرور الإدارة لإدارة المعلمين والطلاب والأكواد.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كلمة المرور
                    </label>
                    <input
                      type="password"
                      value={adminPassInput}
                      onChange={(e) => setAdminPassInput(e.target.value)}
                      placeholder="أدخل كلمة مرور الإدارة"
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 focus:bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  {adminPassError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700">
                      {adminPassError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold py-3 text-sm transition"
                  >
                    دخول لوحة الإدارة
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Admin Summary Bar */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="grid grid-cols-3 gap-3 sm:gap-5 flex-1">
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-3.5">
                      <div className="text-xs text-emerald-700 font-semibold">
                        المعلمون
                      </div>
                      <div className="text-xl font-extrabold text-emerald-950 mt-0.5">
                        {state.teachers.length}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-teal-50 border border-teal-100 p-3.5">
                      <div className="text-xs text-teal-700 font-semibold">
                        الطلاب
                      </div>
                      <div className="text-xl font-extrabold text-teal-950 mt-0.5">
                        {state.students.length}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-amber-50 border border-amber-100 p-3.5">
                      <div className="text-xs text-amber-800 font-semibold">
                        الحصص المسجلة
                      </div>
                      <div className="text-xl font-extrabold text-amber-950 mt-0.5">
                        {state.records.length}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="relative flex-1 md:w-64">
                      <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="بحث بالاسم أو الكود..."
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 pr-9 pl-3 py-2 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminUnlocked(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2 text-xs font-bold transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>قفل</span>
                    </button>
                  </div>
                </div>

                {/* Add / Edit Teacher & Student Forms */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Teacher Form */}
                  <form
                    onSubmit={handleSaveTeacher}
                    className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-emerald-700" />
                        <span>
                          {editingTeacherId ? "تعديل بيانات معلم" : "إضافة معلم جديد"}
                        </span>
                      </h3>
                      {editingTeacherId && (
                        <button
                          type="button"
                          onClick={resetTeacherForm}
                          className="text-xs font-bold text-stone-500 hover:text-stone-800"
                        >
                          إلغاء التعديل
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          اسم المعلم *
                        </label>
                        <input
                          type="text"
                          value={teacherName}
                          onChange={(e) => setTeacherName(e.target.value)}
                          placeholder="مثال: الشيخ أحمد محمود"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          التخصص
                        </label>
                        <input
                          type="text"
                          value={teacherSpecialty}
                          onChange={(e) => setTeacherSpecialty(e.target.value)}
                          placeholder="تحفيظ وتجويد"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          رقم الهاتف
                        </label>
                        <input
                          type="text"
                          value={teacherPhone}
                          onChange={(e) => setTeacherPhone(e.target.value)}
                          placeholder="01xxxxxxxxx"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          رابط الزوم الثابت للمعلم
                        </label>
                        <input
                          type="url"
                          value={teacherZoom}
                          onChange={(e) => setTeacherZoom(e.target.value)}
                          placeholder="https://zoom.us/j/..."
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-2.5 text-sm transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {editingTeacherId ? "حفظ تعديلات المعلم" : "إضافة المعلم وتوليد كود"}
                      </span>
                    </button>
                  </form>

                  {/* Student Form (with Teacher's Fixed Zoom Link) */}
                  <form
                    onSubmit={handleSaveStudent}
                    className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-teal-700" />
                        <span>
                          {editingStudentId ? "تعديل بيانات طالب" : "إضافة طالب جديد"}
                        </span>
                      </h3>
                      {editingStudentId && (
                        <button
                          type="button"
                          onClick={resetStudentForm}
                          className="text-xs font-bold text-stone-500 hover:text-stone-800"
                        >
                          إلغاء التعديل
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          اسم الطالب *
                        </label>
                        <input
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="مثال: يوسف محمد"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          المعلم المسؤول
                        </label>
                        <select
                          value={studentTeacherId}
                          onChange={(e) => {
                            setStudentTeacherId(e.target.value);
                            setStudentZoomCustom(false);
                          }}
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          <option value="">اختر المعلم</option>
                          {state.teachers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          العمر
                        </label>
                        <input
                          type="text"
                          value={studentAge}
                          onChange={(e) => setStudentAge(e.target.value)}
                          placeholder="مثال: 10 سنوات"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          رقم الطالب
                        </label>
                        <input
                          type="text"
                          value={studentPhone}
                          onChange={(e) => setStudentPhone(e.target.value)}
                          placeholder="01xxxxxxxxx"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          رقم ولي الأمر
                        </label>
                        <input
                          type="text"
                          value={studentParentPhone}
                          onChange={(e) => setStudentParentPhone(e.target.value)}
                          placeholder="01xxxxxxxxx"
                          className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-stone-700">
                          رابط الزوم الثابت للطالب (يُربط تلقائياً برابط المعلم)
                        </label>
                        {studentTeacherId && (
                          <button
                            type="button"
                            onClick={() => {
                              const tch = getTeacherById(studentTeacherId);
                              setStudentZoom(tch?.zoomUrl || "");
                              setStudentZoomCustom(false);
                            }}
                            className="text-[11px] font-bold text-emerald-700 hover:underline"
                          >
                            مزامنة مع رابط المعلم
                          </button>
                        )}
                      </div>
                      <input
                        type="url"
                        value={studentZoom}
                        onChange={(e) => {
                          setStudentZoom(e.target.value);
                          setStudentZoomCustom(true);
                        }}
                        placeholder="يُضاف تلقائياً من رابط المعلم الثابت..."
                        className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold py-2.5 text-sm transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {editingStudentId
                          ? "حفظ تعديلات الطالب"
                          : "إضافة الطالب وتوليد الأكواد"}
                      </span>
                    </button>
                  </form>
                </div>

                {/* Teachers Roster & Details */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4">
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-emerald-700" />
                    <span>
                      المعلمون وساعات العمل (اضغط على اسم المعلم لعرض كل شيء يخصه)
                    </span>
                  </h3>

                  {filteredTeachers.length === 0 ? (
                    <p className="text-sm text-stone-500 bg-stone-50 rounded-2xl p-4 border border-stone-200/70">
                      لا يوجد معلمون مطابقون للبحث حالياً.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {filteredTeachers.map((tch) => {
                        const isExpanded = expandedTeacherId === tch.id;
                        const assignedStudents = state.students.filter(
                          (s) => s.teacherId === tch.id
                        );
                        return (
                          <div
                            key={tch.id}
                            className="rounded-2xl border border-stone-200 bg-stone-50/50 overflow-hidden"
                          >
                            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTeacherId(isExpanded ? null : tch.id)
                                }
                                className="flex items-center gap-3 text-right flex-1"
                              >
                                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                                  {tch.name?.charAt(0) || "م"}
                                </div>
                                <div>
                                  <div className="font-bold text-stone-900 flex items-center gap-2">
                                    <span>{tch.name}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-4 h-4 text-stone-400" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-stone-400" />
                                    )}
                                  </div>
                                  <div className="text-xs text-stone-500 mt-0.5">
                                    الساعات:{" "}
                                    <span className="font-semibold text-stone-700">
                                      {formatDuration(getTeacherMinutesTotal(tch.id))}
                                    </span>{" "}
                                    • الطلاب: {assignedStudents.length}
                                  </div>
                                </div>
                              </button>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(tch.code)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-800"
                                >
                                  {copiedCode === tch.code ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-stone-500" />
                                  )}
                                  <span>{tch.code}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditTeacher(tch)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>تعديل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTeacher(tch.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-4 pb-4 pt-2 border-t border-stone-200/80 bg-white space-y-3 text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div className="rounded-xl bg-stone-50 p-3 border border-stone-200/70">
                                    <div className="text-stone-500">إجمالي الساعات</div>
                                    <div className="font-bold text-stone-900 mt-1">
                                      {formatDuration(getTeacherMinutesTotal(tch.id))}
                                    </div>
                                  </div>
                                  <div className="rounded-xl bg-stone-50 p-3 border border-stone-200/70">
                                    <div className="text-stone-500">ساعات هذا الشهر</div>
                                    <div className="font-bold text-stone-900 mt-1">
                                      {formatDuration(
                                        getTeacherMinutesThisMonth(tch.id)
                                      )}
                                    </div>
                                  </div>
                                  <div className="rounded-xl bg-stone-50 p-3 border border-stone-200/70">
                                    <div className="text-stone-500">رابط زوم الثابت</div>
                                    <div className="font-mono text-emerald-800 break-all mt-1">
                                      {tch.zoomUrl || "غير محدد"}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Students Roster & Details */}
                <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4">
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-teal-700" />
                    <span>
                      الطلاب (اضغط على اسم الطالب لعرض كل شيء يخصه)
                    </span>
                  </h3>

                  {filteredStudents.length === 0 ? (
                    <p className="text-sm text-stone-500 bg-stone-50 rounded-2xl p-4 border border-stone-200/70">
                      لا يوجد طلاب مطابقون للبحث حالياً.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {filteredStudents.map((std) => {
                        const isExpanded = expandedStudentId === std.id;
                        const tch = getTeacherById(std.teacherId);
                        const zLink = getStudentZoomLink(std);
                        return (
                          <div
                            key={std.id}
                            className="rounded-2xl border border-stone-200 bg-stone-50/50 overflow-hidden"
                          >
                            <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedStudentId(isExpanded ? null : std.id)
                                }
                                className="flex items-center gap-3 text-right flex-1"
                              >
                                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold shrink-0">
                                  {std.name?.charAt(0) || "ط"}
                                </div>
                                <div>
                                  <div className="font-bold text-stone-900 flex items-center gap-2">
                                    <span>{std.name}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-4 h-4 text-stone-400" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-stone-400" />
                                    )}
                                  </div>
                                  <div className="text-xs text-stone-500 mt-0.5">
                                    المعلم:{" "}
                                    <span className="font-semibold text-stone-700">
                                      {tch?.name || "غير محدد"}
                                    </span>{" "}
                                    • الزوم:{" "}
                                    <span className="text-emerald-700 font-semibold">
                                      {zLink ? "مرتبط وجاهز" : "غير مضاف"}
                                    </span>
                                  </div>
                                </div>
                              </button>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(std.code)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-800"
                                >
                                  <span>طالب: {std.code}</span>
                                </button>
                                {std.parentCode && (
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(std.parentCode)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-700"
                                  >
                                    <span>ولي أمر: {std.parentCode}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleEditStudent(std)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>تعديل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStudent(std.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="px-4 pb-4 pt-2 border-t border-stone-200/80 bg-white text-xs space-y-2">
                                <div>
                                  <span className="text-stone-500">
                                    رابط الزوم الثابت للطالب:
                                  </span>{" "}
                                  <span className="font-mono text-emerald-800 break-all">
                                    {zLink || "غير محدد"}
                                  </span>
                                </div>
                                {std.parentPhone && (
                                  <div>
                                    <span className="text-stone-500">
                                      هاتف ولي الأمر:
                                    </span>{" "}
                                    <span className="font-semibold text-stone-800">
                                      {std.parentPhone}
                                    </span>
                                  </div>
                                )}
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
      </main>
    </div>
  );
}

function StudentPortalView({
  student,
  teacher,
  zoomUrl,
  records,
  sessions,
  isParentView = false,
  onStartZoom,
  onShareReport,
  onLogout,
}) {
  const presentCount = records.filter((r) => r.attendance === "present").length;
  const absentCount = records.filter((r) => r.attendance === "absent").length;
  const totalMins = records.reduce(
    (sum, r) => sum + (Number(r.durationMins) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Student / Parent Header Card with Fixed Zoom Button */}
      <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 px-3 py-1 text-xs font-bold">
                <GraduationCap className="w-3.5 h-3.5" />
                {isParentView ? `ملف الطالب: ${student.name}` : `الطالب: ${student.name}`}
              </span>
              <span className="inline-flex items-center rounded-full bg-stone-100 text-stone-700 px-3 py-1 text-xs font-mono font-semibold">
                {student.code}
              </span>
              {teacher && (
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-semibold">
                  المعلم: {teacher.name}
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500">
              رابط الزوم الثابت للحصة:{" "}
              <span className="font-mono text-emerald-800 break-all">
                {zoomUrl || "لم يتم إضافته بعد"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartZoom}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-bold shadow-sm transition"
            >
              <Video className="w-4 h-4" />
              <span>بدء الحصة</span>
            </button>

            <button
              type="button"
              onClick={onShareReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 px-3.5 py-2.5 text-xs font-bold transition"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة التقرير</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2.5 text-xs font-bold transition"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-stone-100">
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-4">
            <div className="text-xs text-emerald-800 font-semibold">
              أيام الحضور
            </div>
            <div className="text-lg font-extrabold text-emerald-950 mt-1">
              {presentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-4">
            <div className="text-xs text-rose-800 font-semibold">أيام الغياب</div>
            <div className="text-lg font-extrabold text-rose-950 mt-1">
              {absentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50/70 border border-amber-100 p-4">
            <div className="text-xs text-amber-800 font-semibold">
              إجمالي مدة الحصص
            </div>
            <div className="text-lg font-extrabold text-amber-950 mt-1">
              {formatDuration(totalMins)}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Sessions */}
      {sessions.length > 0 && (
        <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-3">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            <span>الحصص المجدولة</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 flex items-center justify-between gap-3"
              >
                <div className="text-xs space-y-1">
                  <div className="font-bold text-stone-900">
                    {formatDateTimeDisplay(sess.scheduledAt)}
                  </div>
                  <div className="text-stone-500">
                    تنبيه تلقائي قبل الموعد بـ 5 دقائق
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStartZoom}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 text-xs font-bold shrink-0"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>بدء الحصة</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Records, Homework & Notes */}
      <div className="bg-white rounded-3xl shadow-sm border border-stone-200/90 p-6 space-y-4">
        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-emerald-700" />
          <span>سجل الحصص والواجبات والتقارير</span>
        </h3>

        {records.length === 0 ? (
          <p className="text-sm text-stone-500 bg-stone-50 rounded-2xl p-4 border border-stone-200/70">
            لا توجد تقارير حصص مسجلة حتى الآن.
          </p>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-stone-900">
                    {rec.topic || "حصة متابعة"}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                      rec.attendance === "present"
                        ? "bg-emerald-100 text-emerald-800"
                        : rec.attendance === "late"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {rec.attendance === "present"
                      ? "حاضر"
                      : rec.attendance === "late"
                      ? "متأخر"
                      : "غائب"}
                  </span>
                </div>
                <div className="text-xs text-stone-500">
                  التاريخ: {formatDateTimeDisplay(rec.date)} • المدة:{" "}
                  {formatDuration(rec.durationMins)}
                </div>
                {rec.homework && (
                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                    <span className="font-bold text-emerald-900">الواجب: </span>
                    {rec.homework}
                  </div>
                )}
                {rec.notes && (
                  <div className="text-xs text-stone-600">
                    <span className="font-semibold">ملاحظات: </span>
                    {rec.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
