import React, { useState } from 'react';
import {
  BookOpen,
  Users,
  UserCheck,
  ShieldCheck,
  Calendar,
  Award,
  Plus,
  Search,
  LogOut,
  CheckCircle2,
  Clock
} from 'lucide-react';

const INITIAL_STUDENTS = [
  {
    id: 1,
    name: 'أحمد محمود حسن',
    teacher: 'المعلم عبد الله محمد',
    juzCompleted: 18,
    currentSurah: 'سورة النور',
    attendance: '96%',
    lastEval: 'ممتاز (98/100)',
    status: 'منتظم'
  },
  {
    id: 2,
    name: 'يوسف إبراهيم السيد',
    teacher: 'المعلم محمد',
    juzCompleted: 12,
    currentSurah: 'سورة الفرقان',
    attendance: '91%',
    lastEval: 'جيد جداً (90/100)',
    status: 'منتظم'
  },
  {
    id: 3,
    name: 'مريم طارق علي',
    teacher: 'المعلمة هبة',
    juzCompleted: 24,
    currentSurah: 'سورة الأحقاف',
    attendance: '98%',
    lastEval: 'ممتاز (99/100)',
    status: 'متفوق'
  },
  {
    id: 4,
    name: 'عمر خالد عبد الرحمن',
    teacher: 'معلم حازم',
    juzCompleted: 7,
    currentSurah: 'سورة الأعراف',
    attendance: '84%',
    lastEval: 'جيد (82/100)',
    status: 'يحتاج متابعة'
  }
];

const INITIAL_TEACHERS = [
  { id: 1, name: 'المعلم عبد الله محمد', circle: 'حلقة الفرقان', studentsCount: 22, rating: '4.9' },
  { id: 2, name: 'المعلم محمد', circle: 'حلقة النور', studentsCount: 19, rating: '4.8' },
  { id: 3, name: 'معلم حازم', circle: 'حلقة البيان', studentsCount: 17, rating: '4.7' },
  { id: 4, name: 'المعلمة هبة', circle: 'حلقة الفتح', studentsCount: 24, rating: '5.0' }
];

export default function App() {
  const [role, setRole] = useState('admin'); // 'admin' | 'teacher' | 'student'
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [teachers] = useState(INITIAL_TEACHERS);
  const [searchTerm, setSearchTerm] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentTeacher, setNewStudentTeacher] = useState('المعلم عبد الله محمد');
  const [newStudentSurah, setNewStudentSurah] = useState('سورة البقرة');
  const [showAddForm, setShowAddForm] = useState(false);

  const filteredStudents = students.filter(
    (s) =>
      s.name.includes(searchTerm.trim()) ||
      s.teacher.includes(searchTerm.trim()) ||
      s.currentSurah.includes(searchTerm.trim())
  );

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    const item = {
      id: Date.now(),
      name: newStudentName.trim(),
      teacher: newStudentTeacher,
      juzCompleted: 1,
      currentSurah: newStudentSurah.trim() || 'سورة الفاتحة',
      attendance: '100%',
      lastEval: 'بداية موفقة',
      status: 'منتظم'
    };
    setStudents([item, ...students]);
    setNewStudentName('');
    setShowAddForm(false);
  };

  const handleIncrementJuz = (id) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              juzCompleted: Math.min(30, s.juzCompleted + 1),
              lastEval: 'تقدم جديد مسجل'
            }
          : s
      )
    );
  };

  const roleLabels = {
    admin: { title: 'لوحة الإدارة المركزية', badge: 'مشرف عام' },
    teacher: { title: 'بوابة المعلم والحلقات', badge: 'معلم قرآن' },
    student: { title: 'بوابة الطالب وولي الأمر', badge: 'متابعة الأبناء' }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-emerald-50/50 text-slate-800">
      {/* الشريط العلوي */}
      <header className="bg-emerald-900 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-400/20 border border-amber-300/40 p-2.5 rounded-xl">
              <BookOpen className="w-7 h-7 text-amber-300" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">رسالة القرآن</h1>
              <p className="text-xs sm:text-sm text-emerald-200">
                منظومة متابعة الحلقات والتحفيظ والتقييم
              </p>
            </div>
          </div>

          {/* تبديل الأدوار */}
          <div className="flex flex-wrap items-center gap-2 bg-emerald-950/60 p-1.5 rounded-xl border border-emerald-700/60">
            <button
              onClick={() => setRole('admin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                role === 'admin'
                  ? 'bg-amber-400 text-emerald-950 shadow'
                  : 'text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>الإدارة</span>
            </button>

            <button
              onClick={() => setRole('teacher')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                role === 'teacher'
                  ? 'bg-amber-400 text-emerald-950 shadow'
                  : 'text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>المعلم</span>
            </button>

            <button
              onClick={() => setRole('student')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                role === 'student'
                  ? 'bg-amber-400 text-emerald-950 shadow'
                  : 'text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>الطالب / ولي الأمر</span>
            </button>
          </div>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* ترويسة الدور الحالي */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block text-xs font-semibold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full mb-2">
              {roleLabels[role].badge}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {roleLabels[role].title}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {role === 'admin' && 'إدارة الحلقات، متابعة المعلمين والطلاب، ومراقبة نسب الحفظ والانضباط.'}
              {role === 'teacher' && 'تسجيل تقدم الطلاب في الأجزاء والسور، وإضافة طلاب جدد للحلقات.'}
              {role === 'student' && 'متابعة السورة الحالية، عدد الأجزاء المحفوظة، الحضور، والتقييمات.'}
            </p>
          </div>

          {(role === 'admin' || role === 'teacher') && (
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة طالب جديد</span>
            </button>
          )}
        </div>

        {/* بطاقات الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
              <span>إجمالي الطلاب</span>
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{students.length}</p>
            <p className="text-xs text-emerald-700 mt-1">طلاب مسجلون في البرنامج</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
              <span>عدد المعلمين</span>
              <UserCheck className="w-5 h-5 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{teachers.length}</p>
            <p className="text-xs text-slate-500 mt-1">مشرفو حلقات التحفيظ</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
              <span>متوسط الحضور</span>
              <Calendar className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900">92%</p>
            <p className="text-xs text-emerald-700 mt-1">التزام يومي مستمر</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-sm mb-2">
              <span>أعلى إنجاز</span>
              <Award className="w-5 h-5 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-slate-900">
              {Math.max(...students.map((s) => s.juzCompleted))} أجزاء
            </p>
            <p className="text-xs text-slate-500 mt-1">من أصل 30 جزءاً</p>
          </div>
        </div>

        {/* نموذج إضافة طالب */}
        {showAddForm && (role === 'admin' || role === 'teacher') && (
          <form
            onSubmit={handleAddStudent}
            className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-4"
          >
            <h3 className="font-bold text-slate-900 text-base">بيانات الطالب الجديد</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">اسم الطالب</label>
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="مثال: عبد الرحمن أحمد"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">المعلم المسؤول</label>
                <select
                  value={newStudentTeacher}
                  onChange={(e) => setNewStudentTeacher(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">السورة الحالية</label>
                <input
                  type="text"
                  value={newStudentSurah}
                  onChange={(e) => setNewStudentSurah(e.target.value)}
                  placeholder="مثال: سورة الملك"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                حفظ الطالب
              </button>
            </div>
          </form>
        )}

        {/* البحث وجدول المتابعة */}
        <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-bold text-slate-900 text-base">سجل متابعة الحفظ والحلقات</h3>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث باسم الطالب أو المعلم أو السورة..."
                className="w-full pr-9 pl-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-emerald-900/5 text-slate-700 border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">الطالب</th>
                  <th className="py-3.5 px-4 font-semibold">المعلم</th>
                  <th className="py-3.5 px-4 font-semibold">السورة الحالية</th>
                  <th className="py-3.5 px-4 font-semibold">الأجزاء المحفوظة</th>
                  <th className="py-3.5 px-4 font-semibold">الحضور</th>
                  <th className="py-3.5 px-4 font-semibold">التقييم</th>
                  <th className="py-3.5 px-4 font-semibold">الحالة</th>
                  {(role === 'admin' || role === 'teacher') && (
                    <th className="py-3.5 px-4 font-semibold">إجراء</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-emerald-50/40 transition">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{student.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{student.teacher}</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-medium">
                      {student.currentSurah}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{student.juzCompleted}/30</span>
                        <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${(student.juzCompleted / 30) * 100}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{student.attendance}</td>
                    <td className="py-3.5 px-4 text-slate-700">{student.lastEval}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                          student.status === 'متفوق'
                            ? 'bg-amber-100 text-amber-800'
                            : student.status === 'منتظم'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {student.status === 'يحتاج متابعة' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {student.status}
                      </span>
                    </td>
                    {(role === 'admin' || role === 'teacher') && (
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleIncrementJuz(student.id)}
                          className="text-xs font-semibold bg-emerald-100 hover:bg-emerald-200 text-emerald-900 px-3 py-1.5 rounded-lg transition"
                        >
                          +1 جزء
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* قسم المعلمين والحلقات */}
        {role === 'admin' && (
          <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-900 text-base mb-4">الحلقات والمعلمون</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 space-y-1.5"
                >
                  <p className="font-bold text-slate-900">{teacher.name}</p>
                  <p className="text-xs text-emerald-700 font-medium">{teacher.circle}</p>
                  <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>الطلاب: {teacher.studentsCount}</span>
                    <span>التقييم: ★ {teacher.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* تذييل الصفحة */}
      <footer className="max-w-6xl mx-auto px-4 py-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
        <LogOut className="w-3.5 h-3.5 hidden" />
        <span>منصة رسالة القرآن — متابعة الحفظ والحلقات</span>
      </footer>
    </div>
  );
}
