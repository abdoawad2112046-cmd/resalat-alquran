import React, { useEffect, useState } from "react";

const STORAGE_CODES_KEY = "resalat_alquran_issued_codes_v3";
const STORAGE_LESSONS_KEY = "resalat_alquran_lessons_v3";
const STORAGE_STUDENTS_KEY = "resalat_alquran_students_v3";

// كلمات السر الخاصة بالمدير
const MANAGER_PASSWORDS = ["ADMIN-2026", "ADMIN-2026-B"];

// رابط زوم افتراضي في حال عدم وضع رابط مخصص للحصة
const DEFAULT_ZOOM_URL = "https://zoom.us/join";

const memberRoles = ["المعلم", "الطالب", "ولي الأمر"];

function generateRandomCode(role) {
  const prefix =
    role === "المعلم" ? "TCH" : role === "الطالب" ? "STU" : "PAR";
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export default function App() {
  const [students, setStudents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STUDENTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // تجاهل
    }
    return [];
  });

  const [lessons, setLessons] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LESSONS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // تجاهل
    }
    return [];
  });

  const [issuedCodes, setIssuedCodes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CODES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // تجاهل
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(students));
    } catch {
      // تجاهل
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LESSONS_KEY, JSON.stringify(lessons));
    } catch {
      // تجاهل
    }
  }, [lessons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CODES_KEY, JSON.stringify(issuedCodes));
    } catch {
      // تجاهل
    }
  }, [issuedCodes]);

  // الدخول
  const [loginMode, setLoginMode] = useState("المدير");
  const [secretInput, setSecretInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // التنقل
  const [activeNav, setActiveNav] = useState("لوحة المعلومات");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");

  // نافذة تسجيل الواجب
  const [homeworkModalLesson, setHomeworkModalLesson] = useState(null);
  const [homeworkText, setHomeworkText] = useState("");
  const [studentEmailDraft, setStudentEmailDraft] = useState("");

  // إضافة حصة جديدة
  const [lessonDate, setLessonDate] = useState("");
  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [studentNameInput, setStudentNameInput] = useState("");
  const [studentEmailInput, setStudentEmailInput] = useState("");
  const [teacherNameInput, setTeacherNameInput] = useState("");
  const [teacherEmailInput, setTeacherEmailInput] = useState("");
  const [durationHoursInput, setDurationHoursInput] = useState("1");
  const [timeRangeInput, setTimeRangeInput] = useState("");
  const [zoomLinkInput, setZoomLinkInput] = useState("");

  // إضافة طالب جديد
  const [newStudentCode, setNewStudentCode] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentEmail, setNewStudentEmail] = useState("");
  const [newStudentTeacher, setNewStudentTeacher] = useState("");
  const [newStudentCircle, setNewStudentCircle] = useState("");

  // إدارة الأكواد
  const [newCodeRole, setNewCodeRole] = useState("الطالب");
  const [newCodeValue, setNewCodeValue] = useState(() =>
    generateRandomCode("الطالب")
  );
  const [newCodeLabel, setNewCodeLabel] = useState("");
  const [newCodeTeacher, setNewCodeTeacher] = useState("");
  const [newCodeCircle, setNewCodeCircle] = useState("");
  const [newCodeStudentCode, setNewCodeStudentCode] = useState("");
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const showNotice = (msg) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(""), 4000);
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
      setActiveNav("لوحة المعلومات");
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
      teacherName: matched.teacherName || "",
      circle: matched.circle || "",
      studentCode: matched.studentCode || "",
    });
    setSecretInput("");
    setActiveNav("لوحة المعلومات");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSecretInput("");
    setErrorMsg("");
    setHomeworkModalLesson(null);
    setSidebarOpen(false);
  };

  const handleAddLesson = (e) => {
    e.preventDefault();
    if (!studentNameInput.trim()) return;

    const hoursVal = Math.max(0, Number(durationHoursInput) || 0);
    const newLesson = {
      id: `lsn-${Date.now()}`,
      date: lessonDate.trim() || "بدون تاريخ",
      studentCode: studentCodeInput.trim() || String(Date.now()).slice(-6),
      studentName: studentNameInput.trim(),
      studentEmail: studentEmailInput.trim(),
      teacherName: teacherNameInput.trim(),
      teacherEmail: teacherEmailInput.trim(),
      hours: hoursVal,
      timeRange: timeRangeInput.trim(),
      zoomUrl: zoomLinkInput.trim() || DEFAULT_ZOOM_URL,
      status: "حضور أصلي", // حضور أصلي | ملغي | اعتذار الطالب | غياب محسوب على المعلم | غياب المعلم لا تحتسب
      homework: "",
      homeworkSentToEmail: "",
    };

    setLessons((prev) => [newLesson, ...prev]);
    setLessonDate("");
    setStudentCodeInput("");
    setStudentNameInput("");
    setStudentEmailInput("");
    setTeacherNameInput("");
    setTeacherEmailInput("");
    setDurationHoursInput("1");
    setTimeRangeInput("");
    setZoomLinkInput("");
    showNotice("تمت إضافة الحصة بنجاح");
  };

  // انضمام الدرس: يربط بين إيميل المعلم وإيميل الطالب ويفتح Zoom
  const handleJoinLessonZoom = (lesson) => {
    const baseUrl = (lesson.zoomUrl && lesson.zoomUrl.trim()) || DEFAULT_ZOOM_URL;
    const separator = baseUrl.includes("?") ? "&" : "?";
    const params = new URLSearchParams();
    if (lesson.teacherEmail) params.set("teacher_email", lesson.teacherEmail);
    if (lesson.studentEmail) params.set("student_email", lesson.studentEmail);
    const queryStr = params.toString();
    const finalUrl = queryStr ? `${baseUrl}${separator}${queryStr}` : baseUrl;

    window.open(finalUrl, "_blank", "noopener,noreferrer");
    showNotice(
      `جاري الانضمام للدرس عبر Zoom — المعلم: ${
        lesson.teacherEmail || "غير محدد"
      } | الطالب: ${lesson.studentEmail || "غير محدد"}`
    );
  };

  // فتح نافذة تسجيل الواجب وإرساله على الإيميل الرئيسي للطالب
  const openHomeworkModal = (lesson) => {
    setHomeworkModalLesson(lesson);
    setHomeworkText(lesson.homework || "");
    setStudentEmailDraft(lesson.studentEmail || "");
  };

  const handleSaveAndSendHomework = (e) => {
    e.preventDefault();
    if (!homeworkModalLesson) return;

    const cleanHomework = homeworkText.trim();
    const cleanEmail = studentEmailDraft.trim();

    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === homeworkModalLesson.id
          ? {
              ...lsn,
              studentEmail: cleanEmail,
              homework: cleanHomework,
              homeworkSentToEmail: cleanEmail,
            }
          : lsn
      )
    );

    if (cleanEmail) {
      const subject = encodeURIComponent(
        `واجب درس ${homeworkModalLesson.studentName} - رسالة القرآن`
      );
      const body = encodeURIComponent(
        `مرحباً ${homeworkModalLesson.studentName}\n\nالواجب المطلوب:\n${cleanHomework}\n\nمنظومة رسالة القرآن`
      );
      window.location.href = `mailto:${cleanEmail}?subject=${subject}&body=${body}`;
      showNotice(`تم حفظ الواجب وتوجيهه إلى إيميل الطالب: ${cleanEmail}`);
    } else {
      showNotice("تم حفظ الواجب (أدخل إيميل الطالب لإرساله مباشرة عبر البريد)");
    }

    setHomeworkModalLesson(null);
  };

  // إجراءات أخرى: ملغي | اعتذار الطالب | غياب محسوب على المعلم | غياب المعلم لا تحتسب
  const handleOtherAction = (lessonId, actionStatus) => {
    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === lessonId ? { ...lsn, status: actionStatus } : lsn
      )
    );
    showNotice(`تم تحديث حالة الحصة إلى: ${actionStatus}`);
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const st = {
      id: `st-${Date.now()}`,
      code: newStudentCode.trim() || String(Date.now()).slice(-6),
      name: newStudentName.trim(),
      email: newStudentEmail.trim(),
      teacher: newStudentTeacher.trim(),
      circle: newStudentCircle.trim(),
    };

    setStudents((prev) => [st, ...prev]);
    setNewStudentCode("");
    setNewStudentName("");
    setNewStudentEmail("");
    setNewStudentTeacher("");
    setNewStudentCircle("");
    showNotice("تمت إضافة الطالب");
  };

  const handleCreateMemberCode = (e) => {
    e.preventDefault();
    const cleanCode = newCodeValue.trim().toUpperCase();
    if (!cleanCode) return;

    if (issuedCodes.some((c) => c.code.toUpperCase() === cleanCode)) {
      showNotice("هذا الكود موجود بالفعل.");
      return;
    }

    const record = {
      id: `code-${Date.now()}`,
      code: cleanCode,
      role: newCodeRole,
      label: newCodeLabel.trim() || cleanCode,
      teacherName: newCodeRole === "المعلم" ? newCodeTeacher.trim() : "",
      circle: newCodeRole === "المعلم" ? newCodeCircle.trim() : "",
      studentCode:
        newCodeRole === "الطالب" || newCodeRole === "ولي الأمر"
          ? newCodeStudentCode.trim()
          : "",
      active: true,
    };

    setIssuedCodes((prev) => [record, ...prev]);
    setNewCodeLabel("");
    setNewCodeTeacher("");
    setNewCodeCircle("");
    setNewCodeStudentCode("");
    setNewCodeValue(generateRandomCode(newCodeRole));
    showNotice(`تم حفظ الكود ${cleanCode}`);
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

  const visibleLessons = lessons.filter((lsn) => {
    if (currentUser.role === "المدير") return true;
    if (currentUser.role === "المعلم")
      return currentUser.teacherName && lsn.teacherName === currentUser.teacherName;
    if (currentUser.role === "الطالب" || currentUser.role === "ولي الأمر")
      return currentUser.studentCode && lsn.studentCode === currentUser.studentCode;
    return false;
  });

  const visibleStudents = students.filter((st) => {
    if (currentUser.role === "المدير") return true;
    if (currentUser.role === "المعلم")
      return currentUser.teacherName && st.teacher === currentUser.teacherName;
    if (currentUser.role === "الطالب" || currentUser.role === "ولي الأمر")
      return currentUser.studentCode && st.code === currentUser.studentCode;
    return false;
  });

  // حسابات اللوحة الرئيسية العلوية:
  // 1) عداد الساعات التي اشتغلها المعلم: الحضور الأصلي + الغياب المحسوب على المعلم (ولا يُحسب غياب المعلم ولا الملغي)
  const teacherWorkedHours = visibleLessons
    .filter(
      (l) =>
        l.status === "حضور أصلي" || l.status === "غياب محسوب على المعلم"
    )
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  // 2) ساعات الحضور الأصلية
  const originalAttendanceHours = visibleLessons
    .filter((l) => l.status === "حضور أصلي")
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  // 3) ساعات الاعتذار (اعتذار الطالب)
  const excuseHours = visibleLessons
    .filter((l) => l.status === "اعتذار الطالب")
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  // 4) غياب الطالب (عدد/ساعات غياب الطالب وغياب محسوب على المعلم)
  const studentAbsenceCount = visibleLessons.filter(
    (l) => l.status === "غياب محسوب على المعلم"
  ).length;

  const navItems = [
    "لوحة المعلومات",
    "قائمة الطلاب",
    "الواجبات",
    ...(currentUser.role === "المدير" ? ["إدارة الأكواد"] : []),
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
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

        <div className="flex min-w-0 flex-1 flex-col">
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
                onClick={() => setActiveNav("لوحة المعلومات")}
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
                type="button
