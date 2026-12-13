import React, { useEffect, useState } from "react";

const STORAGE_CODES_KEY = "resalat_alquran_issued_codes_v1";

// كلمات السر الخاصة بالمدير (يمكن لأي مدير الدخول بأي كلمة سر من القائمة)
const MANAGER_PASSWORDS = [
  "ADMIN-2026",
  "ADMIN-2026-B",
];

const initialStudents = [
  {
    id: 1,
    name: "طالب 1",
    age: 11,
    teacher: "المعلم عبد الله محمد",
    circle: "حلقة الفجر",
    status: "ثابت",
    memorization: "جزء عمّ + سورة الملك",
    review: "مراجعة يومية منتظمة",
    attendance: "96%",
  },
  {
    id: 2,
    name: "طالب 2",
    age: 10,
    teacher: "المعلم محمد",
    circle: "حلقة النور",
    status: "ثابت",
    memorization: "جزء تبارك (نصف الجزء)",
    review: "مراجعة أسبوعية جيدة",
    attendance: "92%",
  },
  {
    id: 3,
    name: "طالب 3",
    age: 12,
    teacher: "المعلمة هبة",
    circle: "حلقة الفرقان",
    status: "ثابت",
    memorization: "الأجزاء: 30 و 29 و 28",
    review: "إتقان ممتاز",
    attendance: "98%",
  },
  {
    id: 4,
    name: "طالب 4",
    age: 9,
    teacher: "معلم حازم",
    circle: "بانتظار التسكين",
    status: "جديد",
    memorization: "بداية جزء عمّ",
    review: "تقييم مبدئي",
    attendance: "88%",
  },
  {
    id: 5,
    name: "طالب 5",
    age: 11,
    teacher: "المعلمة هبة",
    circle: "بانتظار التسكين",
    status: "جديد",
    memorization: "اختبار مستوى الحفظ",
    review: "بانتظار الجدولة",
    attendance: "90%",
  },
];

const defaultIssuedCodes = [
  {
    id: "code-1",
    code: "TCH-ABD-101",
    role: "المعلم",
    label: "المعلم عبد الله محمد",
    teacherName: "المعلم عبد الله محمد",
    circle: "حلقة الفجر",
    studentId: null,
    studentIds: [],
    active: true,
  },
  {
    id: "code-2",
    code: "STU-101",
    role: "الطالب",
    label: "طالب 1",
    teacherName: "",
    circle: "",
    studentId: 1,
    studentIds: [],
    active: true,
  },
  {
    id: "code-3",
    code: "PAR-101",
    role: "ولي الأمر",
    label: "ولي أمر طالب 1",
    teacherName: "",
    circle: "",
    studentId: null,
    studentIds: [1],
    active: true,
  },
];

const teachersList = [
  "المعلم عبد الله محمد",
  "المعلم محمد",
  "معلم حازم",
  "المعلمة هبة",
];

const memberRoles = ["المعلم", "الطالب", "ولي الأمر"];

function generateRandomCode(role) {
  const prefix =
    role === "المعلم" ? "TCH" : role === "الطالب" ? "STU" : "PAR";
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export default function App() {
  const [students, setStudents] = useState(initialStudents);

  const [issuedCodes, setIssuedCodes] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CODES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // تجاهل خطأ التخزين المحلي واستخدام الافتراضي
    }
    return defaultIssuedCodes;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CODES_KEY, JSON.stringify(issuedCodes));
    } catch {
      // تجاهل خطأ التخزين المحلي
    }
  }, [issuedCodes]);

  // حالة الدخول: "المدير" أو "العضو" (معلم / طالب / ولي أمر)
  const [loginMode, setLoginMode] = useState("المدير");
  const [secretInput, setSecretInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // تبويبات المدير
  const [activeManagerTab, setActiveManagerTab] = useState("اللوحة الرئيسية");

  // إضافة طالب جديد للمدير
  const [studentName, setStudentName] = useState("");
  const [studentAge, setStudentAge] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(teachersList[0]);

  // نموذج إنشاء كود جديد للمعلم / الطالب / ولي الأمر
  const [newCodeRole, setNewCodeRole] = useState("الطالب");
  const [newCodeValue, setNewCodeValue] = useState(() =>
    generateRandomCode("الطالب")
  );
  const [newCodeLabel, setNewCodeLabel] = useState("");
  const [newCodeTeacher, setNewCodeTeacher] = useState(teachersList[0]);
  const [newCodeCircle, setNewCodeCircle] = useState("حلقة الفجر");
  const [newCodeStudentId, setNewCodeStudentId] = useState(1);
  const [copiedCodeId, setCopiedCodeId] = useState(null);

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
      const isValidManager = MANAGER_PASSWORDS.includes(cleaned);
      if (!isValidManager) {
        setErrorMsg("كلمة سر المدير غير صحيحة.");
        return;
      }
      setErrorMsg("");
      setCurrentUser({
        role: "المدير",
        name: "المدير",
      });
      setSecretInput("");
      setActiveManagerTab("اللوحة الرئيسية");
      return;
    }

    // دخول المعلم / الطالب / ولي الأمر عبر الأكواد الصادرة من الإدارة
    const upperCode = cleaned.toUpperCase();
    const matchedCode = issuedCodes.find(
      (item) => item.active && item.code.toUpperCase() === upperCode
    );

    if (!matchedCode) {
      setErrorMsg("الكود غير صحيح أو غير مفعّل. تواصل مع الإدارة.");
      return;
    }

    setErrorMsg("");
    setCurrentUser({
      role: matchedCode.role,
      name: matchedCode.label || matchedCode.code,
      teacherName: matchedCode.teacherName,
      circle: matchedCode.circle,
      studentId: matchedCode.studentId,
      studentIds: matchedCode.studentIds || [],
    });
    setSecretInput("");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSecretInput("");
    setErrorMsg("");
  };

  const handleQuickAddStudent = (e) => {
    e.preventDefault();
    if (!studentName.trim()) return;

    const newStudent = {
      id: Date.now(),
      name: studentName.trim(),
      age: studentAge ? Number(studentAge) : 10,
      teacher: selectedTeacher,
      circle: "بانتظار التسكين",
      status: "جديد",
      memorization: "تمت الإضافة حديثاً",
      review: "بانتظار التسكين",
      attendance: "100%",
    };

    setStudents((prev) => [newStudent, ...prev]);
    setStudentName("");
    setStudentAge("");
  };

  const handleCreateMemberCode = (e) => {
    e.preventDefault();
    const cleanCode = newCodeValue.trim().toUpperCase();
    if (!cleanCode) return;

    const exists = issuedCodes.some(
      (c) => c.code.toUpperCase() === cleanCode
    );
    if (exists) {
      alert("هذا الكود مستخدم بالفعل، اختر كوداً آخر أو ولّد كوداً جديداً.");
      return;
    }

    const chosenStudent = students.find(
      (s) => s.id === Number(newCodeStudentId)
    );

    let computedLabel = newCodeLabel.trim();
    if (!computedLabel) {
      if (newCodeRole === "المعلم") computedLabel = newCodeTeacher;
      else if (newCodeRole === "الطالب")
        computedLabel = chosenStudent ? chosenStudent.name : "طالب";
      else
        computedLabel = chosenStudent
          ? `ولي أمر ${chosenStudent.name}`
          : "ولي أمر";
    }

    const record = {
      id: `code-${Date.now()}`,
      code: cleanCode,
      role: newCodeRole,
      label: computedLabel,
      teacherName: newCodeRole === "المعلم" ? newCodeTeacher : "",
      circle: newCodeRole === "المعلم" ? newCodeCircle : "",
      studentId: newCodeRole === "الطالب" ? Number(newCodeStudentId) : null,
      studentIds:
        newCodeRole === "ولي الأمر" ? [Number(newCodeStudentId)] : [],
      active: true,
    };

    setIssuedCodes((prev) => [record, ...prev]);
    setNewCodeLabel("");
    setNewCodeValue(generateRandomCode(newCodeRole));
  };

  const toggleCodeActive = (id) => {
    setIssuedCodes((prev) =>
      prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c))
    );
  };

  const deleteIssuedCode = (id) => {
    setIssuedCodes((prev) => prev.filter((c) => c.id !== id));
  };

  const copyCode = async (id, codeText) => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedCodeId(id);
      setTimeout(() => setCopiedCodeId(null), 1500);
    } catch {
      // تجاهل إذا لم يدعم المتصفح الحافظة مباشرة
    }
  };

  // شاشة الدخول بدون عرض أي أكواد تجريبية
  if (!currentUser) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-3 py-6 text-slate-900 sm:px-6"
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 text-center">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              رسالة القرآن
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              منظومة متابعة الحلقات والطلاب والتقارير
            </p>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setLoginMode("المدير");
                setSecretInput("");
                setErrorMsg("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition sm:text-sm ${
                loginMode === "المدير"
                  ? "bg-emerald-700 text-white shadow-sm"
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
              className={`rounded-lg py-2 text-xs font-semibold transition sm:text-sm ${
                loginMode === "العضو"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              دخول بكود (معلم / طالب / ولي أمر)
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="secret-field"
                className="mb-1.5 block text-xs font-semibold text-slate-700 sm:text-sm"
              >
                {loginMode === "المدير"
                  ? "كلمة سر المدير"
                  : "كود الدخول المرسل من الإدارة"}
              </label>
              <input
                id="secret-field"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 sm:text-sm">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              دخول
            </button>
          </form>
        </div>
      </div>
    );
  }

  const fixedCount = students.filter((s) => s.status === "ثابت").length;
  const newCount = students.filter((s) => s.status === "جديد").length;

  const filteredStudentsForManager =
    activeManagerTab === "الطلاب الثابتون"
      ? students.filter((s) => s.status === "ثابت")
      : activeManagerTab === "الطلاب الجدد"
      ? students.filter((s) => s.status === "جديد")
      : students;

  const teacherStudents =
    currentUser.role === "المعلم"
      ? students.filter((s) => s.teacher === currentUser.teacherName)
      : [];

  const studentOwnRecord =
    currentUser.role === "الطالب"
      ? students.find((s) => s.id === currentUser.studentId)
      : null;

  const parentChildrenRecords =
    currentUser.role === "ولي الأمر"
      ? students.filter((s) => currentUser.studentIds?.includes(s.id))
      : [];

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <header className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl lg:text-3xl">
                رسالة القرآن
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                مرحباً{" "}
                <span className="font-semibold text-slate-900">
                  {currentUser.name}
                </span>{" "}
                — الصلاحية:{" "}
                <span className="font-semibold text-emerald-700">
                  {currentUser.role}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 sm:w-auto sm:text-sm"
            >
              تسجيل الخروج
            </button>
          </div>

          {currentUser.role === "المدير" && (
            <nav
              aria-label="تبويبات المدير"
              className="mt-4 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4 pb-1"
            >
              {[
                "اللوحة الرئيسية",
                "الطلاب الثابتون",
                "الطلاب الجدد",
                "إدارة الأكواد",
              ].map((tab) => {
                const isActive = activeManagerTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveManagerTab(tab)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* عرض المدير */}
        {currentUser.role === "المدير" && (
          <div className="space-y-6">
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  الطلاب الثابتون
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {fixedCount}
                </p>
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  متابعة منتظمة
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  الطلاب الجدد
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {newCount}
                </p>
                <p className="mt-2 text-xs font-medium text-amber-700">
                  بانتظار التسكين والانطلاق
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  المعلمون النشطون
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {teachersList.length}
                </p>
                <p className="mt-2 text-xs font-medium text-slate-600">
                  إشراف مباشر على الحلقات
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  الأكواد الصادرة
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {issuedCodes.length}
                </p>
                <p className="mt-2 text-xs font-medium text-slate-600">
                  معلم / طالب / ولي أمر
                </p>
              </div>
            </section>

            {activeManagerTab === "إدارة الأكواد" ? (
              <div className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
                    إنشاء كود دخول جديد وإرساله
                  </h2>

                  <form
                    onSubmit={handleCreateMemberCode}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        الفئة
                      </label>
                      <select
                        value={newCodeRole}
                        onChange={(e) => {
                          const r = e.target.value;
                          setNewCodeRole(r);
                          setNewCodeValue(generateRandomCode(r));
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        {memberRoles.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        الكود
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newCodeValue}
                          onChange={(e) => setNewCodeValue(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewCodeValue(generateRandomCode(newCodeRole))
                          }
                          className="shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          توليد
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        اسم / وصف صاحب الكود (اختياري)
                      </label>
                      <input
                        type="text"
                        value={newCodeLabel}
                        onChange={(e) => setNewCodeLabel(e.target.value)}
                        placeholder="مثال: ولي أمر طالب 1"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    {newCodeRole === "المعلم" && (
                      <>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            المعلم
                          </label>
                          <select
                            value={newCodeTeacher}
                            onChange={(e) => setNewCodeTeacher(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                          >
                            {teachersList.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            الحلقة
                          </label>
                          <input
                            type="text"
                            value={newCodeCircle}
                            onChange={(e) => setNewCodeCircle(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                      </>
                    )}

                    {(newCodeRole === "الطالب" ||
                      newCodeRole === "ولي الأمر") && (
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          {newCodeRole === "الطالب"
                            ? "الطالب المرتبط بالكود"
                            : "الابن المرتبط بالكود"}
                        </label>
                        <select
                          value={newCodeStudentId}
                          onChange={(e) =>
                            setNewCodeStudentId(Number(e.target.value))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                        >
                          {students.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.circle})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                      >
                        حفظ الكود
                      </button>
                    </div>
                  </form>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
                    الأكواد المنشأة ({issuedCodes.length})
                  </h2>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-right text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الكود
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الفئة
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الاسم / الربط
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الحالة
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            إجراءات
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {issuedCodes.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-slate-900 sm:px-4">
                              {item.code}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700 sm:px-4">
                              {item.role}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700 sm:px-4">
                              {item.label}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  item.active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {item.active ? "مفعّل" : "موقوف"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyCode(item.id, item.code)}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {copiedCodeId === item.id
                                    ? "تم النسخ"
                                    : "نسخ"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleCodeActive(item.id)}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {item.active ? "إيقاف" : "تفعيل"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteIssuedCode(item.id)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                                >
                                  حذف
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : (
              <>
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
                    إضافة طالب جديد بسرعة
                  </h2>

                  <form
                    onSubmit={handleQuickAddStudent}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4"
                  >
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="اسم الطالب"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                    />

                    <input
                      type="number"
                      min="4"
                      max="70"
                      value={studentAge}
                      onChange={(e) => setStudentAge(e.target.value)}
                      placeholder="العمر"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                    />

                    <select
                      value={selectedTeacher}
                      onChange={(e) => setSelectedTeacher(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {teachersList.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
                    >
                      إضافة وتسكين
                    </button>
                  </form>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                      {activeManagerTab}
                    </h2>
                    <span className="text-xs text-slate-500">
                      عدد السجلات: {filteredStudentsForManager.length}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-right text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الطالب
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            العمر
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            المعلم
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الحلقة
                          </th>
                          <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                            الحالة
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {filteredStudentsForManager.map((student) => (
                          <tr key={student.id} className="hover:bg-slate-50">
                            <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-900 sm:px-4">
                              {student.name}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-600 sm:px-4">
                              {student.age}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-700 sm:px-4">
                              {student.teacher}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-600 sm:px-4">
                              {student.circle}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 sm:px-4">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  student.status === "ثابت"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {student.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        {/* عرض المعلم */}
        {currentUser.role === "المعلم" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  طلاب {currentUser.name}
                </h2>
                {currentUser.circle && (
                  <p className="text-xs text-slate-500 sm:text-sm">
                    الحلقة: {currentUser.circle}
                  </p>
                )}
              </div>
              <span className="text-xs font-semibold text-emerald-700 sm:text-sm">
                عدد الطلاب: {teacherStudents.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-right text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                      الطالب
                    </th>
                    <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                      الحفظ
                    </th>
                    <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                      المراجعة
                    </th>
                    <th className="whitespace-nowrap px-3 py-3 font-semibold sm:px-4">
                      الالتزام
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {teacherStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-900 sm:px-4">
                        {st.name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-700 sm:px-4">
                        {st.memorization}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600 sm:px-4">
                        {st.review}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-emerald-700 sm:px-4">
                        {st.attendance}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* عرض الطالب */}
        {currentUser.role === "الطالب" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
              ملف المتابعة الخاص بك
            </h2>

            {studentOwnRecord ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">الاسم</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 sm:text-base">
                    {studentOwnRecord.name}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">المعلم والحلقة</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 sm:text-base">
                    {studentOwnRecord.teacher} • {studentOwnRecord.circle}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">الحفظ والمراجعة</p>
                  <p className="mt-1 text-sm font-bold text-emerald-700 sm:text-base">
                    {studentOwnRecord.memorization}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {studentOwnRecord.review}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">نسبة الالتزام</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {studentOwnRecord.attendance}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                لا توجد بيانات متابعة مسجلة لهذا الحساب حالياً.
              </p>
            )}
          </section>
        )}

        {/* عرض ولي الأمر */}
        {currentUser.role === "ولي الأمر" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
              متابعة الأبناء
            </h2>

            {parentChildrenRecords.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {parentChildrenRecords.map((child) => (
                  <div
                    key={child.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900">
                        {child.name}
                      </h3>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        {child.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      المعلم:{" "}
                      <span className="font-semibold text-slate-800">
                        {child.teacher}
                      </span>{" "}
                      ({child.circle})
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      الحفظ:{" "}
                      <span className="font-semibold text-slate-800">
                        {child.memorization}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      المراجعة:{" "}
                      <span className="font-semibold text-slate-800">
                        {child.review}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      الالتزام:{" "}
                      <span className="font-semibold text-emerald-700">
                        {child.attendance}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                لا توجد بيانات أبناء مرتبطة بهذا الكود حالياً.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
