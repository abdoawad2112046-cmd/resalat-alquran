import React, { useState } from 'react';
import {
  BookOpen,
  Users,
  UserCheck,
  ShieldCheck,
  Calendar,
  Award,
  PlusCircle,
  Search,
  LogOut,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
} from 'lucide-react';

const INITIAL_FIXED_STUDENTS = [
  {
    id: 1,
    name: 'أحمد محمود حسن',
    age: 14,
    teacher: 'المعلم عبد الله محمد',
    surah: 'سورة البقرة',
    progress: 'الجزء 2 - مراجعة مستمرة',
    attendance: 'منتظم',
    points: 145,
  },
  {
    id: 2,
    name: 'سارة إبراهيم علي',
    age: 13,
    teacher: 'المعلمة هبة',
    surah: 'سورة آل عمران',
    progress: 'الجزء 4 - حفظ متقن',
    attendance: 'منتظم',
    points: 160,
  },
  {
    id: 3,
    name: 'يوسف خالد منصور',
    age: 15,
    teacher: 'معلم حازم',
    surah: 'سورة النساء',
    progress: 'الجزء 5 - تلاوة وتجويد',
    attendance: 'غاب جلسة',
    points: 120,
  },
];

const INITIAL_NEW_STUDENTS = [
  {
    id: 101,
    name: 'عمر طارق السيد',
    age: 12,
    preferredTeacher: 'المعلم محمد',
    level: 'مبتدئ - جزء عمّ',
    status: 'بانتظار التسكين',
  },
  {
    id: 102,
    name: 'مريم مصطفى كمال',
    age: 14,
    preferredTeacher: 'المعلمة هبة',
    level: 'متوسط - تبارك وعمّ',
    status: 'جاهزة للبدء',
  },
];

const INITIAL_TEACHERS = [
  { id: 1, name: 'المعلم عبد الله محمد', specialization: 'تحفيظ ومراجعة', studentsCount: 18, rating: '4.9' },
  { id: 2, name: 'المعلم محمد', specialization: 'تأسيس وتجويد', studentsCount: 14, rating: '4.8' },
  { id: 3, name: 'معلم حازم', specialization: 'حفظ ومراجعة أجزاء', studentsCount: 16, rating: '4.8' },
  { id: 4, name: 'المعلمة هبة', specialization: 'تحفيظ وتجويد للبنات', studentsCount: 20, rating: '5.0' },
];

const INITIAL_LOGS = [
  {
    id: 'LOG-01',
    type: 'متابعة',
    title: 'تحديث تقدم الطالب أحمد محمود حسن في سورة البقرة',
    actor: 'المعلم عبد الله محمد',
    time: 'اليوم - 03:30 م',
  },
  {
    id: 'LOG-02',
    type: 'تسجيل',
    title: 'إضافة طالب جديد: عمر طارق السيد (جزء عمّ)',
    actor: 'الإدارة',
    time: 'اليوم - 02:10 م',
  },
];

export default function App() {
  const [role, setRole] = useState('admin');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [fixedStudents, setFixedStudents] = useState(INITIAL_FIXED_STUDENTS);
  const [newStudents, setNewStudents] = useState(INITIAL_NEW_STUDENTS);
  const [teachers] = useState(INITIAL_TEACHERS);
  const [logs, setLogs] = useState(INITIAL_LOGS);

  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentAge, setNewStudentAge] = useState('');
  const [newStudentTeacher, setNewStudentTeacher] = useState('المعلم عبد الله محمد');
  const [newStudentLevel, setNewStudentLevel] = useState('جزء عمّ');

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const ageNum = Number(newStudentAge) || 13;
    const createdStudent = {
      id: Date.now(),
      name: newStudentName.trim(),
      age: ageNum,
      teacher: newStudentTeacher,
      surah: newStudentLevel,
      progress: 'بداية المسار القرآني',
      attendance: 'منتظم',
      points: 50,
    };

    setFixedStudents((prev) => [createdStudent, ...prev]);
    setNewStudents((prev) => [
      {
        id: Date.now() + 1,
        name: newStudentName.trim(),
        age: ageNum,
        preferredTeacher: newStudentTeacher,
        level: newStudentLevel,
        status: 'تم التسكين في الجدول الأساسي',
      },
      ...prev,
    ]);
    setLogs((prev) => [
      {
        id: `LOG-${Date.now().toString().slice(-4)}`,
        type: 'إضافة',
        title: `تسجيل وتسكين الطالب ${newStudentName.trim()} مع ${newStudentTeacher}`,
        actor: role === 'admin' ? 'المدير' : 'المعلم',
        time: 'الآن',
      },
      ...prev,
    ]);

    setNewStudentName('');
    setNewStudentAge('');
    setActiveTab('students');
  };

  const handleAwardPoints = (studentId) => {
    setFixedStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, points: student.points + 10 } : student
      )
    );
  };

  const filteredStudents = fixedStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.teacher.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.surah.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const roles = [
    { id: 'admin', label: 'المدير', icon: ShieldCheck },
    { id: 'teacher', label: 'المعلم', icon: UserCheck },
    { id: 'student', label: 'الطالب', icon: BookOpen },
    { id: 'parent', label: 'ولي الأمر', icon: Users },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-emerald-50/40 text-slate-800 font-sans">
      <header className="bg-emerald-900 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-emerald-950 flex items-center justify-center font-bold shadow">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">رسالة القرآن</h1>
              <p className="text-xs text-emerald-200">منظومة متابعة الحلقات والطلاب والتقارير</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-emerald-950/60 p-1 rounded-xl">
            {roles.map((r) => {
              const Icon = r.icon;
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active
                      ? 'bg-amber-400 text-emerald-950 shadow'
                      : 'text-emerald-100 hover:bg-emerald-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 space-y-2">
          <div className="bg-white rounded-2xl p-3 shadow-sm border border-emerald-100 space-y-1">
            {[
              { id: 'dashboard', label: 'اللوحة الرئيسية', icon: Sparkles },
              { id: 'students', label: 'الطلاب الثابتون', icon: Users },
              { id: 'new-students', label: 'الطلاب الجدد', icon: PlusCircle },
              { id: 'teachers', label: 'المعلمون والحلقات', icon: Award },
              { id: 'logs', label: 'السجلات والبيانات', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isSelected
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-gradient-to-br from-emerald-800 to-emerald-950 text-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold mb-1">
              <Calendar className="w-4 h-4" />
              <span>حالة النظام</span>
            </div>
            <p className="text-sm font-bold">الدور الحالي: {roles.find((r) => r.id === role)?.label}</p>
            <p className="text-xs text-emerald-200 mt-1">
              إجمالي الطلاب الثابتين: {fixedStudents.length} • الجدد: {newStudents.length}
            </p>
            <button
              onClick={() => setRole('student')}
              className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 py-2 rounded-lg transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تبديل سريع إلى عرض الطالب</span>
            </button>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
                  <p className="text-xs text-slate-500">الطلاب الثابتون</p>
                  <p className="text-2xl font-bold text-emerald-900 mt-1">{fixedStudents.length}</p>
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-700 mt-2">
                    <CheckCircle2 className="w-3.5 h-3.5" /> متابعة منتظمة
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
                  <p className="text-xs text-slate-500">الطلاب الجدد</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{newStudents.length}</p>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-700 mt-2">
                    <Clock className="w-3.5 h-3.5" /> بانتظار التسكين والانطلاق
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
                  <p className="text-xs text-slate-500">المعلمون النشطون</p>
                  <p className="text-2xl font-bold text-emerald-900 mt-1">{teachers.length}</p>
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-700 mt-2">
                    <Award className="w-3.5 h-3.5" /> حلقات تحفيظ ومراجعة
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm">
                <h2 className="text-base font-bold text-emerald-950 mb-3">إضافة طالب جديد بسرعة</h2>
                <form onSubmit={handleAddStudent} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    placeholder="اسم الطالب الثلاثي"
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="number"
                    placeholder="العمر"
                    value={newStudentAge}
                    onChange={(e) => setNewStudentAge(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <select
                    value={newStudentTeacher}
                    onChange={(e) => setNewStudentTeacher(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl px-4 py-2 text-sm transition"
                  >
                    إضافة وتسكين
                  </button>
                </form>
              </div>
            </>
          )}

          {activeTab === 'students' && (
            <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-emerald-950">جدول الطلاب الثابتين</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="ابحث باسم الطالب أو المعلم..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pr-9 pl-3 py-1.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2.5 px-3">الطالب</th>
                      <th className="py-2.5 px-3">المعلم</th>
                      <th className="py-2.5 px-3">الموضع / السورة</th>
                      <th className="py-2.5 px-3">المتابعة</th>
                      <th className="py-2.5 px-3">النقاط</th>
                      <th className="py-2.5 px-3">إجراء</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr key={student.id} className="border-b border-slate-50 hover:bg-emerald-50/40">
                        <td className="py-3 px-3 font-semibold text-slate-800">{student.name}</td>
                        <td className="py-3 px-3">{student.teacher}</td>
                        <td className="py-3 px-3">{student.surah}</td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-100 text-emerald-800">
                            {student.attendance}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-amber-600">{student.points}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleAwardPoints(student.id)}
                            className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold px-2.5 py-1 rounded-lg transition"
                          >
                            +10 نقاط
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'new-students' && (
            <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-emerald-950">الطلاب الجدد</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {newStudents.map((ns) => (
                  <div key={ns.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{ns.name}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {ns.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">العمر: {ns.age} سنة • المستوى: {ns.level}</p>
                    <p className="text-xs text-emerald-800 font-medium">المعلم المقترح: {ns.preferredTeacher}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'teachers' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teachers.map((t) => (
                <div key={t.id} className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-emerald-950">{t.name}</h3>
                    <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                      تقييم {t.rating}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">التخصص: {t.specialization}</p>
                  <p className="text-xs text-slate-500">عدد الطلاب: {t.studentsCount}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-emerald-950">سجل العمليات والبيانات</h2>
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div>
                    <span className="font-bold text-emerald-800 ml-2">[{log.type}]</span>
                    <span className="text-slate-800">{log.title}</span>
                  </div>
                  <div className="text-slate-500">
                    {log.actor} • {log.time}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
