import React, { useState } from "react";

// كلمة السر الخاصة بدخول الإدارة
const ADMIN_PASSWORD = "Risaltelquran##@@21122007";

const MEMBER_DEMO_ACCOUNTS = [
  {
    id: "acc-stu-1",
    role: "طالب",
    name: "يوسف أحمد",
    email: "student@academy.com",
    phone: "01011112222",
    password: "123",
  },
  {
    id: "acc-par-1",
    role: "ولي أمر",
    name: "أحمد محمود",
    email: "parent@academy.com",
    phone: "01022223333",
    password: "123",
  },
  {
    id: "acc-tch-1",
    role: "معلم",
    name: "الشيخ محمود",
    email: "teacher@academy.com",
    phone: "01033334444",
    password: "123",
  },
];

export default function App() {
  const [academyName, setAcademyName] = useState("أكاديمية رسالة القرآن");
  const [themeMode, setThemeMode] = useState("emerald"); // "emerald" | "offwhite"
  const [screen, setScreen] = useState("splash"); // "splash" | "login" | "app"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authMsg, setAuthMsg] = useState("");
  const [authError, setAuthError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // نافذة إدخال كلمة سر الإدارة عند الضغط على "إدارة"
  const [adminPromptOpen, setAdminPromptOpen] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminPassError, setAdminPassError] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [studentTab, setStudentTab] = useState("الرئيسية");
  const [teacherTab, setTeacherTab] = useState("حلقاتي");
  const [adminTab, setAdminTab] = useState("المستخدمون");

  const isEmerald = themeMode === "emerald";

  const openAdminPasswordPrompt = () => {
    setAdminPassInput("");
    setAdminPassError("");
    setAdminPromptOpen(true);
  };

  const handleAdminPasswordSubmit = (e) => {
    e.preventDefault();
    if (adminPassInput.trim() === ADMIN_PASSWORD) {
      setAdminPassError("");
      setAdminPromptOpen(false);
      setAdminPassInput("");
      setAdminUnlocked(true);
      setCurrentUser({
        id: "adm-verified",
        role: "إدارة",
        name: "إدارة الأكاديمية",
      });
      setScreen("app");
      return;
    }
    setAdminPassError("كلمة سر الإدارة غير صحيحة.");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const idClean = identifier.trim().toLowerCase();
    const passClean = password.trim();

    if (!idClean || !passClean) {
      setAuthError("من فضلك أدخل رقم الهاتف أو البريد الإلكتروني وكلمة السر.");
      return;
    }

    const found = MEMBER_DEMO_ACCOUNTS.find(
      (acc) =>
        (acc.email.toLowerCase() === idClean ||
          acc.phone.toLowerCase() === idClean) &&
        acc.password === passClean
    );

    if (!found) {
      setAuthError("بيانات الدخول غير صحيحة.");
      return;
    }

    setAuthError("");
    setAuthMsg("");
    setAdminUnlocked(false);
    setCurrentUser(found);
    setScreen("app");
  };

  const quickLoginMemberRole = (role) => {
    const account = MEMBER_DEMO_ACCOUNTS.find((a) => a.role === role);
    if (!account) return;
    setAuthError("");
    setAuthMsg("");
    setAdminUnlocked(false);
    setCurrentUser(account);
    setScreen("app");
  };

  const handleForgotPassword = () => {
    setAuthError("");
    if (!identifier.trim()) {
      setAuthMsg(
        "أدخل رقم الهاتف أو البريد الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور."
      );
      return;
    }
    setAuthMsg(
      `تم إرسال تعليمات استعادة كلمة المرور إلى: ${identifier.trim()}`
    );
  };

  const handleContactAdmin = () => {
    setAuthError("");
    setAuthMsg(
      `تم فتح طلب تواصل مع إدارة ${academyName} لإنشاء حساب جديد.`
    );
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAdminUnlocked(false);
    setIdentifier("");
    setPassword("");
    setAuthError("");
    setAuthMsg("");
    setScreen("login");
  };

  // نافذة طلب كلمة سر الإدارة
  const renderAdminPasswordModal = () => {
    if (!adminPromptOpen) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
        <div
          dir="rtl"
          className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        >
          <h2 className="text-base font-extrabold text-[#0d3b2e]">
            دخول الإدارة
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            أدخل كلمة سر الإدارة للمتابعة
          </p>

          <form onSubmit={handleAdminPasswordSubmit} className="mt-4 space-y-3">
            <input
              type="password"
              value={adminPassInput}
              onChange={(e) => {
                setAdminPassInput(e.target.value);
                if (adminPassError) setAdminPassError("");
              }}
              placeholder="كلمة سر الإدارة"
              autoFocus
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0d3b2e] focus:outline-none"
            />

            {adminPassError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {adminPassError}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#0d3b2e] py-2.5 text-xs font-bold text-white hover:bg-[#144d3c] sm:text-sm"
              >
                تأكيد الدخول
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminPromptOpen(false);
                  setAdminPassInput("");
                  setAdminPassError("");
                }}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // 1) شاشة البداية
  if (screen === "splash") {
    return (
      <div
        dir="rtl"
        className={`flex min-h-screen flex-col items-center justify-between px-5 py-8 transition-colors ${
          isEmerald
            ? "bg-[#0d3b2e] text-[#f6f4ee]"
            : "bg-[#f6f4ee] text-[#0d3b2e]"
        }`}
      >
        {renderAdminPasswordModal()}

        <div className="flex w-full max-w-md items-center justify-between text-xs">
          <button
            type="button"
            onClick={() =>
              setThemeMode((prev) =>
                prev === "emerald" ? "offwhite" : "emerald"
              )
            }
            className={`rounded-full border px-3 py-1.5 font-semibold transition ${
              isEmerald
                ? "border-emerald-300/30 bg-white/10 text-emerald-100 hover:bg-white/15"
                : "border-[#0d3b2e]/20 bg-white text-[#0d3b2e] hover:bg-emerald-50"
            }`}
          >
            {isEmerald ? "خلفية أوف وايت هادئة" : "خلفية أخضر زمردي داكن"}
          </button>

          <input
            type="text"
            value={academyName}
            onChange={(e) => setAcademyName(e.target.value)}
            aria-label="اسم الأكاديمية"
            className={`w-44 rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none ${
              isEmerald
                ? "border-emerald-300/30 bg-white/10 text-white placeholder:text-emerald-200/60"
                : "border-[#0d3b2e]/20 bg-white text-[#0d3b2e]"
            }`}
          />
        </div>

        <div className="my-auto flex flex-col items-center text-center">
          <div
            className={`mb-5 flex h-24 w-24 items-center justify-center rounded-3xl border shadow-md ${
              isEmerald
                ? "border-amber-300/30 bg-[#144d3c] text-amber-300"
                : "border-[#0d3b2e]/15 bg-white text-[#0d3b2e]"
            }`}
          >
            <span className="text-4xl font-extrabold">۞</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {academyName || "أكاديمية القرآن"}
          </h1>
          <p
            className={`mt-2 max-w-sm text-sm ${
              isEmerald ? "text-emerald-100/80" : "text-slate-600"
            }`}
          >
            منصة متكاملة لتحفيظ القرآن الكريم، التسميع المباشر، متابعة الأولياء،
            وإدارة الحلقات
          </p>

          <button
            type="button"
            onClick={() => setScreen("login")}
            className={`mt-8 rounded-xl px-8 py-3.5 text-sm font-bold shadow-sm transition ${
              isEmerald
                ? "bg-amber-400 text-[#0d3b2e] hover:bg-amber-300"
                : "bg-[#0d3b2e] text-[#f6f4ee] hover:bg-[#144d3c]"
            }`}
          >
            الانتقال إلى تسجيل الدخول
          </button>
        </div>

        <p
          className={`text-xs ${
            isEmerald ? "text-emerald-200/70" : "text-slate-500"
          }`}
        >
          {academyName}
        </p>
      </div>
    );
  }

  // 2) شاشة تسجيل الدخول الموحدة
  if (screen === "login" || !currentUser) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#f6f4ee] px-4 py-8 text-slate-900"
      >
        {renderAdminPasswordModal()}

        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 text-center">
            <button
              type="button"
              onClick={() => setScreen("splash")}
              className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0d3b2e] text-xl font-bold text-amber-300"
              title="العودة لشاشة البداية"
            >
              ۞
            </button>
            <h1 className="text-xl font-extrabold text-[#0d3b2e]">
              {academyName}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              تسجيل الدخول الموحد — يتم تحديد نوع الحساب تلقائياً
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                رقم الهاتف أو البريد الإلكتروني
              </label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (authError) setAuthError("");
                }}
                placeholder="أدخل رقم الهاتف أو البريد الإلكتروني"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0d3b2e] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                كلمة السر
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (authError) setAuthError("");
                }}
                placeholder="أدخل كلمة السر"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0d3b2e] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {authError}
              </div>
            )}

            {authMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                {authMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#0d3b2e] py-3 text-sm font-bold text-white transition hover:bg-[#144d3c]"
            >
              دخول
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-semibold text-[#0d3b2e] underline-offset-4 hover:underline"
              >
                نسيت كلمة المرور
              </button>

              <button
                type="button"
                onClick={handleContactAdmin}
                className="font-semibold text-amber-700 underline-offset-4 hover:underline"
              >
                تواصل مع إدارة الأكاديمية
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="grid grid-cols-4 gap-2">
              {["طالب", "ولي أمر", "معلم"].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => quickLoginMemberRole(role)}
                  className="rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 transition hover:border-[#0d3b2e] hover:text-[#0d3b2e]"
                >
                  {role}
                </button>
              ))}
              <button
                type="button"
                onClick={openAdminPasswordPrompt}
                className="rounded-lg border border-[#0d3b2e]/30 bg-[#0d3b2e]/5 py-2 text-xs font-extrabold text-[#0d3b2e] transition hover:bg-[#0d3b2e] hover:text-white"
              >
                إدارة
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isAuthorizedAdmin =
    currentUser.role === "إدارة" && adminUnlocked === true;

  // 3) الواجهات بعد التوجيه التلقائي حسب نوع الحساب
  return (
    <div
      dir="rtl"
      className="flex min-h-screen flex-col bg-[#f6f4ee] text-slate-900"
    >
      {renderAdminPasswordModal()}

      <header className="flex items-center justify-between bg-[#0d3b2e] px-4 py-3 text-white shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-base font-bold text-amber-300">
            ۞
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">{academyName}</p>
            <p className="text-[11px] text-emerald-200">
              {currentUser.name} • حساب {currentUser.role}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isAuthorizedAdmin && (
            <button
              type="button"
              onClick={openAdminPasswordPrompt}
              className="rounded-lg border border-amber-300/40 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-white/20"
            >
              إدارة
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
          >
            خروج
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 p-4 pb-24">
        {currentUser.role === "طالب" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-extrabold text-[#0d3b2e]">
              واجهة الطالب — {studentTab}
            </h1>
            <p className="text-sm text-slate-600">
              تم تجهيز الهيكل الأساسي لواجهة الطالب (الرئيسية، المصحف، سجل
              الحفظ، حسابي).
            </p>
          </div>
        )}

        {currentUser.role === "معلم" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-extrabold text-[#0d3b2e]">
              واجهة المعلم / المحفظ — {teacherTab}
            </h1>
            <p className="text-sm text-slate-600">
              تم تجهيز الهيكل الأساسي لواجهة المعلم (حلقاتي، الطلاب، الواجبات،
              حسابي).
            </p>
          </div>
        )}

        {currentUser.role === "ولي أمر" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-extrabold text-[#0d3b2e]">
              واجهة ولي الأمر
            </h1>
            <p className="text-sm text-slate-600">
              تم تجهيز بوابة ولي الأمر.
            </p>
          </div>
        )}

        {isAuthorizedAdmin && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap gap-2">
              {[
                "المستخدمون",
                "مراقبة الحلقات الحية",
                "التقرير الشامل",
                "الإشعارات الجماعية",
              ].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAdminTab(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    adminTab === t
                      ? "bg-[#0d3b2e] text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <h1 className="text-lg font-extrabold text-[#0d3b2e]">
              لوحة التحكم وإدارة الأكاديمية — {adminTab}
            </h1>
            <p className="text-sm text-slate-600">
              تم فتح لوحة الإدارة بنجاح بكلمة السر المحددة.
            </p>
          </div>
        )}
      </main>

      {currentUser.role === "طالب" && (
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-slate-200 bg-white py-2 shadow-md">
          {[
            { label: "الرئيسية", icon: "⌂" },
            { label: "المصحف", icon: "📖" },
            { label: "سجل الحفظ", icon: "☰" },
            { label: "حسابي", icon: "◉" },
          ].map((item) => {
            const active = studentTab === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setStudentTab(item.label)}
                className={`flex flex-col items-center gap-0.5 py-1 text-xs font-bold ${
                  active ? "text-[#0d3b2e]" : "text-slate-400"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {currentUser.role === "معلم" && (
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-slate-200 bg-white py-2 shadow-md">
          {[
            { label: "حلقاتي", icon: "◷" },
            { label: "الطلاب", icon: "◈" },
            { label: "الواجبات", icon: "✎" },
            { label: "حسابي", icon: "◉" },
          ].map((item) => {
            const active = teacherTab === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setTeacherTab(item.label)}
                className={`flex flex-col items-center gap-0.5 py-1 text-xs font-bold ${
                  active ? "text-[#0d3b2e]" : "text-slate-400"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
