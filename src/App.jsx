import React, { useEffect, useState } from "react";

const STORAGE_CODES_KEY = "resalat_alquran_issued_codes_v5";
const STORAGE_LESSONS_KEY = "resalat_alquran_lessons_v5";
const STORAGE_NOTIFS_KEY = "resalat_alquran_notifications_v5";

// كلمات السر الخاصة بالمدير
const MANAGER_PASSWORDS = ["ADMIN-2026", "ADMIN-2026-B"];

// رابط زوم افتراضي في حال عدم وضع رابط غرفة مخصص (يمكن تغييره)
const DEFAULT_ZOOM_URL = "https://zoom.us/join";

const DURATION_OPTIONS = [
  30, 45, 60, 75, 90, 105, 120, 150, 180, 200,
];

const memberRoles = ["المعلم", "الطالب", "ولي الأمر"];

function generateRandomCode(role) {
  const prefix =
    role === "المعلم" ? "TCH" : role === "الطالب" ? "STU" : "PAR";
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

function makeSharedRoomUrl(baseZoom, teacherEmail, studentEmail) {
  const cleanBase = (baseZoom && baseZoom.trim()) || DEFAULT_ZOOM_URL;
  const pairKey = `${(teacherEmail || "").trim().toLowerCase()}__${(
    studentEmail || ""
  )
    .trim()
    .toLowerCase()}`;
  const sep = cleanBase.includes("?") ? "&" : "?";
  const params = new URLSearchParams();
  if (teacherEmail) params.set("teacher", teacherEmail.trim());
  if (studentEmail) params.set("student", studentEmail.trim());
  if (pairKey !== "__") params.set("room", pairKey);
  const q = params.toString();
  return q ? `${cleanBase}${sep}${q}` : cleanBase;
}

export default function App() {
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

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_NOTIFS_KEY);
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
      localStorage.setItem(STORAGE_CODES_KEY, JSON.stringify(issuedCodes));
    } catch {
      // تجاهل
    }
  }, [issuedCodes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LESSONS_KEY, JSON.stringify(lessons));
    } catch {
      // تجاهل
    }
  }, [lessons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTIFS_KEY, JSON.stringify(notifications));
    } catch {
      // تجاهل
    }
  }, [notifications]);

  // الدخول
  const [loginMode, setLoginMode] = useState("المدير");
  const [secretInput, setSecretInput] = useState("");
  const [memberEmailInput, setMemberEmailInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // التنقل واللوحات
  const [activeNav, setActiveNav] = useState("لوحة المعلومات");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");

  // نافذة التفاصيل
  const [detailsLesson, setDetailsLesson] = useState(null);

  // قائمة إجراءات أخرى المفتوحة لدرس معين
  const [openOtherMenuId, setOpenOtherMenuId] = useState(null);

  // نافذة تسجيل الواجب
  const [homeworkLesson, setHomeworkLesson] = useState(null);
  const [hwTab, setHwTab] = useState("الجديد");
  const [hwNewText, setHwNewText] = useState("");
  const [hwReviewText, setHwReviewText] = useState("");
  const [hwTajweedText, setHwTajweedText] = useState("");
  const [hwDurationMinutes, setHwDurationMinutes] = useState(60);
  const [hwStudentEmail, setHwStudentEmail] = useState("");

  // إضافة حصة جديدة (بدون خانات أسامي معلمين أو طلاب)
  const [lessonDate, setLessonDate] = useState("");
  const [startTimeInput, setStartTimeInput] = useState("");
  const [endTimeInput, setEndTimeInput] = useState("");
  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [studentEmailInput, setStudentEmailInput] = useState("");
  const [teacherEmailInput, setTeacherEmailInput] = useState("");
  const [durationMinutesInput, setDurationMinutesInput] = useState(60);
  const [zoomUrlInput, setZoomUrlInput] = useState("");

  // إنشاء كود جديد (بدون خانات أسامي معلمين أو طلاب)
  const [newCodeRole, setNewCodeRole] = useState("الطالب");
  const [newCodeValue, setNewCodeValue] = useState(() =>
    generateRandomCode("الطالب")
  );
  const [newCodeStudentEmail, setNewCodeStudentEmail] = useState("");
  const [newCodeTeacherEmail, setNewCodeTeacherEmail] = useState("");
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
      setMemberEmailInput("");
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

    const typedEmail = memberEmailInput.trim();
    const effectiveStudentEmail =
      matched.role === "الطالب"
        ? typedEmail || matched.studentEmail || ""
        : matched.studentEmail || "";

    const effectiveTeacherEmail =
      matched.role === "المعلم"
        ? typedEmail || matched.teacherEmail || ""
        : matched.teacherEmail || "";

    if (matched.role === "الطالب" && typedEmail) {
      setIssuedCodes((prev) =>
        prev.map((c) =>
          c.id === matched.id ? { ...c, studentEmail: typedEmail } : c
        )
      );
    }

    setErrorMsg("");
    setCurrentUser({
      role: matched.role,
      name: matched.code,
      code: matched.code,
      studentEmail: effectiveStudentEmail,
      teacherEmail: effectiveTeacherEmail,
    });
    setSecretInput("");
    setMemberEmailInput("");
    setActiveNav("لوحة المعلومات");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSecretInput("");
    setMemberEmailInput("");
    setErrorMsg("");
    setDetailsLesson(null);
    setHomeworkLesson(null);
    setOpenOtherMenuId(null);
    setSidebarOpen(false);
  };

  const handleAddLesson = (e) => {
    e.preventDefault();

    const linkedStudentAccount = issuedCodes.find(
      (c) =>
        c.role === "الطالب" &&
        ((studentCodeInput.trim() &&
          c.code.toUpperCase() === studentCodeInput.trim().toUpperCase()) ||
          (studentEmailInput.trim() &&
            c.studentEmail &&
            c.studentEmail.toLowerCase() ===
              studentEmailInput.trim().toLowerCase()))
    );

    const resolvedStudentEmail =
      studentEmailInput.trim() || linkedStudentAccount?.studentEmail || "";
    const resolvedTeacherEmail =
      teacherEmailInput.trim() || linkedStudentAccount?.teacherEmail || "";
    const resolvedStudentCode =
      studentCodeInput.trim() ||
      linkedStudentAccount?.code ||
      String(Date.now()).slice(-6);

    const newLesson = {
      id: `lsn-${Date.now()}`,
      date: lessonDate.trim() || "بدون تاريخ",
      startTime: startTimeInput.trim(),
      endTime: endTimeInput.trim(),
      studentCode: resolvedStudentCode,
      studentEmail: resolvedStudentEmail,
      teacherEmail: resolvedTeacherEmail,
      durationMinutes: Number(durationMinutesInput) || 60,
      zoomUrl: zoomUrlInput.trim() || DEFAULT_ZOOM_URL,
      status: "حضور",
      homework: {
        newLesson: "",
        review: "",
        tajweed: "",
        durationMinutes: Number(durationMinutesInput) || 60,
        sentToEmail: "",
      },
    };

    setLessons((prev) => [newLesson, ...prev]);
    setLessonDate("");
    setStartTimeInput("");
    setEndTimeInput("");
    setStudentCodeInput("");
    setStudentEmailInput("");
    setTeacherEmailInput("");
    setDurationMinutesInput(60);
    setZoomUrlInput("");
    showNotice("تمت إضافة الحصة");
  };

  const handleJoinZoom = (lesson) => {
    const activeStudentEmail =
      currentUser.role === "الطالب"
        ? currentUser.studentEmail || lesson.studentEmail
        : lesson.studentEmail;
    const activeTeacherEmail =
      currentUser.role === "المعلم"
        ? currentUser.teacherEmail || lesson.teacherEmail
        : lesson.teacherEmail;

    const roomUrl = makeSharedRoomUrl(
      lesson.zoomUrl,
      activeTeacherEmail,
      activeStudentEmail
    );
    window.open(roomUrl, "_blank", "noopener,noreferrer");
    showNotice("جاري فتح غرفة Zoom المشتركة");
  };

  const handleSendNotification = (lesson) => {
    const notif = {
      id: `notif-${Date.now()}`,
      studentCode: lesson.studentCode,
      studentEmail: lesson.studentEmail,
      message: `تنبيه بالدرس — التاريخ: ${lesson.date}${
        lesson.startTime || lesson.endTime
          ? ` (${lesson.startTime \vert{}\vert{} ""} إلى ${lesson.endTime || ""})`
          : ""
      }`,
      createdAt: new Date().toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setNotifications((prev) => [notif, ...prev]);
    showNotice("تم إرسال الإشعار");
  };

  const openHomeworkModal = (lesson) => {
    setHomeworkLesson(lesson);
    setHwTab("الجديد");
    setHwNewText(lesson.homework?.newLesson || "");
    setHwReviewText(lesson.homework?.review || "");
    setHwTajweedText(lesson.homework?.tajweed || "");
    setHwDurationMinutes(
      lesson.homework?.durationMinutes || lesson.durationMinutes || 60
    );
    setHwStudentEmail(lesson.studentEmail || "");
  };

  const handleSaveAndMailHomework = (e) => {
    e.preventDefault();
    if (!homeworkLesson) return;

    const cleanEmail = hwStudentEmail.trim();
    const updatedHw = {
      newLesson: hwNewText.trim(),
      review: hwReviewText.trim(),
      tajweed: hwTajweedText.trim(),
      durationMinutes: Number(hwDurationMinutes) || 60,
      sentToEmail: cleanEmail,
    };

    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === homeworkLesson.id
          ? {
              ...lsn,
              studentEmail: cleanEmail,
              durationMinutes: updatedHw.durationMinutes,
              homework: updatedHw,
            }
          : lsn
      )
    );

    if (cleanEmail) {
      const subject = encodeURIComponent("واجب الدرس - رسالة القرآن");
      const body = encodeURIComponent(
        `مدة الحصة: ${updatedHw.durationMinutes} دقيقة\n\n• الجديد: ${
          updatedHw.newLesson || "لا يوجد"
        }\n• المراجعة: ${updatedHw.review || "لا يوجد"}\n• التجويد: ${
          updatedHw.tajweed || "لا يوجد"
        }`
      );
      window.location.href = `mailto:${cleanEmail}?subject=${subject}&body=${body}`;
      showNotice(`تم حفظ الواجب وتوجيهه إلى: ${cleanEmail}`);
    } else {
      showNotice("تم حفظ الواجب");
    }

    setHomeworkLesson(null);
  };

  const handleOtherAction = (lessonId, nextStatus) => {
    setLessons((prev) =>
      prev.map((lsn) =>
        lsn.id === lessonId ? { ...lsn, status: nextStatus } : lsn
      )
    );
    setOpenOtherMenuId(null);
    showNotice(`تم تحديث الحالة إلى: ${nextStatus}`);
  };

  const handleCreateCode = (e) => {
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
      studentEmail:
        newCodeRole === "الطالب" || newCodeRole === "ولي الأمر"
          ? newCodeStudentEmail.trim()
          : "",
      teacherEmail:
        newCodeRole === "المعلم" || newCodeRole === "الطالب"
          ? newCodeTeacherEmail.trim()
          : "",
      active: true,
    };

    setIssuedCodes((prev) => [record, ...prev]);
    setNewCodeStudentEmail("");
    setNewCodeTeacherEmail("");
    setNewCodeValue(generateRandomCode(newCodeRole));
    showNotice(`تم إنشاء الكود ${cleanCode}`);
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
                setMemberEmailInput("");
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
                setMemberEmailInput("");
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
                  : "الكود المرسل من الإدارة"}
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

            {loginMode === "العضو" && (
              <div>
                <label
                  htmlFor="member-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 sm:text-sm"
                >
                  الإيميل
                </label>
                <input
                  id="member-email"
                  type="email"
                  value={memberEmailInput}
                  onChange={(e) => setMemberEmailInput(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            )}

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
    if (currentUser.role === "المعلم") {
      return (
        currentUser.teacherEmail &&
        lsn.teacherEmail &&
        lsn.teacherEmail.toLowerCase() ===
          currentUser.teacherEmail.toLowerCase()
      );
    }
    if (currentUser.role === "الطالب" || currentUser.role === "ولي الأمر") {
      return (
        (currentUser.code &&
          lsn.studentCode &&
          lsn.studentCode.toUpperCase() === currentUser.code.toUpperCase()) ||
        (currentUser.studentEmail &&
          lsn.studentEmail &&
          lsn.studentEmail.toLowerCase() ===
            currentUser.studentEmail.toLowerCase())
      );
    }
    return false;
  });

  const visibleNotifications = notifications.filter((n) => {
    if (currentUser.role === "المدير" || currentUser.role === "المعلم")
      return true;
    return (
      (currentUser.code &&
        n.studentCode &&
        n.studentCode.toUpperCase() === currentUser.code.toUpperCase()) ||
      (currentUser.studentEmail &&
        n.studentEmail &&
        n.studentEmail.toLowerCase() === currentUser.studentEmail.toLowerCase())
    );
  });

  // إجمالي ساعات المعلمين المحتسبة (حضور + غياب الطالب؛ بدون غياب المعلم ولا الملغي)
  const countedMinutes = visibleLessons
    .filter((l) => l.status === "حضور" || l.status === "غياب الطالب")
    .reduce((sum, l) => sum + (Number(l.durationMinutes) || 0), 0);
  const countedHoursText = (countedMinutes / 60).toFixed(1);

  // تفصيل ساعات المعلمين حسب إيميل المعلم للمدير فقط
  const hoursByTeacherEmail =
    currentUser.role === "المدير"
      ? Object.values(
          lessons
            .filter(
              (l) => l.status === "حضور" || l.status === "غياب الطالب"
            )
            .reduce((acc, l) => {
              const key = (l.teacherEmail || "غير محدد").toLowerCase();
              if (!acc[key]) {
                acc[key] = {
                  email: l.teacherEmail || "غير محدد",
                  minutes: 0,
                };
              }
              acc[key].minutes += Number(l.durationMinutes) || 0;
              return acc;
            }, {})
        )
      : [];

  const navItems = [
    "لوحة المعلومات",
    "الإشعارات",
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
                  {item === "الإشعارات" && visibleNotifications.length > 0 && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {visibleNotifications.length}
                    </span>
                  )}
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
                type="button"
                onClick={handleLogout}
                className="rounded bg-black/20 px-2.5 py-1 text-xs font-semibold hover:bg-black/35"
              >
                خروج
              </button>
            </div>
          </header>

          {statusBanner && (
            <div className="border-b border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900">
              {statusBanner}
            </div>
          )}

          {/* نافذة التفاصيل */}
          {detailsLesson && (
            <div className="border-b border-amber-200 bg-amber-50 p-4">
              <div className="mx-auto max-w-4xl rounded-lg border border-amber-300 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    تفاصيل الجلسة
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDetailsLesson(null)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                  <p>
                    <span className="font-semibold text-slate-600">
                      التاريخ:
                    </span>{" "}
                    {detailsLesson.date}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-600">
                      وقت الجلسة (من — إلى):
                    </span>{" "}
                    <span className="font-mono font-bold text-teal-800">
                      {detailsLesson.startTime || "غير محدد"} —{" "}
                      {detailsLesson.endTime || "غير محدد"}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold text-slate-600">
                      مدة الحصة:
                    </span>{" "}
                    {detailsLesson.durationMinutes} دقيقة
                  </p>
                  <p>
                    <span className="font-semibold text-slate-600">
                      الحالة:
                    </span>{" "}
                    {detailsLesson.status}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-600">
                      إيميل المعلم:
                    </span>{" "}
                    <span className="font-mono">
                      {detailsLesson.teacherEmail || "غير مسجل"}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold text-slate-600">
                      إيميل الطالب:
                    </span>{" "}
                    <span className="font-mono">
                      {detailsLesson.studentEmail || "غير مسجل"}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* نافذة تسجيل الواجب */}
          {homeworkLesson && (
            <div className="border-b border-emerald-200 bg-emerald-50/90 p-4">
              <form
                onSubmit={handleSaveAndMailHomework}
                className="mx-auto max-w-4xl space-y-3 rounded-lg border border-emerald-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    تسجيل الواجب
                  </h3>
                  <button
                    type="button"
                    onClick={() => setHomeworkLesson(null)}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    إغلاق
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "الجديد", icon: "✦" },
                    { key: "المراجعة", icon: "↻" },
                    { key: "التجويد", icon: "◈" },
                  ].map((tabItem) => (
                    <button
                      key={tabItem.key}
                      type="button"
                      onClick={() => setHwTab(tabItem.key)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        hwTab === tabItem.key
                          ? "bg-teal-700 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span>{tabItem.icon}</span>
                      <span>{tabItem.key}</span>
                    </button>
                  ))}
                </div>

                {hwTab === "الجديد" && (
                  <input
                    type="text"
                    value={hwNewText}
                    onChange={(e) => setHwNewText(e.target.value)}
                    placeholder="اكتب واجب الجديد..."
                    className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                )}

                {hwTab === "المراجعة" && (
                  <input
                    type="text"
                    value={hwReviewText}
                    onChange={(e) => setHwReviewText(e.target.value)}
                    placeholder="اكتب واجب المراجعة..."
                    className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                )}

                {hwTab === "التجويد" && (
                  <input
                    type="text"
                    value={hwTajweedText}
                    onChange={(e) => setHwTajweedText(e.target.value)}
                    placeholder="اكتب واجب التجويد..."
                    className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      مدة الحصة (من 30 إلى 200 دقيقة)
                    </label>
                    <select
                      value={hwDurationMinutes}
                      onChange={(e) =>
                        setHwDurationMinutes(Number(e.target.value))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                    >
                      {DURATION_OPTIONS.map((mins) => (
                        <option key={mins} value={mins}>
                          {mins} دقيقة
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      الإيميل الرئيسي للطالب
                    </label>
                    <input
                      type="email"
                      value={hwStudentEmail}
                      onChange={(e) => setHwStudentEmail(e.target.value)}
                      placeholder="student@email.com"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 sm:text-sm"
                  >
                    حفظ وإرسال إلى إيميل الطالب
                  </button>
                </div>
              </form>
            </div>
          )}

          <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-3 sm:p-5">
            {/* عداد ساعات المعلمين في الأعلى */}
            <section className="rounded-lg border-2 border-teal-700 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-teal-800">
                    {currentUser.role === "المدير"
                      ? "عدد ساعات المعلمين"
                      : "إجمالي الساعات التي اشتغلها المعلم طول الشهر"}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {countedHoursText} ساعة{" "}
                    <span className="text-sm font-semibold text-slate-500">
                      ({countedMinutes} دقيقة)
                    </span>
                  </p>
                </div>
                <span className="rounded bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">
                  الشهر الحالي
                </span>
              </div>

              {currentUser.role === "المدير" && hoursByTeacherEmail.length > 0 && (
                <div className="mt-3
