import React, { useState } from "react";

const ACCESS_ACCOUNTS = [
  {
    code: "MGR-101",
    role: "المدير",
    name: "المدير الأول",
    subtitle: "صلاحية إدارية كاملة",
  },
  {
    code: "MGR-102",
    role: "المدير",
    name: "المدير الثاني",
    subtitle: "صلاحية إدارية كاملة",
  },
  {
    code: "TCH-ABD",
    role: "المعلم",
    name: "المعلم عبد الله محمد",
    teacherName: "المعلم عبد الله محمد",
    circle: "حلقة الفجر",
  },
  {
    code: "TCH-MOH",
    role: "المعلم",
    name: "المعلم محمد",
    teacherName: "المعلم محمد",
    circle: "حلقة النور",
  },
  {
    code: "TCH-HAZ",
    role: "المعلم",
    name: "معلم حازم",
    teacherName: "معلم حازم",
    circle: "حلقة الفرقان",
  },
  {
    code: "TCH-HEB",
    role: "المعلم",
    name: "المعلمة هبة",
    teacherName: "المعلمة هبة",
    circle: "حلقة البيان",
  },
  {
    code: "STU-201",
    role: "الطالب",
    name: "طالب 1",
    studentId: 1,
  },
  {
    code: "STU-202",
    role: "الطالب",
    name: "طالب 2",
    studentId: 2,
  },
  {
    code: "STU-203",
    role: "الطالب",
    name: "طالب 3",
    studentId: 3,
  },
  {
    code: "STU-204",
    role: "الطالب",
    name: "طالب 4",
    studentId: 4,
  },
  {
    code: "PAR-301",
    role: "ولي الأمر",
    name: "ولي أمر (طالب 1)",
    studentIds: [1],
  },
  {
    code: "PAR-302",
    role: "ولي الأمر",
    name: "ولي أمر (طالب 2)",
    studentIds: [2],
  },
  {
    code: "PAR-303",
    role: "ولي الأمر",
    name: "ولي أمر (طالب 3)",
    studentIds: [3],
  },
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

const teachersList = [
  "المعلم عبد الله محمد",
  "المعلم محمد",
  "معلم حازم",
  "المعلمة هبة",
];

const roleOptions = ["المدير", "المعلم", "الطالب", "ولي الأمر"];

export default function App() {
  const [students, setStudents] = useState(initialStudents);
  const [selectedRole, setSelectedRole] = useState("المدير");
  const [accessCode, setAccessCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const [activeManagerTab, setActiveManagerTab] = useState("اللوحة الرئيسية");
  const [studentName, setStudentName] = useState("");
  const [studentAge, setStudentAge] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(teachersList[0]);

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanedCode = accessCode.trim().toUpperCase();

    if (!cleanedCode) {
      setErrorMsg("من فضلك أدخل الكود الخاص بك أولاً.");
      return;
    }

    const found = ACCESS_ACCOUNTS.find(
      (acc) => acc.code.toUpperCase() === cleanedCode
    );

    if (!found) {
      setErrorMsg("الكود غير صحيح. تأكد من الكود وحاول مرة أخرى.");
      return;
    }

    if (found.role !== selectedRole) {
      setErrorMsg(
        `هذا الكود خاص بدور "${found.role}" وليس "${selectedRole}". اختر الدور الصحيح أو أدخل كود الدور المختار.`
      );
      return;
    }

    setErrorMsg("");
    setCurrentUser(found);
    setAccessCode("");
    setActiveManagerTab("اللوحة الرئيسية");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAccessCode("");
    setErrorMsg("");
  };

  const handleQuickAdd = (e) => {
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

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700 sm:text-sm">
                اختر نوع الدخول
              </label>
              <div className="grid grid-cols-2 gap-2">
                {roleOptions.map((roleItem) => {
                  const active = selectedRole === roleItem;
                  return (
                    <button
                      key={roleItem}
                      type="button"
                      onClick={() => {
                        setSelectedRole(roleItem);
                        setErrorMsg("");
                      }}
                      className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${
                        active
                          ? "bg-emerald-700 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {roleItem}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="access-code"
                className="mb-1.5 block text-xs font-semibold text-slate-700 sm:text-sm"
              >
                أدخل الكود الخاص بـ ({selectedRole})
              </label>
              <input
                id="access-code"
                type="text"
                value={accessCode}
                onChange={(e) => {
                  setAccessCode(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="أدخل كود الدخول"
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
              دخول إلى المنظومة
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="mb-2 font-bold text-slate-800">
              أكواد الدخول التجريبية:
            </p>
            <div className="space-y-1">
              <p>
                <span className="font-semibold text-slate-800">المدير (2):</span>{" "}
                <span dir="ltr" className="font-mono">MGR-101</span> •{" "}
                <span dir="ltr" className="font-mono">MGR-102</span>
              </p>
              <p>
                <span className="font-semibold text-slate-800">المعلم:</span>{" "}
                <span dir="ltr" className="font-mono">TCH-ABD</span> •{" "}
                <span dir="ltr" className="font-mono">TCH-MOH</span> •{" "}
                <span dir="ltr" className="font-mono">TCH-HAZ</span> •{" "}
                <span dir="ltr" className="font-mono">TCH-HEB</span>
              </p>
              <p>
                <span className="font-semibold text-slate-800">الطالب:</span>{" "}
                <span dir="ltr" className="font-mono">STU-201</span> •{" "}
                <span dir="ltr" className="font-mono">STU-202</span> •{" "}
                <span dir="ltr" className="font-mono">STU-203</span> •{" "}
                <span dir="ltr" className="font-mono">STU-204</span>
              </p>
              <p>
                <span className="font-semibold text-slate-800">ولي الأمر:</span>{" "}
                <span dir="ltr" className="font-mono">PAR-301</span> •{" "}
                <span dir="ltr" className="font-mono">PAR-302</span> •{" "}
                <span dir="ltr" className="font-mono">PAR-303</span>
              </p>
            </div>
          </div>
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
                مرحباً <span className="font-semibold text-slate-900">{currentUser.name}</span>{" "}
                — الصلاحية: <span className="font-semibold text-emerald-700">{currentUser.role}</span>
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
                "المعلمون والحلقات",
                "السجلات والبيانات",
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
                  إجمالي الطلاب
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {students.length}
                </p>
                <p className="mt-2 text-xs font-medium text-slate-600">
                  لوحة الإدارة الكاملة
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">
                إضافة طالب جديد بسرعة
              </h2>

              <form
                onSubmit={handleQuickAdd}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4"
              >
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="اسم الطالب الثلاثي"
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
          </div>
        )}

        {currentUser.role === "المعلم" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  طلاب {currentUser.name}
                </h2>
                <p className="text-xs text-slate-500 sm:text-sm">
                  الحلقة: {currentUser.circle}
                </p>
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
                      المعلم: <span className="font-semibold text-slate-800">{child.teacher}</span> ({child.circle})
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      الحفظ: <span className="font-semibold text-slate-800">{child.memorization}</span>
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      المراجعة: <span className="font-semibold text-slate-800">{child.review}</span>
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      الالتزام: <span className="font-semibold text-emerald-700">{child.attendance}</span>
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
