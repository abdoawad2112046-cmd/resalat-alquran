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
  RefreshCw,
  Search,
  KeyRound,
  GraduationCap,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowLeft,
  Save,
  X,
  MessageSquare,
  Send,
  Archive,
  Target,
  Globe,
  Star,
} from "lucide-react";

const SUPABASE_URL = "https://lemwhzaewqrlzlhnamxc.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlbXdoemFld3FybHpsaG5hbXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxOTM5NjUsImV4cCI6MjExMjc2OTk2NX0.IuVZGdOoWv9tMgnyKidMEai7PWJO_KIdDVwOmPQjyM4";

const ADMIN_PASSCODE = "Risaltelquran###21112007";
const LOCAL_STORAGE_KEY = "resalat_alquran_platform_state_v5";
const CENTER_LOGO_URL =
  "https://raw.githubusercontent.com/abdoawad2112046-cmd/resalat-alquran/main/IMG-20261231-WA0000.jpg";

const EGYPT_TIMEZONE = "Africa/Cairo";

const TIMEZONE_OPTIONS = [
  { value: "Africa/Cairo", label: "مصر (توقيت القاهرة - الأساس)" },
  { value: "Asia/Qatar", label: "قطر (الدوحة)" },
  { value: "Asia/Riyadh", label: "السعودية (الرياض)" },
  { value: "Asia/Dubai", label: "الإمارات (دبي)" },
  { value: "Asia/Kuwait", label: "الكويت" },
  { value: "Asia/Bahrain", label: "البحرين" },
  { value: "Asia/Muscat", label: "عُمان" },
  { value: "Asia/Amman", label: "الأردن" },
  { value: "Asia/Beirut", label: "لبنان" },
  { value: "Europe/London", label: "بريطانيا (لندن)" },
  { value: "America/New_York", label: "أمريكا (نيويورك)" },
  { value: "America/Chicago", label: "أمريكا (شيكاغو)" },
  { value: "America/Los_Angeles", label: "أمريكا (لوس أنجلوس)" },
];

const EVALUATION_OPTIONS = ["ضعيف", "جيد", "جيد جداً", "ممتاز"];

const DAYS_OF_WEEK = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

const DURATION_OPTIONS = [
  { value: 30, label: "30 دقيقة" },
  { value: 45, label: "45 دقيقة" },
  { value: 60, label: "60 دقيقة" },
  { value: 90, label: "90 دقيقة" },
  { value: 120, label: "120 دقيقة" },
  { value: 150, label: "150 دقيقة" },
];

const HOURS_12 = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
];

const MINUTES_LIST = [
  "00",
  "05",
  "10",
  "15",
  "20",
  "25",
  "30",
  "35",
  "40",
  "45",
  "50",
  "55",
];

const ATTENDANCE_LABELS = {
  present: "حاضر",
  absent: "غائب",
  teacher_excuse: "اعتذار المعلم",
  student_excuse: "اعتذار الطالب",
  cancelled: "ملغي",
};

function countsTowardsHours(attendance) {
  return attendance === "present" || attendance === "absent";
}

function isLiveMeetingRecord(record) {
  if (!record || typeof record !== "object") return false;
  if (record.source === "live_session" || record.isLiveSession) return true;
  const topic = String(record.topic || "").toLowerCase();
  return (
    topic.includes("حصة مباشرة عبر zoom") ||
    topic.includes("حصة مباشرة عبر meet") ||
    topic.includes("live_session")
  );
}

function getTimezoneLabel(tz) {
  const found = TIMEZONE_OPTIONS.find((o) => o.value === tz);
  return found ? found.label : tz || "مصر (توقيت القاهرة)";
}

function to24Hour(hour12, minuteStr, period) {
  let h = Number(hour12) % 12;
  if (period === "م") h += 12;
  const m = Number(minuteStr || "0");
  return { hour24: h, minute: m };
}

function getScheduleSortMinutes(item) {
  const { hour24, minute } = to24Hour(
    item?.fromHour || "12",
    item?.fromMinute || "00",
    item?.fromPeriod || "ص"
  );
  return hour24 * 60 + minute;
}

function dedupeAndSortSchedules(list = []) {
  const byId = new Map();
  for (const item of list) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      const prevT = new Date(prev.updatedAt || prev.createdAt || 0).getTime();
      const nextT = new Date(item.updatedAt || item.createdAt || 0).getTime();
      if (nextT >= prevT) byId.set(item.id, item);
    }
  }

  const seenSlot = new Set();
  const unique = [];
  for (const item of byId.values()) {
    const slotKey = [
      item.teacherId || "",
      item.day || "",
      item.fromHour || "",
      item.fromMinute || "",
      item.fromPeriod || "",
      item.toHour || "",
      item.toMinute || "",
      item.toPeriod || "",
      (item.studentId || item.studentName || "").trim(),
      (item.lesson || "").trim(),
    ].join("|");
    if (seenSlot.has(slotKey)) continue;
    seenSlot.add(slotKey);
    unique.push(item);
  }

  return unique.sort((a, b) => {
    const diff = getScheduleSortMinutes(a) - getScheduleSortMinutes(b);
    if (diff !== 0) return diff;
    return String(a.studentName || "").localeCompare(
      String(b.studentName || ""),
      "ar"
    );
  });
}

function getTimezoneOffsetMinutes(timeZone, dateObj) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(dateObj);

    const map = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const asUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      hour,
      map.minute,
      map.second || 0
    );
    return (asUtc - dateObj.getTime()) / 60000;
  } catch {
    return 0;
  }
}

function dayNameToWeekdayIndex(dayName) {
  const map = {
    الأحد: 0,
    الإثنين: 1,
    الثلاثاء: 2,
    الأربعاء: 3,
    الخميس: 4,
    الجمعة: 5,
    السبت: 6,
  };
  return map[dayName] ?? 6;
}

function weekdayIndexToDayName(idx) {
  const map = {
    0: "الأحد",
    1: "الإثنين",
    2: "الثلاثاء",
    3: "الأربعاء",
    4: "الخميس",
    5: "الجمعة",
    6: "السبت",
  };
  return map[idx] ?? "السبت";
}

function formatDateInZone(dateObj, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hour12: true,
    }).formatToParts(dateObj);

    const map = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = p.value;
    }

    const weekdayMap = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const wdIdx = weekdayMap[map.weekday] ?? dateObj.getDay();
    const dayAr = weekdayIndexToDayName(wdIdx);
    const periodAr =
      String(map.dayPeriod || "").toLowerCase().includes("p") ? "م" : "ص";
    const hour12 = String(map.hour || "12").padStart(2, "0");
    const minute = String(map.minute || "00").padStart(2, "0");

    return {
      dayAr,
      timeFormatted: `${hour12}:${minute} ${periodAr}`,
    };
  } catch {
    return { dayAr: "السبت", timeFormatted: "12:00 م" };
  }
}

function convertEgyptScheduleToStudentZone(item, studentTimezone) {
  const targetTz = studentTimezone || EGYPT_TIMEZONE;
  const fromEgypt = to24Hour(
    item?.fromHour || "12",
    item?.fromMinute || "00",
    item?.fromPeriod || "م"
  );
  const toEgypt = to24Hour(
    item?.toHour || "12",
    item?.toMinute || "30",
    item?.toPeriod || "م"
  );

  const baseIdx = dayNameToWeekdayIndex(item?.day || "السبت");
  const offsetFromSat = (baseIdx + 1) % 7;
  const refDay = 2 + offsetFromSat;

  const makeInstantFromEgypt = (h24, min) => {
    const naiveUtc = Date.UTC(2027, 0, refDay, h24, min, 0);
    const egyptOffset = getTimezoneOffsetMinutes(
      EGYPT_TIMEZONE,
      new Date(naiveUtc)
    );
    return new Date(naiveUtc - egyptOffset * 60000);
  };

  const startInstant = makeInstantFromEgypt(fromEgypt.hour24, fromEgypt.minute);
  let endInstant = makeInstantFromEgypt(toEgypt.hour24, toEgypt.minute);
  if (endInstant.getTime() <= startInstant.getTime()) {
    endInstant = new Date(endInstant.getTime() + 24 * 60 * 60 * 1000);
  }

  const startTarget = formatDateInZone(startInstant, targetTz);
  const endTarget = formatDateInZone(endInstant, targetTz);

  return {
    day: startTarget.dayAr,
    rangeText: `من ${startTarget.timeFormatted} إلى ${endTarget.timeFormatted}`,
  };
}

const INITIAL_STATE = {
  teachers: [],
  students: [],
  sessions: [],
  records: [],
  notifications: [],
  schedules: [],
  messages: [],
  monthlyArchives: [],
  monthlyTargets: [],
  deletedTargets: {},
  deletedTeachers: {},
  deletedStudents: {},
  deletedSchedules: {},
  deletedRecords: {},
};

function generateCode(prefix) {
  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}-${randomDigits}`;
}

function mergeById(localArr = [], cloudArr = []) {
  const map = new Map();
  for (const item of cloudArr) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of localArr) {
    if (!item || !item.id) continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const localTime = new Date(
        item.updatedAt || item.createdAt || 0
      ).getTime();
      const cloudTime = new Date(
        existing.updatedAt || existing.createdAt || 0
      ).getTime();
      if (localTime >= cloudTime) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values());
}

function mergeDeletedMaps(localMap = {}, cloudMap = {}) {
  const result = { ...(cloudMap || {}) };
  for (const [id, ts] of Object.entries(localMap || {})) {
    const prevTs = result[id] ? new Date(result[id]).getTime() : 0;
    const nextTs = ts ? new Date(ts).getTime() : 0;
    if (nextTs >= prevTs) {
      result[id] = ts;
    }
  }
  return result;
}

function mergeWithTombstones(localArr = [], cloudArr = [], deletedMap = {}) {
  const merged = mergeById(localArr, cloudArr);
  return merged.filter((item) => {
    if (!item || !item.id) return false;
    const deletedAt = deletedMap?.[item.id];
    if (!deletedAt) return true;
    const delTime = new Date(deletedAt).getTime();
    const updTime = new Date(item.updatedAt || item.createdAt || 0).getTime();
    return updTime > delTime;
  });
}

function normalizeState(raw) {
  if (!raw || typeof raw !== "object") return { ...INITIAL_STATE };
  return {
    teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
    students: Array.isArray(raw.students) ? raw.students : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    records: Array.isArray(raw.records) ? raw.records : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
    schedules: Array.isArray(raw.schedules) ? raw.schedules : [],
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    monthlyArchives: Array.isArray(raw.monthlyArchives)
      ? raw.monthlyArchives
      : [],
    monthlyTargets: Array.isArray(raw.monthlyTargets)
      ? raw.monthlyTargets
      : [],
    deletedTargets:
      raw.deletedTargets && typeof raw.deletedTargets === "object"
        ? raw.deletedTargets
        : {},
    deletedTeachers:
      raw.deletedTeachers && typeof raw.deletedTeachers === "object"
        ? raw.deletedTeachers
        : {},
    deletedStudents:
      raw.deletedStudents && typeof raw.deletedStudents === "object"
        ? raw.deletedStudents
        : {},
    deletedSchedules:
      raw.deletedSchedules && typeof raw.deletedSchedules === "object"
        ? raw.deletedSchedules
        : {},
    deletedRecords:
      raw.deletedRecords && typeof raw.deletedRecords === "object"
        ? raw.deletedRecords
        : {},
  };
}

function getMonthKeyFromDate(dateInput) {
  const d = new Date(dateInput || Date.now());
  if (Number.isNaN(d.getTime())) return "2027-01";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getDateKeyFromMs(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMonthKeyArabic(monthKey) {
  if (!monthKey || !monthKey.includes("-")) return monthKey || "";
  const [y, m] = monthKey.split("-");
  const names = {
    "01": "يناير",
    "02": "فبراير",
    "03": "مارس",
    "04": "أبريل",
    "05": "مايو",
    "06": "يونيو",
    "07": "يوليو",
    "08": "أغسطس",
    "09": "سبتمبر",
    "10": "أكتوبر",
    "11": "نوفمبر",
    "12": "ديسمبر",
  };
  return `${names[m] || m} ${y}`;
}

function getNextMonthGraceDeadline(monthKey) {
  if (!monthKey || !monthKey.includes("-")) return null;
  const [yStr, mStr] = monthKey.split("-");
  let year = Number(yStr);
  let month = Number(mStr);
  month += 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  return new Date(year, month - 1, 7, 0, 0, 0, 0);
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

function format12hRange(item) {
  if (item?.fromHour && item?.toHour) {
    const fromPart = `${item.fromHour}:${item.fromMinute || "00"} ${
      item.fromPeriod || "م"
    }`;
    const toPart = `${item.toHour}:${item.toMinute || "00"} ${
      item.toPeriod || "م"
    }`;
    return `من ${fromPart} إلى ${toPart}`;
  }
  return item?.time || "";
}

function getTodayScheduleOccurrenceMs(item, referenceMs) {
  if (!item?.fromHour) return null;
  const d = new Date(referenceMs);
  const jsDay = d.getDay();
  const map = {
    6: "السبت",
    0: "الأحد",
    1: "الإثنين",
    2: "الثلاثاء",
    3: "الأربعاء",
    4: "الخميس",
    5: "الجمعة",
  };
  if (item.day !== map[jsDay]) return null;

  let h = Number(item.fromHour) % 12;
  if (item.fromPeriod === "م") h += 12;
  const min = Number(item.fromMinute || "0");
  const target = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    h,
    min,
    0,
    0
  );
  return target.getTime();
}

function isValidUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

function triggerDevicePushNotification(title, body, tag) {
  try {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return false;
    }
    if (Notification.permission !== "granted") {
      return false;
    }
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg && typeof reg.showNotification === "function") {
            reg.showNotification(title, {
              body,
              icon: CENTER_LOGO_URL,
              badge: CENTER_LOGO_URL,
              tag,
              renotify: true,
              dir: "rtl",
              lang: "ar",
              vibrate: [200, 100, 200],
            });
          } else {
            new Notification(title, {
              body,
              icon: CENTER_LOGO_URL,
              tag,
              dir: "rtl",
              lang: "ar",
            });
          }
        })
        .catch(() => {
          new Notification(title, {
            body,
            icon: CENTER_LOGO_URL,
            tag,
            dir: "rtl",
            lang: "ar",
          });
        });
      return true;
    }
    new Notification(title, {
      body,
      icon: CENTER_LOGO_URL,
      tag,
      dir: "rtl",
      lang: "ar",
    });
    return true;
  } catch {
    return false;
  }
}

function getSupabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function fetchCloudState() {
  const endpoint = `${SUPABASE_URL}/rest/v1/platform_state?id=eq.main&select=data`;
  const res = await fetch(endpoint, {
    method: "GET",
    cache: "no-store",
    headers: getSupabaseHeaders({ Accept: "application/json" }),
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
    headers: getSupabaseHeaders({
      Prefer: "resolution=merge-duplicates,return=representation",
    }),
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

function CenterLogo({
  className = "w-12 h-12",
  rounded = "rounded-2xl",
  padded = true,
}) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`${className} ${rounded} bg-amber-400/15 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0`}
      >
        <BookOpen className="w-1/2 h-1/2" />
      </div>
    );
  }

  return (
    <div
      className={`${className} ${rounded} bg-[#f7f4ed] border border-amber-300/60 shadow-md overflow-hidden flex items-center justify-center shrink-0 ${
        padded ? "p-1.5" : ""
      }`}
    >
      <img
        src={CENTER_LOGO_URL}
        alt="شعار مركز رسالة القرآن التعليمية"
        onError={() => setImgError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export default function App() {
  const [showIntroGate, setShowIntroGate] = useState(true);

  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? normalizeState(JSON.parse(saved)) : { ...INITIAL_STATE };
    } catch {
      return { ...INITIAL_STATE };
    }
  });

  const [cloudStatus, setCloudStatus] = useState("online");
  const [toast, setToast] = useState(null);
  const [pushPermission, setPushPermission] = useState(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  });

  // Role & Auth states
  const [activeRole, setActiveRole] = useState("student");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [adminPassError, setAdminPassError] = useState("");

  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [loggedInStudentId, setLoggedInStudentId] = useState(null);
  const [studentSiblingsList, setStudentSiblingsList] = useState([]);
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [studentTab, setStudentTab] = useState("overview");

  const [parentCodeInput, setParentCodeInput] = useState("");
  const [loggedInParentStudentId, setLoggedInParentStudentId] = useState(null);
  const [parentSelectedStudentId, setParentSelectedStudentId] = useState("ALL");
  const [parentTab, setParentTab] = useState("reports");

  const [teacherCodeInput, setTeacherCodeInput] = useState("");
  const [loggedInTeacherId, setLoggedInTeacherId] = useState(null);
  const [teacherTab, setTeacherTab] = useState("overview");
  const [teacherReportsStudentFilter, setTeacherReportsStudentFilter] =
    useState("ALL");

  const [adminTab, setAdminTab] = useState("dashboard");
  const [adminRecordsOpen, setAdminRecordsOpen] = useState(false);
  const [adminArchiveOpen, setAdminArchiveOpen] = useState(false);
  const [adminSchedulesOpen, setAdminSchedulesOpen] = useState(false);

  const [authError, setAuthError] = useState("");

  // Chat states (Parent <-> Admin)
  const [adminChatStudentId, setAdminChatStudentId] = useState("");
  const [adminChatInput, setAdminChatInput] = useState("");
  const [parentChatInput, setParentChatInput] = useState("");

  // Admin form states - Teacher
  const [teacherName, setTeacherName] = useState("");
  const [teacherPhone, setTeacherPhone] = useState("");
  const [teacherSpecialty, setTeacherSpecialty] = useState("تحفيظ وتجويد");
  const [teacherZoom, setTeacherZoom] = useState("");
  const [teacherMeet, setTeacherMeet] = useState("");
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [expandedTeacherId, setExpandedTeacherId] = useState(null);

  // Admin form states - Student
  const [studentName, setStudentName] = useState("");
  const [studentAge, setStudentAge] = useState("");
  const [studentTimezone, setStudentTimezone] = useState(EGYPT_TIMEZONE);
  const [studentTeacherId, setStudentTeacherId] = useState("");
  const [studentZoom, setStudentZoom] = useState("");
  const [studentZoomCustom, setStudentZoomCustom] = useState(false);
  const [studentFamilyMode, setStudentFamilyMode] = useState("new");
  const [siblingStudentId, setSiblingStudentId] = useState("");
  const [customFamilyParentCode, setCustomFamilyParentCode] = useState("");
  const [editingStudentCode, setEditingStudentCode] = useState("");
  const [editingParentCode, setEditingParentCode] = useState("");
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [lastCreatedStudent, setLastCreatedStudent] = useState(null);

  // Admin inline record editing state
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [recEditDurationMins, setRecEditDurationMins] = useState(30);
  const [recEditAttendance, setRecEditAttendance] = useState("present");
  const [recEditEvaluation, setRecEditEvaluation] = useState("ممتاز");
  const [recEditTopic, setRecEditTopic] = useState("");
  const [recEditHomework, setRecEditHomework] = useState("");
  const [recEditReview, setRecEditReview] = useState("");
  const [recEditNotes, setRecEditNotes] = useState("");
  const [adminRecordFilter, setAdminRecordFilter] = useState("");

  // Admin monthly archive selection
  const [archiveMonthKey, setArchiveMonthKey] = useState(() =>
    getMonthKeyFromDate(new Date())
  );

  // Admin schedule management states
  const [adminScheduleTeacherId, setAdminScheduleTeacherId] = useState("");
  const [adminScheduleFilterTeacherId, setAdminScheduleFilterTeacherId] =
    useState("");
  const [scheduleDay, setScheduleDay] = useState(() => {
    const jsDay = new Date().getDay();
    const map = {
      6: "السبت",
      0: "الأحد",
      1: "الإثنين",
      2: "الثلاثاء",
      3: "الأربعاء",
      4: "الخميس",
      5: "الجمعة",
    };
    return map[jsDay] || "السبت";
  });
  const [fromHour, setFromHour] = useState("08");
  const [fromMinute, setFromMinute] = useState("00");
  const [fromPeriod, setFromPeriod] = useState("م");
  const [toHour, setToHour] = useState("08");
  const [toMinute, setToMinute] = useState("30");
  const [toPeriod, setToPeriod] = useState("م");
  const [scheduleStudentId, setScheduleStudentId] = useState("");
  const [scheduleLesson, setScheduleLesson] = useState("");
  const [scheduleZoom, setScheduleZoom] = useState("");

  const [adminSearch, setAdminSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  // Session & Attendance states for Teacher
  const [sessionStudentId, setSessionStudentId] = useState("");
  const [sessionDateTime, setSessionDateTime] = useState("");
  const [sessionDurationMins, setSessionDurationMins] = useState(30);
  const [sessionHomework, setSessionHomework] = useState("");
  const [sessionReview, setSessionReview] = useState("");
  const [sessionAttendance, setSessionAttendance] = useState("present");
  const [sessionEvaluation, setSessionEvaluation] = useState("ممتاز");
  const [sessionNotes, setSessionNotes] = useState("");

  // Active live session tracker
  const [liveSession, setLiveSession] = useState(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const notifiedKeysRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);
  const archiveCleanupDoneRef = useRef(false);
  const savingLockRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const currentMonthKey = useMemo(
    () => getMonthKeyFromDate(nowTick),
    [nowTick]
  );

  const todayArabicName = useMemo(() => {
    const jsDay = new Date().getDay();
    const map = {
      6: "السبت",
      0: "الأحد",
      1: "الإثنين",
      2: "الثلاثاء",
      3: "الأربعاء",
      4: "الخميس",
      5: "الجمعة",
    };
    return map[jsDay] || "السبت";
  }, [nowTick]);

  const showToast = (message, type = "success") => {
    setToast({ id: Date.now(), message, type });
  };

  const requestPushPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast("هذا المتصفح لا يدعم إشعارات الهاتف", "warning");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === "granted") {
        showToast("تم تفعيل إشعارات الهاتف قبل الحصة بـ 10 دقائق", "success");
      } else {
        showToast("لم يتم السماح بإشعارات الهاتف", "warning");
      }
    } catch {
      showToast("تعذر طلب إذن الإشعارات", "warning");
    }
  };

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default" &&
      (loggedInStudentId || loggedInTeacherId)
    ) {
      Notification.requestPermission()
        .then((perm) => setPushPermission(perm))
        .catch(() => {});
    }
  }, [loggedInStudentId, loggedInTeacherId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (
      archiveCleanupDoneRef.current ||
      !Array.isArray(state.monthlyArchives) ||
      state.monthlyArchives.length === 0
    ) {
      return;
    }
    const now = Date.now();
    const validArchives = state.monthlyArchives.filter((arch) => {
      const deadline = getNextMonthGraceDeadline(arch.monthKey);
      if (!deadline) return true;
      return now < deadline.getTime();
    });
    if (validArchives.length !== state.monthlyArchives.length) {
      archiveCleanupDoneRef.current = true;
      setState((prev) => ({
        ...prev,
        monthlyArchives: validArchives,
      }));
    }
  }, [state.monthlyArchives, nowTick]);

  const syncFromCloud = async (silent = false) => {
    if (savingLockRef.current) return;
    try {
      const cloudData = await fetchCloudState();
      if (savingLockRef.current) return;
      if (cloudData) {
        setState((prev) => {
          const prevMsgIds = new Set((prev.messages || []).map((m) => m.id));
          const mergedDeletedTargets = mergeDeletedMaps(
            prev.deletedTargets,
            cloudData.deletedTargets
          );
          const mergedDeletedTeachers = mergeDeletedMaps(
            prev.deletedTeachers,
            cloudData.deletedTeachers
          );
          const mergedDeletedStudents = mergeDeletedMaps(
            prev.deletedStudents,
            cloudData.deletedStudents
          );
          const mergedDeletedSchedules = mergeDeletedMaps(
            prev.deletedSchedules,
            cloudData.deletedSchedules
          );
          const mergedDeletedRecords = mergeDeletedMaps(
            prev.deletedRecords,
            cloudData.deletedRecords
          );

          const mergedMessages = mergeById(
            prev.messages,
            cloudData.messages
          ).sort(
            (a, b) =>
              new Date(a.createdAt || 0).getTime() -
              new Date(b.createdAt || 0).getTime()
          );

          const mergedTargets = mergeWithTombstones(
            prev.monthlyTargets,
            cloudData.monthlyTargets,
            mergedDeletedTargets
          );

          const mergedTeachers = mergeWithTombstones(
            prev.teachers,
            cloudData.teachers,
            mergedDeletedTeachers
          );

          const mergedStudents = mergeWithTombstones(
            prev.students,
            cloudData.students,
            mergedDeletedStudents
          );

          const mergedSchedules = dedupeAndSortSchedules(
            mergeWithTombstones(
              prev.schedules,
              cloudData.schedules,
              mergedDeletedSchedules
            )
          );

          const mergedRecords = mergeWithTombstones(
            prev.records,
            cloudData.records,
            mergedDeletedRecords
          );

          const hasNewMsg = mergedMessages.some((m) => !prevMsgIds.has(m.id));
          if (silent && hasNewMsg) {
            showToast("وصلت رسالة جديدة في الشات", "info");
          }

          return {
            teachers: mergedTeachers,
            students: mergedStudents,
            sessions: mergeById(prev.sessions, cloudData.sessions),
            records: mergedRecords,
            notifications: mergeById(prev.notifications, cloudData.notifications),
            schedules: mergedSchedules,
            messages: mergedMessages,
            monthlyArchives: mergeById(
              prev.monthlyArchives,
              cloudData.monthlyArchives
            ),
            monthlyTargets: mergedTargets,
            deletedTargets: mergedDeletedTargets,
            deletedTeachers: mergedDeletedTeachers,
            deletedStudents: mergedDeletedStudents,
            deletedSchedules: mergedDeletedSchedules,
            deletedRecords: mergedDeletedRecords,
          };
        });
      }
      setCloudStatus("online");
      if (!silent) {
        showToast("تمت مزامنة البيانات", "success");
      }
    } catch {
      setCloudStatus("local");
      if (!silent) {
        showToast("تعذر الوصول للسحابة؛ يتم العمل محلياً حالياً", "warning");
      }
    }
  };

  useEffect(() => {
    syncFromCloud(true);
    const poll = setInterval(() => {
      syncFromCloud(true);
    }, 5000);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isFirstLoadRef.current) {
      isFirstLoadRef.current = false;
      return;
    }
    let cancelled = false;
    const pushUpdate = async () => {
      savingLockRef.current = true;
      try {
        await saveCloudState(state);
        if (!cancelled) {
          setCloudStatus("online");
        }
      } catch {
        if (!cancelled) {
          setCloudStatus("local");
        }
      } finally {
        savingLockRef.current = false;
      }
    };
    const timer = setTimeout(pushUpdate, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state]);

  useEffect(() => {
    if (!adminScheduleTeacherId && state.teachers.length > 0) {
      setAdminScheduleTeacherId(state.teachers[0].id);
    }
  }, [state.teachers, adminScheduleTeacherId]);

  useEffect(() => {
    if (!adminChatStudentId && state.students.length > 0) {
      setAdminChatStudentId(state.students[0].id);
    }
  }, [state.students, adminChatStudentId]);

  useEffect(() => {
    if (studentZoomCustom) return;
    const selectedTeacher = state.teachers.find((t) => t.id === studentTeacherId);
    setStudentZoom(selectedTeacher?.zoomUrl || "");
  }, [studentTeacherId, state.teachers, studentZoomCustom]);

  // إشعار تلقائي في الخلفية قبل 10 دقائق للطالب والمعلم
  useEffect(() => {
    const tenMinsMs = 10 * 60 * 1000;
    const newNotifications = [];
    const toastMessages = [];

    const dispatchReminder = ({
      baseKey,
      teacherId,
      studentId,
      studentName,
      scheduledAt,
    }) => {
      const studentBody = "ستبدأ الحصة بعد 10 دقائق";
      const teacherBody = `ستبدأ الحصة الخاصة بالطالب ${
        studentName || "حلقة عامة"
      } بعد 10 دقائق`;

      if (studentId) {
        const sKey = `${baseKey}_student_${studentId}`;
        if (!notifiedKeysRef.current.has(sKey)) {
          notifiedKeysRef.current.add(sKey);
          const nowIso = new Date().toISOString();
          newNotifications.push({
            id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            autoReminderKey: sKey,
            type: "auto_10m_student",
            teacherId: teacherId || "",
            studentId,
            title: "تنبيه الحصة",
            message: studentBody,
            scheduledAt,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          if (loggedInStudentId === studentId) {
            triggerDevicePushNotification(
              "منصة مركز رسالة القرآن",
              studentBody,
              sKey
            );
            toastMessages.push(studentBody);
          }
        }
      }

      if (teacherId) {
        const tKey = `${baseKey}_teacher_${teacherId}`;
        if (!notifiedKeysRef.current.has(tKey)) {
          notifiedKeysRef.current.add(tKey);
          const nowIso = new Date().toISOString();
          newNotifications.push({
            id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            autoReminderKey: tKey,
            type: "auto_10m_teacher",
            teacherId,
            studentId: studentId || "",
            title: "تنبيه الحصة",
            message: teacherBody,
            scheduledAt,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          if (loggedInTeacherId === teacherId) {
            triggerDevicePushNotification(
              "منصة مركز رسالة القرآن",
              teacherBody,
              tKey
            );
            toastMessages.push(teacherBody);
          }
        }
      }
    };

    state.sessions.forEach((sess) => {
      if (!sess.scheduledAt || sess.status === "completed") return;
      const targetTime = new Date(sess.scheduledAt).getTime();
      if (Number.isNaN(targetTime)) return;
      const diff = targetTime - nowTick;
      if (diff > 0 && diff <= tenMinsMs) {
        const st = state.students.find((s) => s.id === sess.studentId);
        dispatchReminder({
          baseKey: `sess_${sess.id}`,
          teacherId: sess.teacherId,
          studentId: sess.studentId,
          studentName: st?.name || "حلقة عامة",
          scheduledAt: sess.scheduledAt,
        });
      }
    });

    const dateKey = getDateKeyFromMs(nowTick);
    state.schedules.forEach((item) => {
      const targetTime = getTodayScheduleOccurrenceMs(item, nowTick);
      if (!targetTime) return;
      const diff = targetTime - nowTick;
      if (diff > 0 && diff <= tenMinsMs) {
        const st = state.students.find((s) => s.id === item.studentId);
        dispatchReminder({
          baseKey: `sch_${item.id}_${dateKey}`,
          teacherId: item.teacherId,
          studentId: item.studentId || "",
          studentName: st?.name || item.studentName || "حلقة عامة",
          scheduledAt: new Date(targetTime).toISOString(),
        });
      }
    });

    if (newNotifications.length > 0) {
      setState((prev) => ({
        ...prev,
        notifications: [...newNotifications, ...(prev.notifications || [])],
      }));
      if (toastMessages.length > 0) {
        showToast(toastMessages[0], "info");
      }
    }
  }, [
    nowTick,
    state.sessions,
    state.schedules,
    state.students,
    loggedInStudentId,
    loggedInTeacherId,
  ]);

  const getTeacherById = (id) => state.teachers.find((t) => t.id === id) || null;
  const getStudentById = (id) => state.students.find((s) => s.id === id) || null;

  const getFamilySiblings = (student) => {
    if (!student) return [];
    const code = (student.parentCode || "").trim().toUpperCase();
    if (!code) return [student];
    const matches = state.students.filter(
      (s) => (s.parentCode || "").trim().toUpperCase() === code
    );
    return matches.length > 0 ? matches : [student];
  };

  const getStudentZoomLink = (student) => {
    if (!student) return "";
    if (student.zoomUrl && student.zoomUrl.trim()) return student.zoomUrl.trim();
    const tch = getTeacherById(student.teacherId);
    return tch?.zoomUrl?.trim() || "";
  };

  const getStudentMeetLink = (student) => {
    if (!student) return "";
    const tch = getTeacherById(student.teacherId);
    return tch?.meetUrl?.trim() || "";
  };

  const getTeacherMinutesForMonth = (
    teacherId,
    monthKey = currentMonthKey
  ) => {
    return state.records
      .filter((r) => {
        if (r.teacherId !== teacherId) return false;
        if (isLiveMeetingRecord(r)) return false;
        if (!countsTowardsHours(r.attendance)) return false;
        return getMonthKeyFromDate(r.date || r.createdAt) === monthKey;
      })
      .reduce((acc, r) => acc + (Number(r.durationMins) || 0), 0);
  };

  const getTeacherMinutesTotal = (teacherId) =>
    getTeacherMinutesForMonth(teacherId, currentMonthKey);

  const getStudentMinutesForMonth = (
    studentId,
    monthKey = currentMonthKey
  ) => {
    return state.records
      .filter((r) => {
        if (r.studentId !== studentId) return false;
        if (isLiveMeetingRecord(r)) return false;
        if (!countsTowardsHours(r.attendance)) return false;
        return getMonthKeyFromDate(r.date || r.createdAt) === monthKey;
      })
      .reduce((acc, r) => acc + (Number(r.durationMins) || 0), 0);
  };

  const handleArchiveMonth = (targetMonthKey = archiveMonthKey) => {
    if (!targetMonthKey) return;
    const monthRecords = state.records.filter(
      (r) => getMonthKeyFromDate(r.date || r.createdAt) === targetMonthKey
    );
    if (monthRecords.length === 0) {
      showToast(
        `لا توجد سجلات حصص في شهر ${formatMonthKeyArabic(targetMonthKey)} لأرشفتها.`,
        "warning"
      );
      return;
    }

    const breakdown = state.teachers.map((tch) => {
      const mins = monthRecords
        .filter(
          (r) =>
            r.teacherId === tch.id &&
            !isLiveMeetingRecord(r) &&
            countsTowardsHours(r.attendance)
        )
        .reduce((acc, r) => acc + (Number(r.durationMins) || 0), 0);
      return {
        teacherId: tch.id,
        teacherName: tch.name,
        teacherCode: tch.code,
        totalMins: mins,
      };
    });

    const newArchive = {
      id: `arch_${targetMonthKey}_${Date.now()}`,
      monthKey: targetMonthKey,
      archivedAt: new Date().toISOString(),
      breakdown,
    };

    setState((prev) => {
      const remainingArchives = prev.monthlyArchives.filter(
        (a) => a.monthKey !== targetMonthKey
      );
      const remainingRecords = prev.records.filter(
        (r) => getMonthKeyFromDate(r.date || r.createdAt) !== targetMonthKey
      );
      return {
        ...prev,
        monthlyArchives: [newArchive, ...remainingArchives],
        records: remainingRecords,
      };
    });

    showToast(
      `تم حفظ ساعات شهر ${formatMonthKeyArabic(
        targetMonthKey
      )} في الأرشيف وتصفير العداد الشهري.`,
      "success"
    );
  };

  const handleDeleteArchive = (archiveId) => {
    setState((prev) => ({
      ...prev,
      monthlyArchives: prev.monthlyArchives.filter((a) => a.id !== archiveId),
    }));
    showToast("تم حذف الأرشيف الشهري", "info");
  };

  const sendParentAdminMessage = ({ studentId, senderRole, text }) => {
    const clean = (text || "").trim();
    if (!clean || !studentId) return;
    const nowIso = new Date().toISOString();
    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      studentId,
      senderRole,
      text: clean,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => {
      const next = {
        ...prev,
        messages: [...prev.messages, msg],
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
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
    setTeacherMeet("");
    setEditingTeacherId(null);
  };

  const handleSaveTeacher = (e) => {
    e.preventDefault();
    if (!teacherName.trim()) {
      showToast("يرجى إدخال اسم المعلم", "warning");
      return;
    }
    const cleanZoom = teacherZoom.trim();
    const cleanMeet = teacherMeet.trim();
    const nowIso = new Date().toISOString();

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
                meetUrl: cleanMeet,
                updatedAt: nowIso,
              }
            : t
        );
        const updatedStudents = prev.students.map((s) => {
          if (s.teacherId === editingTeacherId && !s.hasCustomZoom) {
            return { ...s, zoomUrl: cleanZoom, updatedAt: nowIso };
          }
          return s;
        });
        return {
          ...prev,
          teachers: updatedTeachers,
          students: updatedStudents,
        };
      });
      showToast("تم تحديث بيانات المعلم وروابط الزوم وجوجل ميت بنجاح", "success");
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
      meetUrl: cleanMeet,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      const nextDeleted = { ...(prev.deletedTeachers || {}) };
      delete nextDeleted[newTeacher.id];
      const next = {
        ...prev,
        teachers: [...prev.teachers, newTeacher],
        deletedTeachers: nextDeleted,
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    showToast(
      `تم إضافة المعلم (${newTeacher.name}) بكود: ${newTeacher.code}`,
      "success"
    );
    resetTeacherForm();
  };

  const handleEditTeacher = (tch) => {
    setEditingTeacherId(tch.id);
    setExpandedTeacherId(tch.id);
    setTeacherName(tch.name || "");
    setTeacherPhone(tch.phone || "");
    setTeacherSpecialty(tch.specialty || "تحفيظ وتجويد");
    setTeacherZoom(tch.zoomUrl || "");
    setTeacherMeet(tch.meetUrl || "");
  };

  const handleDeleteTeacher = (id) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const next = {
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
        students: prev.students.map((s) =>
          s.teacherId === id ? { ...s, teacherId: "", updatedAt: nowIso } : s
        ),
        schedules: prev.schedules.filter((item) => item.teacherId !== id),
        deletedTeachers: {
          ...(prev.deletedTeachers || {}),
          [id]: nowIso,
        },
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    if (expandedTeacherId === id) setExpandedTeacherId(null);
    if (editingTeacherId === id) resetTeacherForm();
    if (loggedInTeacherId === id) setLoggedInTeacherId(null);
    showToast("تم حذف المعلم نهائياً", "info");
  };

  // Student CRUD
  const resetStudentForm = () => {
    setStudentName("");
    setStudentAge("");
    setStudentTimezone(EGYPT_TIMEZONE);
    setStudentTeacherId("");
    setStudentZoom("");
    setStudentZoomCustom(false);
    setStudentFamilyMode("new");
    setSiblingStudentId("");
    setCustomFamilyParentCode("");
    setEditingStudentCode("");
    setEditingParentCode("");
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
    const resolvedTz = studentTimezone || EGYPT_TIMEZONE;
    const nowIso = new Date().toISOString();

    if (editingStudentId) {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === editingStudentId
            ? {
                ...s,
                name: studentName.trim(),
                age: studentAge.trim(),
                timezone: resolvedTz,
                code: editingStudentCode.trim().toUpperCase() || s.code,
                parentCode:
                  editingParentCode.trim().toUpperCase() || s.parentCode,
                teacherId: studentTeacherId,
                zoomUrl: resolvedZoom,
                hasCustomZoom:
                  Boolean(studentZoom.trim()) &&
                  studentZoom.trim() !== (assignedTeacher?.zoomUrl?.trim() || ""),
                updatedAt: nowIso,
              }
            : s
        ),
        records: prev.records.map((r) =>
          r.studentId === editingStudentId
            ? { ...r, studentName: studentName.trim() }
            : r
        ),
      }));
      showToast("تم تحديث كافة بيانات الطالب ومنطقته الزمنية بنجاح", "success");
      resetStudentForm();
      return;
    }

    let resolvedParentCode = generateCode("PRT");
    if (studentFamilyMode === "sibling" && siblingStudentId) {
      const sibling = getStudentById(siblingStudentId);
      if (sibling?.parentCode) {
        resolvedParentCode = sibling.parentCode.trim().toUpperCase();
      }
    } else if (
      studentFamilyMode === "custom" &&
      customFamilyParentCode.trim()
    ) {
      resolvedParentCode = customFamilyParentCode.trim().toUpperCase();
    }

    const newStudent = {
      id: `std_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      code: generateCode("STD"),
      parentCode: resolvedParentCode,
      name: studentName.trim(),
      age: studentAge.trim(),
      timezone: resolvedTz,
      teacherId: studentTeacherId,
      zoomUrl: resolvedZoom,
      hasCustomZoom:
        Boolean(studentZoom.trim()) &&
        studentZoom.trim() !== (assignedTeacher?.zoomUrl?.trim() || ""),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      const nextDeleted = { ...(prev.deletedStudents || {}) };
      delete nextDeleted[newStudent.id];
      const next = {
        ...prev,
        students: [...prev.students, newStudent],
        deletedStudents: nextDeleted,
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    setLastCreatedStudent({
      name: newStudent.name,
      code: newStudent.code,
      parentCode: newStudent.parentCode,
    });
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
    setStudentTimezone(std.timezone || EGYPT_TIMEZONE);
    setEditingStudentCode(std.code || "");
    setEditingParentCode(std.parentCode || "");
    setStudentTeacherId(std.teacherId || "");
    setStudentZoom(getStudentZoomLink(std));
    setStudentZoomCustom(Boolean(std.hasCustomZoom));
  };

  const handleDeleteStudent = (id) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const next = {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        sessions: prev.sessions.filter((sess) => sess.studentId !== id),
        records: prev.records.filter((r) => r.studentId !== id),
        schedules: prev.schedules.filter((item) => item.studentId !== id),
        messages: prev.messages.filter((m) => m.studentId !== id),
        monthlyTargets: prev.monthlyTargets.filter((t) => t.studentId !== id),
        deletedStudents: {
          ...(prev.deletedStudents || {}),
          [id]: nowIso,
        },
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    if (editingStudentId === id) resetStudentForm();
    if (loggedInStudentId === id) setLoggedInStudentId(null);
    if (loggedInParentStudentId === id) {
      setLoggedInParentStudentId(null);
      setParentSelectedStudentId("ALL");
    }
    showToast("تم حذف الطالب وسجلاته نهائياً", "info");
  };

  // Record editing & deletion
  const startEditingRecord = (rec) => {
    setEditingRecordId(rec.id);
    const savedMins = Number(rec.durationMins) || 30;
    const closestOption = DURATION_OPTIONS.some((o) => o.value === savedMins)
      ? savedMins
      : 30;
    setRecEditDurationMins(closestOption);
    setRecEditAttendance(rec.attendance || "present");
    setRecEditEvaluation(rec.evaluation || "ممتاز");
    setRecEditTopic(rec.topic || "");
    setRecEditHomework(rec.homework || "");
    setRecEditReview(rec.review || "");
    setRecEditNotes(rec.notes || "");
  };

  const cancelEditingRecord = () => {
    setEditingRecordId(null);
  };

  const handleSaveRecordEdit = (e, recordId) => {
    e.preventDefault();
    const cleanMins = Math.max(0, Number(recEditDurationMins) || 0);
    const countedMins = countsTowardsHours(recEditAttendance) ? cleanMins : 0;
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      records: prev.records.map((r) =>
        r.id === recordId
          ? {
              ...r,
              durationMins: countedMins,
              attendance: recEditAttendance,
              evaluation: recEditEvaluation || "ممتاز",
              topic: recEditTopic.trim() || "حصة متابعة",
              homework: recEditHomework.trim(),
              review: recEditReview.trim(),
              notes: recEditNotes.trim(),
              updatedAt: nowIso,
            }
          : r
      ),
    }));
    setEditingRecordId(null);
    showToast("تم تعديل السجل وتقييم الطالب بنجاح", "success");
  };

  const handleDeleteRecord = async (recordId) => {
    const nowIso = new Date().toISOString();
    const currentState = stateRef.current;
    const nextState = {
      ...currentState,
      records: (currentState.records || []).filter((r) => r.id !== recordId),
      deletedRecords: {
        ...(currentState.deletedRecords || {}),
        [recordId]: nowIso,
      },
    };

    savingLockRef.current = true;
    setState(nextState);
    if (editingRecordId === recordId) setEditingRecordId(null);

    try {
      await saveCloudState(nextState);
      setCloudStatus("online");
      showToast("تم حذف التقرير نهائياً من عند المعلم والطالب", "info");
    } catch {
      setCloudStatus("local");
      showToast("تم الحذف محلياً وسيُزامن مع السحابة تلقائياً", "warning");
    } finally {
      setTimeout(() => {
        savingLockRef.current = false;
      }, 600);
    }
  };

  // Logins
  const handleTeacherCodeLogin = (e) => {
    e.preventDefault();
    const code = teacherCodeInput.trim().toUpperCase();
    const found = state.teachers.find((t) => t.code.toUpperCase() === code);
    if (found) {
      setLoggedInTeacherId(found.id);
      setTeacherTab("overview");
      setTeacherReportsStudentFilter("ALL");
      setAuthError("");
      const firstStudent = state.students.find((s) => s.teacherId === found.id);
      if (firstStudent) {
        setSessionStudentId(firstStudent.id);
      }
      showToast(`أهلاً بك يا معلم ${found.name}`, "success");
    } else {
      setAuthError("كود المعلم غير موجود، تأكد من الكود أو أعد المحاولة.");
    }
  };

  const handleStudentCodeLogin = (e) => {
    e.preventDefault();
    const code = studentCodeInput.trim().toUpperCase();
    if (!code) {
      setAuthError("أدخل كود الطالب أو كود العائلة المشترك.");
      return;
    }

    const familyByParentCode = state.students.filter(
      (s) => (s.parentCode || "").trim().toUpperCase() === code
    );

    if (familyByParentCode.length > 1) {
      setStudentSiblingsList(familyByParentCode);
      setStudentPickerOpen(true);
      setLoggedInStudentId(null);
      setAuthError("");
      showToast(
        `اختر اسم الطالب لفتح جدوله (${familyByParentCode.length} إخوة)`,
        "info"
      );
      return;
    }

    const found =
      familyByParentCode[0] ||
      state.students.find((s) => s.code.toUpperCase() === code);

    if (found) {
      const siblings = getFamilySiblings(found);
      if (siblings.length > 1) {
        setStudentSiblingsList(siblings);
        setStudentPickerOpen(true);
        setLoggedInStudentId(null);
        setAuthError("");
        showToast(
          `اختر اسم الطالب لفتح جدوله (${siblings.length} إخوة)`,
          "info"
        );
        return;
      }
      setStudentSiblingsList([]);
      setStudentPickerOpen(false);
      setLoggedInStudentId(found.id);
      setStudentTab("overview");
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
      setParentSelectedStudentId("ALL");
      setParentTab("reports");
      setAuthError("");
      const familyCount = getFamilySiblings(found).length;
      showToast(
        familyCount > 1
          ? `تم فتح ملف المتابعة للعائلة (${familyCount} إخوة)`
          : `تم فتح ملف المتابعة الخاص بالطالب ${found.name}`,
        "success"
      );
    } else {
      setAuthError("كود ولي الأمر غير موجود، تأكد من الكود أو أعد المحاولة.");
    }
  };

  // Admin schedule CRUD
  const handleAdminAddScheduleLesson = (e) => {
    e.preventDefault();
    const targetTeacherId = adminScheduleTeacherId || state.teachers[0]?.id || "";
    if (!targetTeacherId) {
      showToast("أضف معلماً أولاً لتعيين جدول له", "warning");
      return;
    }
    if (!scheduleLesson.trim()) {
      showToast("يرجى كتابة اسم الدرس أو الجزء/السورة", "warning");
      return;
    }

    const tch = getTeacherById(targetTeacherId);
    const std = getStudentById(scheduleStudentId);
    const zoomToUse =
      scheduleZoom.trim() ||
      getStudentZoomLink(std) ||
      tch?.zoomUrl?.trim() ||
      "";

    const rangeLabel = `من ${fromHour}:${fromMinute} ${fromPeriod} إلى ${toHour}:${toMinute} ${toPeriod}`;
    const nowIso = new Date().toISOString();

    const newItem = {
      id: `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      teacherId: targetTeacherId,
      teacherName: tch?.name || "معلم",
      timezone: EGYPT_TIMEZONE,
      day: scheduleDay,
      fromHour,
      fromMinute,
      fromPeriod,
      toHour,
      toMinute,
      toPeriod,
      time: rangeLabel,
      studentId: scheduleStudentId || "",
      studentName: std?.name || "حلقة عامة",
      lesson: scheduleLesson.trim(),
      zoomUrl: zoomToUse,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      const nextDeleted = { ...(prev.deletedSchedules || {}) };
      delete nextDeleted[newItem.id];
      const next = {
        ...prev,
        schedules: dedupeAndSortSchedules([...prev.schedules, newItem]),
        deletedSchedules: nextDeleted,
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    setScheduleLesson("");
    showToast(
      `تم إضافة الموعد (${rangeLabel} بتوقيت مصر) لجدول المعلم ${tch?.name || ""}`,
      "success"
    );
  };

  const handleAdminDeleteScheduleLesson = (id) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const next = {
        ...prev,
        schedules: prev.schedules.filter((item) => item.id !== id),
        deletedSchedules: {
          ...(prev.deletedSchedules || {}),
          [id]: nowIso,
        },
      };
      saveCloudState(next).catch(() => {});
      return next;
    });
    showToast("تم حذف الموعد من الجدول", "info");
  };

  // Zoom / Meet session
  const startMeetingSession = ({
    actorRole,
    teacherId,
    studentId,
    meetingUrl,
    platformName = "زوم",
  }) => {
    if (actorRole === "parent") return;
    const cleanUrl = (meetingUrl || "").trim();
    if (!cleanUrl) {
      showToast(
        `لم يتم تحديد رابط ${platformName} ثابت بعد؛ يرجى إضافته من الإدارة.`,
        "warning"
      );
      return;
    }
    if (!isValidUrl(cleanUrl)) {
      showToast(
        `تأكد أن رابط ${platformName} يبدأ بـ https:// أو http://`,
        "warning"
      );
      return;
    }

    setLiveSession({
      id: `live_${Date.now()}`,
      actorRole,
      teacherId: teacherId || "",
      studentId: studentId || "",
      zoomUrl: cleanUrl,
      platformName,
    });

    window.open(cleanUrl, "_blank", "noopener,noreferrer");
  };

  const finishLiveSession = () => {
    if (!liveSession) return;
    setLiveSession(null);
    showToast(
      "تم إنهاء الحصة؛ أرسل التقرير والمدة المطلوبة من نموذج التقرير ليتم احتساب الساعات.",
      "info"
    );
  };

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
    showToast(
      "تم جدولة الحصة؛ سيُرسل إشعار تلقائي قبل 10 دقائق",
      "success"
    );
  };

  const handleAddRecord = (e, teacherId) => {
    e.preventDefault();
    const tch = getTeacherById(teacherId);
    const std = getStudentById(sessionStudentId);

    if (!std) {
      showToast("اختر الطالب لتسجيل الحصة والتقرير", "warning");
      return;
    }

    if (!sessionHomework.trim()) {
      showToast(
        "يجب كتابة الواجب المطلوب أولاً؛ لن يُرفع التقرير ولن تُحسب الحصة بدونه.",
        "warning"
      );
      return;
    }

    const mins = Math.max(0, Number(sessionDurationMins) || 0);
    const countedMins = countsTowardsHours(sessionAttendance) ? mins : 0;
    const nowIso = new Date().toISOString();

    const newRecord = {
      id: `rec_${Date.now()}`,
      source: "manual_report",
      teacherId,
      teacherName: tch?.name || "معلم",
      studentId: std.id,
      studentName: std.name,
      date: sessionDateTime
        ? new Date(sessionDateTime).toISOString()
        : nowIso,
      durationMins: countedMins,
      attendance: sessionAttendance,
      evaluation: sessionEvaluation || "ممتاز",
      topic: sessionHomework.trim(),
      homework: sessionHomework.trim(),
      review: sessionReview.trim(),
      notes: sessionNotes.trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      const nextDeleted = { ...(prev.deletedRecords || {}) };
      delete nextDeleted[newRecord.id];
      const next = {
        ...prev,
        records: [newRecord, ...prev.records],
        deletedRecords: nextDeleted,
      };
      saveCloudState(next).catch(() => {});
      return next;
    });

    setSessionHomework("");
    setSessionReview("");
    setSessionNotes("");
    showToast(`تم حفظ تقرير الحصة وتقييم الطالب (${std.name})`, "success");
  };

  const buildStudentReportText = (student) => {
    if (!student) return "";
    const tch = getTeacherById(student.teacherId);
    const stdRecords = state.records.filter(
      (r) => r.studentId === student.id && !isLiveMeetingRecord(r)
    );
    const presentCount = stdRecords.filter(
      (r) => r.attendance === "present"
    ).length;
    const absentCount = stdRecords.filter(
      (r) => r.attendance === "absent"
    ).length;
    const totalMins = stdRecords
      .filter((r) => countsTowardsHours(r.attendance))
      .reduce((sum, r) => sum + (Number(r.durationMins) || 0), 0);
    const latest = stdRecords[0];

    return [
      `📖 تقرير متابعة — منصة مركز رسالة القرآن التعليمية`,
      `• الطالب: ${student.name}`,
      `• المعلم: ${tch?.name || "غير محدد"}`,
      `• إجمالي الحصص: ${stdRecords.length} | حضور: ${presentCount} | غياب: ${absentCount}`,
      `• إجمالي مدة الحصص المحتسبة: ${formatDuration(totalMins)}`,
      latest ? `• آخر تقرير: ${formatDateTimeDisplay(latest.date)}` : "",
      latest?.evaluation ? `• تقييم الطالب: ${latest.evaluation}` : "",
      latest?.homework ? `• الواجب المطلوب: ${latest.homework}` : "",
      latest?.review ? `• المراجعة المطلوبة: ${latest.review}` : "",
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
        // fallback
      }
    }
    copyToClipboard(reportText);
  };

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

  const adminFilteredSchedules = useMemo(() => {
    const list = !adminScheduleFilterTeacherId
      ? state.schedules
      : state.schedules.filter(
          (item) => item.teacherId === adminScheduleFilterTeacherId
        );
    return dedupeAndSortSchedules(list);
  }, [state.schedules, adminScheduleFilterTeacherId]);

  const adminFilteredRecords = useMemo(() => {
    const q = adminRecordFilter.trim().toLowerCase();
    const visibleRecords = state.records.filter((r) => !isLiveMeetingRecord(r));
    if (!q) return visibleRecords;
    return visibleRecords.filter(
      (r) =>
        (r.teacherName || "").toLowerCase().includes(q) ||
        (r.studentName || "").toLowerCase().includes(q) ||
        (r.homework || "").toLowerCase().includes(q) ||
        (r.review || "").toLowerCase().includes(q)
    );
  }, [state.records, adminRecordFilter]);

  const loggedInTeacher = useMemo(
    () => state.teachers.find((t) => t.id === loggedInTeacherId) || null,
    [state.teachers, loggedInTeacherId]
  );

  const teacherStudents = useMemo(
    () =>
      loggedInTeacher
        ? state.students.filter((s) => s.teacherId === loggedInTeacher.id)
        : [],
    [state.students, loggedInTeacher]
  );

  const teacherSentReports = useMemo(() => {
    if (!loggedInTeacher) return [];
    return state.records.filter((r) => {
      if (isLiveMeetingRecord(r)) return false;
      const belongsToTeacher =
        r.teacherId === loggedInTeacher.id ||
        teacherStudents.some((s) => s.id === r.studentId);
      if (!belongsToTeacher) return false;
      if (teacherReportsStudentFilter === "ALL") return true;
      return r.studentId === teacherReportsStudentFilter;
    });
  }, [
    state.records,
    loggedInTeacher,
    teacherStudents,
    teacherReportsStudentFilter,
  ]);

  const loggedInStudent = useMemo(
    () => state.students.find((s) => s.id === loggedInStudentId) || null,
    [state.students, loggedInStudentId]
  );

  const studentSiblings = useMemo(() => {
    if (studentSiblingsList.length > 0) {
      const code = (studentSiblingsList[0]?.parentCode || "")
        .trim()
        .toUpperCase();
      if (code) {
        const refreshed = state.students.filter(
          (s) => (s.parentCode || "").trim().toUpperCase() === code
        );
        if (refreshed.length > 0) return refreshed;
      }
      return studentSiblingsList;
    }
    return getFamilySiblings(loggedInStudent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentSiblingsList, loggedInStudent, state.students]);

  const loggedInParentStudent = useMemo(
    () => state.students.find((s) => s.id === loggedInParentStudentId) || null,
    [state.students, loggedInParentStudentId]
  );

  const parentFamilyStudents = useMemo(
    () => getFamilySiblings(loggedInParentStudent),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loggedInParentStudent, state.students]
  );

  const parentActiveStudents = useMemo(() => {
    if (parentSelectedStudentId === "ALL") return parentFamilyStudents;
    const found = parentFamilyStudents.find(
      (s) => s.id === parentSelectedStudentId
    );
    return found ? [found] : parentFamilyStudents;
  }, [parentFamilyStudents, parentSelectedStudentId]);

  const parentChatTargetId =
    parentSelectedStudentId !== "ALL"
      ? parentSelectedStudentId
      : loggedInParentStudent?.id || "";

  if (showIntroGate) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-gradient-to-b from-[#0b2e26] via-[#114237] to-[#08211b] text-[#f9f5ec] flex items-center justify-center p-4 sm:p-6 font-sans"
      >
        <div className="max-w-2xl w-full rounded-[2rem] bg-white/[0.06] backdrop-blur-xl border border-amber-300/25 shadow-2xl p-7 sm:p-10 text-center space-y-6">
          <div className="mx-auto flex flex-col items-center gap-2">
            <CenterLogo
              className="w-24 h-24 sm:w-28 sm:h-28"
              rounded="rounded-3xl"
              padded
            />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 px-3.5 py-1 text-xs font-bold text-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>منصة مركز رسالة القرآن التعليمية</span>
            </div>
          </div>

          <div className="rounded-3xl bg-[#071d18]/75 border border-amber-300/20 px-6 py-7 space-y-4">
            <p className="text-2xl sm:text-3xl font-extrabold leading-relaxed text-amber-200">
              «وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا»
            </p>
            <div className="w-20 h-0.5 bg-amber-400/40 mx-auto rounded-full" />
            <p className="text-lg sm:text-xl font-bold leading-relaxed text-[#f9f5ec]">
              «اللهم اجعل القرآن ربيع قلبي وجلاء همي»
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowIntroGate(false)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 active:scale-[0.99] text-[#0b342b] font-extrabold px-8 py-3.5 text-base shadow-lg shadow-amber-950/40 transition"
          >
            <span>دخول إلى المنصة</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f7f4ed] text-stone-800 font-sans selection:bg-emerald-200 selection:text-emerald-950"
    >
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 max-w-md">
          <div
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-md transition-all ${
              toast.type === "success"
                ? "bg-[#0d352c] text-amber-50 border-amber-400/30"
                : toast.type === "warning"
                ? "bg-amber-950 text-amber-50 border-amber-700"
                : toast.type === "info"
                ? "bg-stone-900 text-stone-50 border-stone-700"
                : "bg-[#0d352c] text-white border-emerald-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            ) : toast.type === "warning" ? (
              <AlertCircle className="w-5 h-5 text-amber-300 shrink-0" />
            ) : (
              <Bell className="w-5 h-5 text-emerald-300 shrink-0" />
            )}
            <span className="leading-relaxed">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="bg-gradient-to-l from-[#0b342b] via-[#12463a] to-[#0a2c24] text-[#f9f5ec] shadow-md border-b border-amber-300/25 sticky top-0 z-30">
        <div className="h-1 w-full bg-gradient-to-l from-amber-300 via-amber-400 to-emerald-300" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setShowIntroGate(true)}
                title="عرض شاشة الآية والدعاء"
                className="group transition hover:scale-[1.03] active:scale-[0.98] shrink-0"
              >
                <CenterLogo
                  className="w-12 h-12 sm:w-14 sm:h-14"
                  rounded="rounded-2xl"
                  padded
                />
              </button>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                  منصة مركز رسالة القرآن التعليمية
                </h1>
                <p className="text-xs text-amber-200/85 mt-0.5">
                  وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا • اللهم اجعل القرآن ربيع قلبي وجلاء همي
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pushPermission !== "unsupported" && pushPermission !== "granted" && (
                <button
                  type="button"
                  onClick={requestPushPermission}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 px-3 py-1.5 text-xs font-bold text-amber-200 border border-amber-300/35 transition"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>تفعيل إشعارات الهاتف</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => syncFromCloud(false)}
                title="مزامنة يدوية"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-amber-100 border border-amber-200/20 transition"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    cloudStatus === "online" ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <RefreshCw className="w-3.5 h-3.5" />
                <span>مزامنة</span>
              </button>
            </div>
          </div>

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
                      ? "bg-amber-400 text-[#0b342b] shadow-md shadow-black/20"
                      : "bg-white/10 text-[#f9f5ec] hover:bg-white/15 border border-white/10"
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

      {liveSession && (
        <div className="bg-amber-50 border-b border-amber-300">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
              <div className="text-sm font-semibold text-amber-950">
                حصة {liveSession.platformName || "زوم"} مفتوحة (لا يتم احتساب
                وقت الزوم؛ المرجع هو التقرير فقط)
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={liveSession.zoomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-3.5 py-2 text-xs font-bold transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح نافذة الحصة</span>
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

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* ================= STUDENT VIEW ================= */}
        {activeRole === "student" && (
          <section className="space-y-6">
            {studentPickerOpen && studentSiblings.length > 1 ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-400/20 text-[#0b342b] border border-amber-400/40 flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-stone-900">
                        اختر اسم الطالب لفتح جدوله
                      </h2>
                      <p className="text-xs text-stone-500">
                        كود العائلة المشترك:{" "}
                        <span className="font-mono font-bold text-[#12463a]">
                          {studentSiblings[0]?.parentCode}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentPickerOpen(false);
                      setStudentSiblingsList([]);
                      setStudentCodeInput("");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 py-1.5 text-xs font-bold"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>خروج</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {studentSiblings.map((sib) => {
                    const tch = getTeacherById(sib.teacherId);
                    return (
                      <button
                        key={sib.id}
                        type="button"
                        onClick={() => {
                          setLoggedInStudentId(sib.id);
                          setStudentPickerOpen(false);
                          setStudentTab("schedule");
                          showToast(`تم فتح جدول ${sib.name}`, "success");
                        }}
                        className="w-full rounded-2xl bg-[#fbf9f5] hover:bg-[#12463a] text-stone-900 hover:text-white border border-amber-900/15 px-5 py-4 flex items-center justify-between gap-3 transition group"
                      >
                        <div className="text-right">
                          <div className="text-base font-extrabold">
                            {sib.name}
                          </div>
                          <div className="text-xs text-stone-500 group-hover:text-amber-100">
                            {tch?.name ? `المعلم: ${tch.name}` : "جدول الطالب"}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 text-[#0b342b] px-3.5 py-2 text-xs font-extrabold">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>الجدول</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : !loggedInStudent ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#12463a]/10 text-[#12463a] border border-[#12463a]/20 flex items-center justify-center">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول الطالب بالكود
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل الكود الخاص بك أو كود العائلة المشترك للإخوة لعرض الأسماء والجدول.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleStudentCodeLogin}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود الطالب / كود العائلة
                    </label>
                    <input
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => setStudentCodeInput(e.target.value)}
                      placeholder="مثال: STD-12345 أو PRT-12345"
                      className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#12463a] transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#12463a] hover:bg-[#0b342b] active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    دخول
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStudentTab("overview")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        studentTab === "overview"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>المتابعة والتقارير</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentTab("schedule")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        studentTab === "schedule"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>الجدول</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLoggedInStudentId(null);
                      setStudentSiblingsList([]);
                      setStudentPickerOpen(false);
                      setStudentCodeInput("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2 text-xs font-bold transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج</span>
                  </button>
                </div>

                {studentSiblings.length > 1 && (
                  <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#12463a]">
                      <Users className="w-4 h-4 text-amber-700" />
                      <span>إخوة العائلة ({studentSiblings.length}):</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {studentSiblings.map((sib) => {
                        const active =
                          sib.id === loggedInStudent.id &&
                          studentTab === "schedule";
                        return (
                          <button
                            key={sib.id}
                            type="button"
                            onClick={() => {
                              setLoggedInStudentId(sib.id);
                              setStudentTab("schedule");
                            }}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                              active
                                ? "bg-amber-400 text-[#0b342b] shadow-sm"
                                : sib.id === loggedInStudent.id
                                ? "bg-[#12463a] text-white"
                                : "bg-[#fbf9f5] text-stone-700 border border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            {sib.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {studentTab === "schedule" ? (
                  <StudentScheduleView
                    student={loggedInStudent}
                    teacher={getTeacherById(loggedInStudent.teacherId)}
                    schedules={dedupeAndSortSchedules(
                      state.schedules.filter(
                        (item) =>
                          item.studentId === loggedInStudent.id ||
                          (!item.studentId &&
                            item.teacherId === loggedInStudent.teacherId)
                      )
                    )}
                    todayArabicName={todayArabicName}
                    onStartZoom={(url) =>
                      startMeetingSession({
                        actorRole: "student",
                        teacherId: loggedInStudent.teacherId,
                        studentId: loggedInStudent.id,
                        meetingUrl: url || getStudentZoomLink(loggedInStudent),
                        platformName: "Zoom",
                      })
                    }
                    onStartMeet={(url) =>
                      startMeetingSession({
                        actorRole: "student",
                        teacherId: loggedInStudent.teacherId,
                        studentId: loggedInStudent.id,
                        meetingUrl: url || getStudentMeetLink(loggedInStudent),
                        platformName: "Google Meet",
                      })
                    }
                  />
                ) : (
                  <StudentPortalView
                    student={loggedInStudent}
                    teacher={getTeacherById(loggedInStudent.teacherId)}
                    zoomUrl={getStudentZoomLink(loggedInStudent)}
                    meetUrl={getStudentMeetLink(loggedInStudent)}
                    records={state.records.filter(
                      (r) =>
                        r.studentId === loggedInStudent.id &&
                        !isLiveMeetingRecord(r)
                    )}
                    sessions={state.sessions.filter(
                      (s) => s.studentId === loggedInStudent.id
                    )}
                    targets={state.monthlyTargets.filter(
                      (t) => t.studentId === loggedInStudent.id
                    )}
                    onStartZoom={() =>
                      startMeetingSession({
                        actorRole: "student",
                        teacherId: loggedInStudent.teacherId,
                        studentId: loggedInStudent.id,
                        meetingUrl: getStudentZoomLink(loggedInStudent),
                        platformName: "Zoom",
                      })
                    }
                    onStartMeet={() =>
                      startMeetingSession({
                        actorRole: "student",
                        teacherId: loggedInStudent.teacherId,
                        studentId: loggedInStudent.id,
                        meetingUrl: getStudentMeetLink(loggedInStudent),
                        platformName: "Google Meet",
                      })
                    }
                    onShareReport={() => handleShareReport(loggedInStudent)}
                    onLogout={() => {
                      setLoggedInStudentId(null);
                      setStudentSiblingsList([]);
                      setStudentPickerOpen(false);
                      setStudentCodeInput("");
                    }}
                  />
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= PARENT VIEW ================= */}
        {activeRole === "parent" && (
          <section className="space-y-6">
            {!loggedInParentStudent ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-800 border border-amber-400/30 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      متابعة ولي الأمر (تقارير العائلة)
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل كود ولي الأمر المشترك للاطلاع على تقارير كل الأبناء، جداولهم، والتواصل مع الإدارة.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleParentCodeLogin}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود ولي الأمر
                    </label>
                    <input
                      type="text"
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="مثال: PRT-12345"
                      className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#12463a] transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#12463a] hover:bg-[#0b342b] active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    عرض تقارير الأبناء
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setParentTab("reports")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        parentTab === "reports"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>
                        {parentSelectedStudentId === "ALL" &&
                        parentFamilyStudents.length > 1
                          ? "تقارير العائلة"
                          : "تقارير الطالب"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentTab("schedule")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        parentTab === "schedule"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>الجدول</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentTab("chat")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        parentTab === "chat"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>
                        شات مع الإدارة (
                        {
                          state.messages.filter(
                            (m) => m.studentId === parentChatTargetId
                          ).length
                        }
                        )
                      </span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoggedInParentStudentId(null);
                      setParentSelectedStudentId("ALL");
                      setParentCodeInput("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2 text-xs font-bold transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>خروج</span>
                  </button>
                </div>

                {parentFamilyStudents.length > 1 && (
                  <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#12463a]">
                      <Users className="w-4 h-4 text-amber-700" />
                      <span>
                        أبناء العائلة ({parentFamilyStudents.length}) — كود:{" "}
                        <span className="font-mono">
                          {loggedInParentStudent.parentCode}
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setParentSelectedStudentId("ALL")}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                          parentSelectedStudentId === "ALL"
                            ? "bg-amber-400 text-[#0b342b] shadow-sm"
                            : "bg-[#fbf9f5] text-stone-700 border border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        الكل
                      </button>
                      {parentFamilyStudents.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => setParentSelectedStudentId(child.id)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                            parentSelectedStudentId === child.id
                              ? "bg-amber-400 text-[#0b342b] shadow-sm"
                              : "bg-[#fbf9f5] text-stone-700 border border-stone-200 hover:bg-stone-100"
                          }`}
                        >
                          تقرير {child.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {parentTab === "chat" ? (
                  <ChatBox
                    title={`شات ولي الأمر مع الإدارة (بخصوص الطالب: ${
                      getStudentById(parentChatTargetId)?.name ||
                      loggedInParentStudent.name
                    })`}
                    myRole="parent"
                    messages={state.messages.filter(
                      (m) => m.studentId === parentChatTargetId
                    )}
                    value={parentChatInput}
                    onChange={setParentChatInput}
                    onSend={() => {
                      if (!parentChatInput.trim()) return;
                      sendParentAdminMessage({
                        studentId: parentChatTargetId,
                        senderRole: "parent",
                        text: parentChatInput,
                      });
                      setParentChatInput("");
                    }}
                  />
                ) : parentTab === "schedule" ? (
                  <div className="space-y-6">
                    {parentActiveStudents.map((child) => (
                      <StudentScheduleView
                        key={child.id}
                        student={child}
                        teacher={getTeacherById(child.teacherId)}
                        schedules={dedupeAndSortSchedules(
                          state.schedules.filter(
                            (item) =>
                              item.studentId === child.id ||
                              (!item.studentId &&
                                item.teacherId === child.teacherId)
                          )
                        )}
                        todayArabicName={todayArabicName}
                        showMeetingButtons={false}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {parentActiveStudents.map((child) => (
                      <ParentReportsView
                        key={child.id}
                        student={child}
                        teacher={getTeacherById(child.teacherId)}
                        records={state.records.filter(
                          (r) =>
                            r.studentId === child.id &&
                            !isLiveMeetingRecord(r)
                        )}
                        targets={state.monthlyTargets.filter(
                          (t) => t.studentId === child.id
                        )}
                        onShareReport={() => handleShareReport(child)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= TEACHER VIEW ================= */}
        {activeRole === "teacher" && (
          <section className="space-y-6">
            {!loggedInTeacher ? (
              <div className="max-w-xl mx-auto bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#12463a]/10 text-[#12463a] border border-[#12463a]/20 flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول المعلم بالكود
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل الكود الذي أرسلته لك الإدارة لعرض طلابك، جدولك، وتقارير الحصص.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleTeacherCodeLogin}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      كود المعلم
                    </label>
                    <input
                      type="text"
                      value={teacherCodeInput}
                      onChange={(e) => setTeacherCodeInput(e.target.value)}
                      placeholder="مثال: TCH-81093"
                      className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] focus:bg-white px-4 py-3 text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#12463a] transition"
                    />
                  </div>
                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                      {authError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#12463a] hover:bg-[#0b342b] active:scale-[0.99] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    دخول
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#12463a]/10 text-[#12463a] border border-[#12463a]/20 px-3 py-1 text-xs font-bold">
                          <UserCheck className="w-3.5 h-3.5" />
                          المعلم: {loggedInTeacher.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-700 px-3 py-1 text-xs font-mono font-semibold">
                          {loggedInTeacher.code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-900 border border-amber-400/30 px-3 py-1 text-xs font-semibold">
                          {loggedInTeacher.specialty || "تحفيظ وتجويد"}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 pt-1">
                        Zoom:{" "}
                        <span className="font-mono text-stone-700 break-all">
                          {loggedInTeacher.zoomUrl || "غير مضاف"}
                        </span>{" "}
                        • Google Meet:{" "}
                        <span className="font-mono text-stone-700 break-all">
                          {loggedInTeacher.meetUrl || "غير مضاف"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          startMeetingSession({
                            actorRole: "teacher",
                            teacherId: loggedInTeacher.id,
                            studentId: sessionStudentId,
                            meetingUrl: loggedInTeacher.zoomUrl,
                            platformName: "Zoom",
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-4 py-2.5 text-sm font-bold shadow-sm transition"
                      >
                        <Video className="w-4 h-4" />
                        <span>بدء Zoom</span>
                      </button>

                      {loggedInTeacher.meetUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            startMeetingSession({
                              actorRole: "teacher",
                              teacherId: loggedInTeacher.id,
                              studentId: sessionStudentId,
                              meetingUrl: loggedInTeacher.meetUrl,
                              platformName: "Google Meet",
                            })
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] px-4 py-2.5 text-sm font-extrabold shadow-sm transition"
                        >
                          <Video className="w-4 h-4" />
                          <span>بدء Meet</span>
                        </button>
                      )}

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

                  {/* Teacher Sub-tabs */}
                  <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTeacherTab("overview")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        teacherTab === "overview"
                          ? "bg-[#12463a] text-white shadow-sm"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>الطلاب والحضور والتقارير</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeacherTab("schedule")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        teacherTab === "schedule"
                          ? "bg-[#12463a] text-white shadow-sm"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>الجدول (توقيت مصر)</span>
                    </button>
                  </div>

                  {/* Teacher Stats (Current Month) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                    <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
                      <div className="text-xs text-[#12463a] font-bold">
                        ساعات الشهر الحالي ({formatMonthKeyArabic(currentMonthKey)})
                      </div>
                      <div className="text-base font-bold text-stone-900 mt-1">
                        {formatDuration(
                          getTeacherMinutesTotal(loggedInTeacher.id)
                        )}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
                      <div className="text-xs text-amber-800 font-bold">
                        الطلاب التابعون للمعلم
                      </div>
                      <div className="text-base font-bold text-stone-900 mt-1">
                        {teacherStudents.length} طالب
                      </div>
                    </div>
                  </div>
                </div>

                {teacherTab === "schedule" ? (
                  <div className="space-y-4">
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h3 className="text-base font-extrabold text-stone-900">
                          الجدول الأسبوعي للمعلم (بتوقيت مصر)
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          مرتب حسب مواعيد الحصص • اليوم المميز: {todayArabicName}
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-[#12463a]/10 text-[#12463a] px-3 py-1 text-xs font-bold shrink-0">
                        عرض فقط
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {DAYS_OF_WEEK.map((dayName) => {
                        const dayLessons = dedupeAndSortSchedules(
                          state.schedules.filter(
                            (item) =>
                              item.teacherId === loggedInTeacher.id &&
                              item.day === dayName
                          )
                        );
                        const isToday = dayName === todayArabicName;
                        return (
                          <div
                            key={dayName}
                            className={`bg-white rounded-3xl shadow-sm border p-5 flex flex-col gap-3 ${
                              isToday
                                ? "border-amber-400 ring-2 ring-amber-200/70"
                                : "border-amber-900/15"
                            }`}
                          >
                            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-extrabold text-stone-900">
                                  {dayName}
                                </span>
                                {isToday && (
                                  <span className="rounded-full bg-amber-400/25 text-amber-950 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-bold">
                                    اليوم
                                  </span>
                                )}
                              </div>
                              <span className="rounded-full bg-[#fbf9f5] border border-stone-200 px-2.5 py-0.5 text-[11px] font-bold text-stone-600">
                                {dayLessons.length} حصص
                              </span>
                            </div>

                            {dayLessons.length === 0 ? (
                              <p className="text-xs text-stone-400 py-3 text-center bg-[#fbf9f5] rounded-2xl">
                                لا توجد حصص مجدولة
                              </p>
                            ) : (
                              <div className="space-y-2.5">
                                {dayLessons.map((item) => {
                                  const stdObj = getStudentById(item.studentId);
                                  const zLink =
                                    item.zoomUrl ||
                                    getStudentZoomLink(stdObj) ||
                                    loggedInTeacher.zoomUrl ||
                                    "";
                                  const mLink = loggedInTeacher.meetUrl || "";
                                  return (
                                    <div
                                      key={item.id}
                                      className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 space-y-2.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-extrabold text-stone-900">
                                          {stdObj?.name ||
                                            item.studentName ||
                                            "حلقة عامة"}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-900/20 px-2.5 py-0.5 text-[11px] font-bold text-[#12463a]">
                                          <Clock className="w-3 h-3 text-amber-600" />
                                          {format12hRange(item)}
                                        </span>
                                      </div>

                                      <div className="text-xs text-stone-600">
                                        الدرس:{" "}
                                        <span className="font-semibold text-stone-800">
                                          {item.lesson}
                                        </span>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2 pt-1">
                                        {zLink && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              startMeetingSession({
                                                actorRole: "teacher",
                                                teacherId: loggedInTeacher.id,
                                                studentId: item.studentId,
                                                meetingUrl: zLink,
                                                platformName: "Zoom",
                                              })
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-3 py-1.5 text-xs font-bold transition"
                                          >
                                            <Video className="w-3.5 h-3.5" />
                                            <span>Zoom</span>
                                          </button>
                                        )}
                                        {mLink && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              startMeetingSession({
                                                actorRole: "teacher",
                                                teacherId: loggedInTeacher.id,
                                                studentId: item.studentId,
                                                meetingUrl: mLink,
                                                platformName: "Google Meet",
                                              })
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] px-3 py-1.5 text-xs font-bold transition"
                                          >
                                            <Video className="w-3.5 h-3.5" />
                                            <span>Meet</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6">
                      <h3 className="text-base font-bold text-stone-900 mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#12463a]" />
                        <span>الطلاب التابعون لك</span>
                      </h3>

                      {teacherStudents.length === 0 ? (
                        <p className="text-sm text-stone-500 bg-[#fbf9f5] rounded-2xl p-4 border border-stone-200/70">
                          لا يوجد طلاب مسجلون تحت حسابك حالياً.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {teacherStudents.map((std) => {
                            const zLink =
                              getStudentZoomLink(std) || loggedInTeacher.zoomUrl;
                            const mLink = loggedInTeacher.meetUrl;
                            return (
                              <div
                                key={std.id}
                                className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 flex flex-col justify-between gap-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-stone-900">
                                    {std.name}
                                  </span>
                                  <span className="text-[11px] text-stone-600 bg-white border border-stone-200 rounded-lg px-2.5 py-0.5">
                                    {getTimezoneLabel(std.timezone)}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200/70">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      startMeetingSession({
                                        actorRole: "teacher",
                                        teacherId: loggedInTeacher.id,
                                        studentId: std.id,
                                        meetingUrl: zLink,
                                        platformName: "Zoom",
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-3 py-2 text-xs font-bold transition"
                                  >
                                    <Video className="w-3.5 h-3.5" />
                                    <span>Zoom</span>
                                  </button>
                                  {mLink && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        startMeetingSession({
                                          actorRole: "teacher",
                                          teacherId: loggedInTeacher.id,
                                          studentId: std.id,
                                          meetingUrl: mLink,
                                          platformName: "Google Meet",
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] px-3 py-2 text-xs font-bold transition"
                                    >
                                      <Video className="w-3.5 h-3.5" />
                                      <span>Meet</span>
                                    </button>
                                  )}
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

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form
                        onSubmit={(e) =>
                          handleScheduleSession(e, loggedInTeacher.id)
                        }
                        className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4"
                      >
                        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                          <Bell className="w-5 h-5 text-amber-600" />
                          <span>جدولة حصة</span>
                        </h3>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">
                            اختر الطالب
                          </label>
                          <select
                            value={sessionStudentId}
                            onChange={(e) => setSessionStudentId(e.target.value)}
                            className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                          >
                            <option value="">حصة عامة / جميع طلابي</option>
                            {teacherStudents.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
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
                            className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] font-extrabold py-2.5 text-sm shadow-sm transition"
                        >
                          حفظ موعد الحصة
                        </button>
                      </form>

                      <form
                        onSubmit={(e) => handleAddRecord(e, loggedInTeacher.id)}
                        className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4"
                      >
                        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                          <FileText className="w-5 h-5 text-[#12463a]" />
                          <span>تسجيل حضور، تقييم، مدة، وواجب الطالب</span>
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              الطالب
                            </label>
                            <select
                              value={sessionStudentId}
                              onChange={(e) =>
                                setSessionStudentId(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-2.5 text-sm"
                            >
                              <option value="">اختر طالباً</option>
                              {teacherStudents.map((s) => (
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
                              onChange={(e) =>
                                setSessionAttendance(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-2.5 text-sm"
                            >
                              <option value="present">
                                حاضر (تُحتسب الساعات)
                              </option>
                              <option value="absent">
                                غائب (تُحتسب الساعات)
                              </option>
                              <option value="teacher_excuse">
                                اعتذار المعلم (لا تُحتسب)
                              </option>
                              <option value="student_excuse">
                                اعتذار الطالب (لا تُحتسب)
                              </option>
                              <option value="cancelled">ملغي (لا تُحتسب)</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              تقييم الطالب
                            </label>
                            <select
                              value={sessionEvaluation}
                              onChange={(e) =>
                                setSessionEvaluation(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-2.5 text-sm font-bold text-[#12463a]"
                            >
                              {EVALUATION_OPTIONS.map((ev) => (
                                <option key={ev} value={ev}>
                                  {ev}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              مدة الحصة
                            </label>
                            <select
                              value={sessionDurationMins}
                              onChange={(e) =>
                                setSessionDurationMins(Number(e.target.value))
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-2.5 text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#12463a]"
                            >
                              {DURATION_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">
                            الواجب المطلوب <span className="text-rose-600">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={sessionHomework}
                            onChange={(e) => setSessionHomework(e.target.value)}
                            placeholder="مثال: حفظ الوجه الثاني (إلزامي لرفع التقرير)"
                            className="w-full rounded-xl border border-amber-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#12463a]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">
                            المراجعة المطلوبة
                          </label>
                          <input
                            type="text"
                            value={sessionReview}
                            onChange={(e) => setSessionReview(e.target.value)}
                            placeholder="مثال: مراجعة سورة الملك كاملة"
                            className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#12463a]"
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
                            className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white font-bold py-2.5 text-sm shadow-sm transition"
                        >
                          حفظ السجل والتقرير
                        </button>
                      </form>
                    </div>

                    {/* التقارير الخاصة بالطلاب عند المعلم */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-stone-100 pb-4">
                        <div>
                          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-[#12463a]" />
                            <span>التقارير الخاصة بالطلاب</span>
                            <span className="rounded-full bg-[#fbf9f5] border border-stone-200 px-2.5 py-0.5 text-xs font-bold text-[#12463a]">
                              {teacherSentReports.length}
                            </span>
                          </h3>
                          <p className="text-xs text-stone-500 mt-0.5">
                            اختر الطالب لعرض تقاريره المرسلة، ويمكنك حذف أي تقرير أُرسل بالخطأ.
                          </p>
                        </div>

                        <select
                          value={teacherReportsStudentFilter}
                          onChange={(e) =>
                            setTeacherReportsStudentFilter(e.target.value)
                          }
                          className="rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#12463a]"
                        >
                          <option value="ALL">جميع الطلاب</option>
                          {teacherStudents.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {teacherSentReports.length === 0 ? (
                        <p className="text-sm text-stone-500 bg-[#fbf9f5] rounded-2xl p-4 text-center">
                          لا توجد تقارير مرسلة للطالب المختار حالياً.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {teacherSentReports.map((rec) => {
                            const stdObj = getStudentById(rec.studentId);
                            return (
                              <div
                                key={rec.id}
                                className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 space-y-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-extrabold text-sm text-stone-900">
                                      {stdObj?.name || rec.studentName || "طالب"}
                                    </span>
                                    <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                                      {ATTENDANCE_LABELS[rec.attendance] || "حاضر"}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                                      <Star className="w-3 h-3 text-amber-600" />
                                      {rec.evaluation || "ممتاز"}
                                    </span>
                                    <span className="rounded-full bg-[#12463a]/10 text-[#12463a] px-2.5 py-0.5 text-xs font-bold">
                                      {countsTowardsHours(rec.attendance)
                                        ? formatDuration(rec.durationMins)
                                        : "0 دقيقة"}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRecord(rec.id)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-bold transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>حذف التقرير</span>
                                  </button>
                                </div>

                                <div className="text-xs text-stone-500">
                                  {formatDateTimeDisplay(rec.date)}
                                </div>

                                {rec.homework && (
                                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                                    <span className="font-bold text-[#12463a]">
                                      الواجب المطلوب:{" "}
                                    </span>
                                    {rec.homework}
                                  </div>
                                )}

                                {rec.review && (
                                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                                    <span className="font-bold text-amber-900">
                                      المراجعة المطلوبة:{" "}
                                    </span>
                                    {rec.review}
                                  </div>
                                )}

                                {rec.notes && (
                                  <div className="text-xs text-stone-600">
                                    <span className="font-semibold">
                                      ملاحظات:{" "}
                                    </span>
                                    {rec.notes}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= ADMIN VIEW ================= */}
        {activeRole === "admin" && (
          <section className="space-y-6">
            {!adminUnlocked ? (
              <div className="max-w-md mx-auto bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#12463a] text-amber-300 flex items-center justify-center shadow-sm">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      دخول الإدارة
                    </h2>
                    <p className="text-xs text-stone-500">
                      أدخل كلمة مرور الإدارة لإدارة المعلمين والطلاب والجداول والشات.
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
                      className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] focus:bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#12463a]"
                    />
                  </div>
                  {adminPassError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700">
                      {adminPassError}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white font-bold py-3 text-sm shadow-sm transition"
                  >
                    دخول لوحة الإدارة
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAdminTab("dashboard")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        adminTab === "dashboard"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>إدارة المنصة والساعات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminTab("chats")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        adminTab === "chats"
                          ? "bg-[#12463a] text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>شات أولياء الأمور ({state.messages.length})</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="relative flex-1 md:w-64">
                      <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="بحث بالاسم أو الكود..."
                        className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] pr-9 pl-3 py-2 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#12463a]"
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

                {adminTab === "chats" ? (
                  <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-[#12463a]" />
                        <span>شات الإدارة مع أولياء الأمور</span>
                      </h3>
                      <select
                        value={adminChatStudentId}
                        onChange={(e) => setAdminChatStudentId(e.target.value)}
                        className="rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2 text-xs font-bold"
                      >
                        <option value="">اختر ولي أمر / طالب</option>
                        {state.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            ولي أمر {s.name} ({s.parentCode || s.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    {!adminChatStudentId ? (
                      <p className="text-sm text-stone-500 bg-[#fbf9f5] rounded-2xl p-4">
                        اختر طالباً لفتح المحادثة مع ولي أمره.
                      </p>
                    ) : (
                      <ChatBox
                        title={`محادثة مع ولي أمر الطالب ${
                          getStudentById(adminChatStudentId)?.name || ""
                        }`}
                        myRole="admin"
                        messages={state.messages.filter(
                          (m) => m.studentId === adminChatStudentId
                        )}
                        value={adminChatInput}
                        onChange={setAdminChatInput}
                        onSend={() => {
                          if (!adminChatInput.trim()) return;
                          sendParentAdminMessage({
                            studentId: adminChatStudentId,
                            senderRole: "admin",
                            text: adminChatInput,
                          });
                          setAdminChatInput("");
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form
                        onSubmit={handleSaveTeacher}
                        className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                            <UserCheck className="w-5 h-5 text-[#12463a]" />
                            <span>
                              {editingTeacherId
                                ? "تعديل بيانات معلم"
                                : "إضافة معلم جديد"}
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
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              التخصص
                            </label>
                            <input
                              type="text"
                              value={teacherSpecialty}
                              onChange={(e) =>
                                setTeacherSpecialty(e.target.value)
                              }
                              placeholder="تحفيظ وتجويد"
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              رقم الهاتف
                            </label>
                            <input
                              type="text"
                              value={teacherPhone}
                              onChange={(e) => setTeacherPhone(e.target.value)}
                              placeholder="01xxxxxxxxx"
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              رابط Zoom الثابت
                            </label>
                            <input
                              type="url"
                              value={teacherZoom}
                              onChange={(e) => setTeacherZoom(e.target.value)}
                              placeholder="https://zoom.us/j/..."
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              رابط Google Meet الثابت
                            </label>
                            <input
                              type="url"
                              value={teacherMeet}
                              onChange={(e) => setTeacherMeet(e.target.value)}
                              placeholder="https://meet.google.com/..."
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white font-bold py-2.5 text-sm shadow-sm transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>
                            {editingTeacherId
                              ? "حفظ تعديلات المعلم"
                              : "إضافة المعلم وتوليد كود"}
                          </span>
                        </button>
                      </form>

                      <form
                        onSubmit={handleSaveStudent}
                        className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                            <GraduationCap className="w-5 h-5 text-amber-700" />
                            <span>
                              {editingStudentId
                                ? "تعديل بيانات طالب"
                                : "إضافة طالب جديد"}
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
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              العمر
                            </label>
                            <input
                              type="text"
                              value={studentAge}
                              onChange={(e) => setStudentAge(e.target.value)}
                              placeholder="مثال: 10 سنوات"
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              منطقة / دولة الطالب (التوقيت المحلي)
                            </label>
                            <select
                              value={studentTimezone}
                              onChange={(e) =>
                                setStudentTimezone(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm font-bold text-[#12463a]"
                            >
                              {TIMEZONE_OPTIONS.map((tz) => (
                                <option key={tz.value} value={tz.value}>
                                  {tz.label}
                                </option>
                              ))}
                            </select>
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
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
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

                        {!editingStudentId && (
                          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 space-y-2.5">
                            <label className="block text-xs font-extrabold text-[#12463a]">
                              كود ولي الأمر / ربط إخوة العائلة
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {[
                                { id: "new", label: "كود عائلة جديد" },
                                { id: "sibling", label: "ربط بأخ حالي" },
                                { id: "custom", label: "إدخال كود عائلة" },
                              ].map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setStudentFamilyMode(opt.id)}
                                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                                    studentFamilyMode === opt.id
                                      ? "bg-[#12463a] text-white"
                                      : "bg-white text-stone-700 border border-stone-300"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            {studentFamilyMode === "sibling" && (
                              <select
                                value={siblingStudentId}
                                onChange={(e) =>
                                  setSiblingStudentId(e.target.value)
                                }
                                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                              >
                                <option value="">اختر الأخ لنسخ كود ولي الأمر</option>
                                {state.students.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name} ({s.parentCode || s.code})
                                  </option>
                                ))}
                              </select>
                            )}

                            {studentFamilyMode === "custom" && (
                              <input
                                type="text"
                                value={customFamilyParentCode}
                                onChange={(e) =>
                                  setCustomFamilyParentCode(e.target.value)
                                }
                                placeholder="مثال: PRT-12345"
                                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-mono font-bold"
                              />
                            )}
                          </div>
                        )}

                        {editingStudentId && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">
                                كود الطالب
                              </label>
                              <input
                                type="text"
                                value={editingStudentCode}
                                onChange={(e) =>
                                  setEditingStudentCode(e.target.value)
                                }
                                className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2 text-xs font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">
                                كود ولي الأمر (مشترك للإخوة)
                              </label>
                              <input
                                type="text"
                                value={editingParentCode}
                                onChange={(e) =>
                                  setEditingParentCode(e.target.value)
                                }
                                className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2 text-xs font-mono font-bold"
                              />
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-bold text-stone-700">
                              رابط الزوم الثابت للطالب
                            </label>
                            {studentTeacherId && (
                              <button
                                type="button"
                                onClick={() => {
                                  const tch = getTeacherById(studentTeacherId);
                                  setStudentZoom(tch?.zoomUrl || "");
                                  setStudentZoomCustom(false);
                                }}
                                className="text-[11px] font-bold text-[#12463a] hover:underline"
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
                            className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] font-extrabold py-2.5 text-sm shadow-sm transition"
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

                    {lastCreatedStudent && (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="text-xs font-bold text-emerald-950">
                          تمت إضافة الطالب:{" "}
                          <span className="text-[#12463a]">
                            {lastCreatedStudent.name}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(lastCreatedStudent.code)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-900"
                          >
                            {copiedCode === lastCreatedStudent.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-stone-500" />
                            )}
                            <span>طالب: {lastCreatedStudent.code}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(lastCreatedStudent.parentCode)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-amber-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-900"
                          >
                            {copiedCode === lastCreatedStudent.parentCode ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-amber-700" />
                            )}
                            <span>ولي أمر: {lastCreatedStudent.parentCode}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setLastCreatedStudent(null)}
                            className="text-stone-500 hover:text-stone-800 p-1"
                            aria-label="إغلاق"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Monthly Archive */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                      <button
                        type="button"
                        onClick={() => setAdminArchiveOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-3 text-right"
                      >
                        <div>
                          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                            <Archive className="w-5 h-5 text-[#12463a]" />
                            <span>أرشيف الساعات الشهري (شهر بشهر)</span>
                            <span className="rounded-full bg-[#fbf9f5] border border-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                              {state.monthlyArchives.length}
                            </span>
                          </h3>
                          <p className="text-xs text-stone-500 mt-0.5">
                            يُحسب الحضور والغياب فقط في الساعات، وتُحفظ الأشهر المؤرشفة حتى يوم 6 من الشهر التالي.
                          </p>
                        </div>
                        {adminArchiveOpen ? (
                          <ChevronUp className="w-5 h-5 text-stone-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-stone-500 shrink-0" />
                        )}
                      </button>

                      {adminArchiveOpen && (
                        <div className="pt-3 border-t border-stone-100 space-y-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="month"
                              value={archiveMonthKey}
                              onChange={(e) => setArchiveMonthKey(e.target.value)}
                              className="rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-2 text-xs font-mono font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => handleArchiveMonth(archiveMonthKey)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-4 py-2 text-xs font-bold transition"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>أرشفة الشهر وتصفير العداد</span>
                            </button>
                          </div>

                          {state.monthlyArchives.length === 0 ? (
                            <p className="text-xs text-stone-400 py-2">
                              لا توجد أشهر مؤرشفة حالياً.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {state.monthlyArchives.map((arch) => {
                                const deadline = getNextMonthGraceDeadline(
                                  arch.monthKey
                                );
                                return (
                                  <div
                                    key={arch.id}
                                    className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4 space-y-3"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <div className="font-extrabold text-sm text-[#12463a]">
                                          {formatMonthKeyArabic(arch.monthKey)}
                                        </div>
                                        {deadline && (
                                          <div className="text-[11px] text-amber-900">
                                            حذف تلقائي:{" "}
                                            {deadline.toLocaleDateString("ar-EG")}
                                          </div>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteArchive(arch.id)
                                        }
                                        className="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 text-xs font-bold"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>حذف</span>
                                      </button>
                                    </div>

                                    <div className="space-y-1.5 text-xs">
                                      {(arch.breakdown || []).map((row) => (
                                        <div
                                          key={row.teacherId}
                                          className="flex items-center justify-between rounded-xl bg-white border border-stone-200/70 px-3 py-2"
                                        >
                                          <span className="font-bold text-stone-800">
                                            {row.teacherName}
                                          </span>
                                          <span className="font-bold text-[#12463a]">
                                            {formatDuration(row.totalMins)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Admin Schedule Control Panel */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-stone-100 pb-3">
                        <div>
                          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-[#12463a]" />
                            <span>
                              إدارة جداول المعلمين (تُضاف بتوقيت مصر وتُحوّل تلقائياً لتوقيت الطالب)
                            </span>
                          </h3>
                        </div>
                      </div>

                      <form
                        onSubmit={handleAdminAddScheduleLesson}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              اختر المعلم *
                            </label>
                            <select
                              value={adminScheduleTeacherId}
                              onChange={(e) => {
                                setAdminScheduleTeacherId(e.target.value);
                                setScheduleStudentId("");
                              }}
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm font-semibold"
                            >
                              <option value="">اختر المعلم</option>
                              {state.teachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} ({t.code})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              اليوم (توقيت مصر)
                            </label>
                            <select
                              value={scheduleDay}
                              onChange={(e) => setScheduleDay(e.target.value)}
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            >
                              {DAYS_OF_WEEK.map((d) => (
                                <option key={d} value={d}>
                                  {d} {d === todayArabicName ? "(اليوم)" : ""}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              الطالب
                            </label>
                            <select
                              value={scheduleStudentId}
                              onChange={(e) =>
                                setScheduleStudentId(e.target.value)
                              }
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            >
                              <option value="">حلقة عامة / كل الطلاب</option>
                              {state.students
                                .filter(
                                  (s) =>
                                    !adminScheduleTeacherId ||
                                    s.teacherId === adminScheduleTeacherId
                                )
                                .map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name} ({getTimezoneLabel(s.timezone)})
                                  </option>
                                ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 space-y-2">
                            <label className="block text-xs font-extrabold text-[#12463a]">
                              من الساعة (توقيت مصر - 12 ساعة)
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              <select
                                value={fromHour}
                                onChange={(e) => setFromHour(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-mono font-bold"
                              >
                                {HOURS_12.map((h) => (
                                  <option key={h} value={h}>
                                    {h}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={fromMinute}
                                onChange={(e) => setFromMinute(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-mono font-bold"
                              >
                                {MINUTES_LIST.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={fromPeriod}
                                onChange={(e) => setFromPeriod(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-bold text-[#12463a]"
                              >
                                <option value="ص">ص</option>
                                <option value="م">م</option>
                              </select>
                            </div>
                          </div>

                          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 space-y-2">
                            <label className="block text-xs font-extrabold text-amber-900">
                              إلى الساعة (توقيت مصر - 12 ساعة)
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              <select
                                value={toHour}
                                onChange={(e) => setToHour(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-mono font-bold"
                              >
                                {HOURS_12.map((h) => (
                                  <option key={h} value={h}>
                                    {h}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={toMinute}
                                onChange={(e) => setToMinute(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-mono font-bold"
                              >
                                {MINUTES_LIST.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={toPeriod}
                                onChange={(e) => setToPeriod(e.target.value)}
                                className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm font-bold text-amber-900"
                              >
                                <option value="ص">ص</option>
                                <option value="م">م</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              الدرس / السورة / الموضوع *
                            </label>
                            <input
                              type="text"
                              value={scheduleLesson}
                              onChange={(e) => setScheduleLesson(e.target.value)}
                              placeholder="مثال: سورة البقرة (1 - 15)"
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">
                              رابط الزوم (اختياري)
                            </label>
                            <input
                              type="url"
                              value={scheduleZoom}
                              onChange={(e) => setScheduleZoom(e.target.value)}
                              placeholder="https://zoom.us/j/..."
                              className="w-full rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-2.5 text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white font-bold py-2.5 text-sm shadow-sm transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>إضافة الموعد لجدول المعلم</span>
                        </button>
                      </form>

                      {/* Collapsible Added Schedules by Arrow */}
                      <div className="pt-4 border-t border-stone-100 space-y-3">
                        <button
                          type="button"
                          onClick={() => setAdminSchedulesOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between gap-3 text-right rounded-2xl bg-[#fbf9f5] hover:bg-[#f2ede2] border border-amber-900/15 px-4 py-3 transition"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-stone-900">
                              المواعيد المضافة
                            </span>
                            <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-xs font-bold text-[#12463a]">
                              {adminFilteredSchedules.length}
                            </span>
                          </div>
                          {adminSchedulesOpen ? (
                            <ChevronUp className="w-5 h-5 text-stone-600 shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-stone-600 shrink-0" />
                          )}
                        </button>

                        {adminSchedulesOpen && (
                          <div className="space-y-3 pt-1">
                            <div className="flex justify-end">
                              <select
                                value={adminScheduleFilterTeacherId}
                                onChange={(e) =>
                                  setAdminScheduleFilterTeacherId(e.target.value)
                                }
                                className="rounded-xl border border-stone-300 bg-[#fbf9f5] px-3 py-1.5 text-xs font-bold"
                              >
                                <option value="">كل المعلمين</option>
                                {state.teachers.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {adminFilteredSchedules.length === 0 ? (
                              <p className="text-xs text-stone-400 text-center py-4 bg-[#fbf9f5] rounded-2xl">
                                لا توجد مواعيد مضافة.
                              </p>
                            ) : (
                              adminFilteredSchedules.map((item) => {
                                const tch = getTeacherById(item.teacherId);
                                const std = getStudentById(item.studentId);
                                const converted = std
                                  ? convertEgyptScheduleToStudentZone(
                                      item,
                                      std.timezone
                                    )
                                  : null;
                                return (
                                  <div
                                    key={item.id}
                                    className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                  >
                                    <div className="space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-lg bg-[#12463a]/10 text-[#12463a] px-2.5 py-0.5 text-xs font-bold">
                                          {item.day}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-900/20 px-2.5 py-0.5 text-xs font-bold text-amber-950">
                                          <Clock className="w-3 h-3 text-amber-600" />
                                          مصر: {format12hRange(item)}
                                        </span>
                                        {converted &&
                                          std?.timezone &&
                                          std.timezone !== EGYPT_TIMEZONE && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                                              <Globe className="w-3 h-3" />
                                              الطالب: {converted.day}{" "}
                                              {converted.rangeText}
                                            </span>
                                          )}
                                        <span className="text-xs font-bold text-stone-900">
                                          المعلم: {tch?.name || item.teacherName}
                                        </span>
                                      </div>
                                      <div className="text-xs text-stone-600">
                                        الطالب: {item.studentName || "حلقة عامة"}{" "}
                                        • الدرس: {item.lesson}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAdminDeleteScheduleLesson(item.id)
                                      }
                                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-bold"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>حذف</span>
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Teachers Roster */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                      <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-[#12463a]" />
                        <span>
                          المعلمون وساعات الشهر الحالي (
                          {formatMonthKeyArabic(currentMonthKey)})
                        </span>
                      </h3>

                      <div className="space-y-3">
                        {filteredTeachers.map((tch) => {
                          const isExpanded = expandedTeacherId === tch.id;
                          const assignedStudents = state.students.filter(
                            (s) => s.teacherId === tch.id
                          );
                          const totalMins = getTeacherMinutesTotal(tch.id);
                          return (
                            <div
                              key={tch.id}
                              className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] overflow-hidden"
                            >
                              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedTeacherId(
                                      isExpanded ? null : tch.id
                                    )
                                  }
                                  className="flex items-center gap-3 text-right flex-1"
                                >
                                  <div className="w-10 h-10 rounded-xl bg-[#12463a]/10 text-[#12463a] flex items-center justify-center font-bold shrink-0">
                                    {tch.name?.charAt(0) || "م"}
                                  </div>
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-stone-900">
                                        {tch.name}
                                      </span>
                                      <span className="inline-flex items-center gap-1 rounded-full bg-white border border-amber-900/20 px-2.5 py-0.5 text-xs font-bold text-[#12463a]">
                                        <Clock className="w-3 h-3 text-amber-600" />
                                        {(totalMins / 60).toFixed(1)} ساعة (
                                        {totalMins} د)
                                      </span>
                                      {isExpanded ? (
                                        <ChevronUp className="w-4 h-4 text-stone-400" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4 text-stone-400" />
                                      )}
                                    </div>
                                    <div className="text-xs text-stone-500">
                                      الطلاب: {assignedStudents.length} •
                                      التخصص: {tch.specialty}
                                    </div>
                                  </div>
                                </button>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(tch.code)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-800"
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
                                    className="inline-flex items-center gap-1 rounded-xl bg-amber-400/20 text-amber-950 border border-amber-400/40 px-3 py-1.5 text-xs font-bold"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>تعديل</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTeacher(tch.id)}
                                    className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-bold"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="px-4 pb-4 pt-2 border-t border-stone-200/80 bg-white text-xs space-y-1">
                                  <div>
                                    <span className="text-stone-500">
                                      رابط Zoom:{" "}
                                    </span>
                                    <span className="font-mono text-[#12463a] break-all">
                                      {tch.zoomUrl || "غير محدد"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-stone-500">
                                      رابط Google Meet:{" "}
                                    </span>
                                    <span className="font-mono text-amber-900 break-all">
                                      {tch.meetUrl || "غير محدد"}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Students Roster */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                      <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-amber-700" />
                        <span>
                          الطلاب وساعات الشهر الحالي (
                          {formatMonthKeyArabic(currentMonthKey)})
                        </span>
                      </h3>
                      <div className="space-y-3">
                        {filteredStudents.map((std) => {
                          const tch = getTeacherById(std.teacherId);
                          const siblingsCount = getFamilySiblings(std).length;
                          const studentMins = getStudentMinutesForMonth(
                            std.id,
                            currentMonthKey
                          );
                          return (
                            <div
                              key={std.id}
                              className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-stone-900">
                                    {std.name}
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-amber-900/20 px-2.5 py-0.5 text-xs font-bold text-[#12463a]">
                                    <Clock className="w-3 h-3 text-amber-600" />
                                    {(studentMins / 60).toFixed(1)} ساعة (
                                    {studentMins} د)
                                  </span>
                                  {siblingsCount > 1 && (
                                    <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                                      عائلة ({siblingsCount} إخوة)
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-stone-500 mt-0.5">
                                  المعلم: {tch?.name || "غير محدد"} • المنطقة:{" "}
                                  {getTimezoneLabel(std.timezone)}
                                  {std.age ? ` • ${std.age}` : ""}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(std.code)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-300 px-3 py-1.5 text-xs font-mono font-bold text-stone-800"
                                >
                                  {copiedCode === std.code ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-stone-500" />
                                  )}
                                  <span>{std.code}</span>
                                </button>
                                {std.parentCode && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(std.parentCode)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-mono font-bold text-amber-950"
                                  >
                                    {copiedCode === std.parentCode ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5 text-amber-700" />
                                    )}
                                    <span>{std.parentCode}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleEditStudent(std)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-amber-400/20 text-amber-950 border border-amber-400/40 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>تعديل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStudent(std.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-bold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Admin Records & Hours Management */}
                    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
                      <button
                        type="button"
                        onClick={() => setAdminRecordsOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-3 text-right"
                      >
                        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                          <FileText className="w-5 h-5 text-[#12463a]" />
                          <span>سجلات الحصص والساعات</span>
                          <span className="rounded-full bg-[#fbf9f5] border border-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                            {adminFilteredRecords.length}
                          </span>
                        </h3>
                        {adminRecordsOpen ? (
                          <ChevronUp className="w-5 h-5 text-stone-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-stone-500 shrink-0" />
                        )}
                      </button>

                      {adminRecordsOpen && (
                        <div className="pt-3 border-t border-stone-100 space-y-4">
                          <div className="flex justify-end">
                            <input
                              type="text"
                              value={adminRecordFilter}
                              onChange={(e) =>
                                setAdminRecordFilter(e.target.value)
                              }
                              placeholder="فلترة بالمعلم أو الطالب..."
                              className="rounded-xl border border-stone-300 bg-[#fbf9f5] px-3.5 py-1.5 text-xs font-medium w-full sm:w-64"
                            />
                          </div>

                          <div className="space-y-3">
                            {adminFilteredRecords.map((rec) => {
                              const isEditingThis = editingRecordId === rec.id;
                              const tchName =
                                getTeacherById(rec.teacherId)?.name ||
                                rec.teacherName ||
                                "معلم";
                              const stdName =
                                getStudentById(rec.studentId)?.name ||
                                rec.studentName ||
                                "طالب";

                              return (
                                <div
                                  key={rec.id}
                                  className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 space-y-3"
                                >
                                  {isEditingThis ? (
                                    <form
                                      onSubmit={(e) =>
                                        handleSaveRecordEdit(e, rec.id)
                                      }
                                      className="space-y-3"
                                    >
                                      <div className="flex items-center justify-between text-xs font-bold text-[#12463a]">
                                        <span>
                                          تعديل سجل: {stdName} ({tchName})
                                        </span>
                                        <button
                                          type="button"
                                          onClick={cancelEditingRecord}
                                          className="text-stone-500 inline-flex items-center gap-1"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                          <span>إلغاء</span>
                                        </button>
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <select
                                          value={recEditDurationMins}
                                          onChange={(e) =>
                                            setRecEditDurationMins(
                                              Number(e.target.value)
                                            )
                                          }
                                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                                        >
                                          {DURATION_OPTIONS.map((opt) => (
                                            <option
                                              key={opt.value}
                                              value={opt.value}
                                            >
                                              {opt.label}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={recEditAttendance}
                                          onChange={(e) =>
                                            setRecEditAttendance(e.target.value)
                                          }
                                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                                        >
                                          <option value="present">حاضر</option>
                                          <option value="absent">غائب</option>
                                          <option value="teacher_excuse">
                                            اعتذار المعلم
                                          </option>
                                          <option value="student_excuse">
                                            اعتذار الطالب
                                          </option>
                                          <option value="cancelled">ملغي</option>
                                        </select>
                                        <select
                                          value={recEditEvaluation}
                                          onChange={(e) =>
                                            setRecEditEvaluation(e.target.value)
                                          }
                                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-[#12463a]"
                                        >
                                          {EVALUATION_OPTIONS.map((ev) => (
                                            <option key={ev} value={ev}>
                                              {ev}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <input
                                          type="text"
                                          value={recEditHomework}
                                          onChange={(e) =>
                                            setRecEditHomework(e.target.value)
                                          }
                                          placeholder="الواجب المطلوب"
                                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                                        />
                                        <input
                                          type="text"
                                          value={recEditReview}
                                          onChange={(e) =>
                                            setRecEditReview(e.target.value)
                                          }
                                          placeholder="المراجعة المطلوبة"
                                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                                        />
                                      </div>
                                      <button
                                        type="submit"
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] text-white px-4 py-2 text-xs font-bold"
                                      >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>حفظ التعديل</span>
                                      </button>
                                    </form>
                                  ) : (
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                      <div className="space-y-1 text-xs">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-bold text-sm text-stone-900">
                                            {stdName}
                                          </span>
                                          <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-[11px] font-semibold">
                                            {ATTENDANCE_LABELS[rec.attendance] ||
                                              "حاضر"}
                                          </span>
                                          <span className="rounded-full bg-amber-50 border border-amber-300 text-amber-950 px-2.5 py-0.5 text-[11px] font-bold">
                                            تقييم: {rec.evaluation || "ممتاز"}
                                          </span>
                                          <span className="rounded-full bg-[#12463a]/10 text-[#12463a] px-2.5 py-0.5 text-[11px] font-bold">
                                            {countsTowardsHours(rec.attendance)
                                              ? formatDuration(rec.durationMins)
                                              : "0 دقيقة (لا تُحتسب)"}
                                          </span>
                                        </div>
                                        <div className="text-stone-600">
                                          المعلم: {tchName} •{" "}
                                          {formatDateTimeDisplay(rec.date)}
                                        </div>
                                        {rec.homework && (
                                          <div className="text-stone-700">
                                            الواجب: {rec.homework}
                                          </div>
                                        )}
                                        {rec.review && (
                                          <div className="text-stone-700">
                                            المراجعة: {rec.review}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => startEditingRecord(rec)}
                                          className="rounded-xl bg-amber-400/20 text-amber-950 border border-amber-400/40 px-3 py-1.5 text-xs font-bold"
                                        >
                                          تعديل
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleDeleteRecord(rec.id)
                                          }
                                          className="rounded-xl bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-xs font-bold"
                                        >
                                          حذف
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function StudentScheduleView({
  student,
  teacher,
  schedules,
  todayArabicName,
  onStartZoom,
  onStartMeet,
  showMeetingButtons = true,
}) {
  const studentTz = student?.timezone || EGYPT_TIMEZONE;

  const convertedItems = useMemo(() => {
    return dedupeAndSortSchedules(schedules).map((item) => {
      const converted = convertEgyptScheduleToStudentZone(item, studentTz);
      return {
        ...item,
        localDay: converted.day,
        localRange: converted.rangeText,
      };
    });
  }, [schedules, studentTz]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#12463a]" />
            <span>الجدول الأسبوعي للطالب: {student.name}</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-amber-700" />
            <span>المواعيد معروضة حسب توقيت الطالب: {getTimezoneLabel(studentTz)}</span>
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#12463a]/10 text-[#12463a] px-3 py-1 text-xs font-bold shrink-0">
          اليوم: {todayArabicName}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DAYS_OF_WEEK.map((dayName) => {
          const dayLessons = convertedItems.filter(
            (item) => item.localDay === dayName
          );
          const isToday = dayName === todayArabicName;

          return (
            <div
              key={dayName}
              className={`bg-white rounded-3xl shadow-sm border p-5 flex flex-col gap-3 ${
                isToday
                  ? "border-amber-400 ring-2 ring-amber-200/70"
                  : "border-amber-900/15"
              }`}
            >
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-stone-900">
                    {dayName}
                  </span>
                  {isToday && (
                    <span className="rounded-full bg-amber-400/25 text-amber-950 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-bold">
                      اليوم
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-[#fbf9f5] border border-stone-200 px-2.5 py-0.5 text-[11px] font-bold text-stone-600">
                  {dayLessons.length} حصص
                </span>
              </div>

              {dayLessons.length === 0 ? (
                <p className="text-xs text-stone-400 py-3 text-center bg-[#fbf9f5] rounded-2xl">
                  لا توجد حصص في هذا اليوم
                </p>
              ) : (
                <div className="space-y-2.5">
                  {dayLessons.map((item) => {
                    const zLink = item.zoomUrl || teacher?.zoomUrl || "";
                    const mLink = teacher?.meetUrl || "";
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-stone-900">
                            {item.lesson}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white border border-amber-900/20 px-2.5 py-0.5 text-[11px] font-bold text-[#12463a]">
                            <Clock className="w-3 h-3 text-amber-600" />
                            {item.localRange}
                          </span>
                        </div>
                        <div className="text-xs text-stone-600">
                          المعلم: {teacher?.name || item.teacherName || "معلم"}
                        </div>
                        {showMeetingButtons && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {zLink && onStartZoom && (
                              <button
                                type="button"
                                onClick={() => onStartZoom(zLink)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-3 py-1.5 text-xs font-bold transition"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Zoom</span>
                              </button>
                            )}
                            {mLink && onStartMeet && (
                              <button
                                type="button"
                                onClick={() => onStartMeet(mLink)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] px-3 py-1.5 text-xs font-bold transition"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Meet</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChatBox({ title, myRole, messages, value, onChange, onSend }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const roleLabel = (r) =>
    r === "admin" ? "الإدارة" : r === "parent" ? "ولي الأمر" : "المستخدم";

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#12463a]" />
          <span>{title}</span>
        </h3>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>متصل</span>
        </span>
      </div>

      <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4 max-h-80 overflow-y-auto space-y-2.5">
        {messages.length === 0 ? (
          <p className="text-xs text-stone-400 text-center py-4">
            لا توجد رسائل بعد. ابدأ المحادثة الآن.
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.senderRole === myRole;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${
                  isMine ? "items-start" : "items-end"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                    isMine
                      ? "bg-[#12463a] text-white"
                      : "bg-white text-stone-900 border border-stone-200"
                  }`}
                >
                  <div
                    className={`text-[10px] font-bold mb-1 ${
                      isMine ? "text-amber-200" : "text-[#12463a]"
                    }`}
                  >
                    {roleLabel(m.senderRole)}
                  </div>
                  <div>{m.text}</div>
                </div>
                <span className="text-[10px] text-stone-400 mt-1 px-1">
                  {formatDateTimeDisplay(m.createdAt)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="اكتب رسالتك هنا..."
          className="flex-1 rounded-xl border border-stone-300 bg-[#fbf9f5] focus:bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#12463a]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-4 py-2.5 text-sm font-bold transition"
        >
          <Send className="w-4 h-4" />
          <span>إرسال</span>
        </button>
      </form>
    </div>
  );
}

function ParentReportsView({
  student,
  teacher,
  records,
  targets,
  onShareReport,
}) {
  const presentCount = records.filter(
    (r) => r.attendance === "present"
  ).length;
  const absentCount = records.filter((r) => r.attendance === "absent").length;
  const totalMins = records
    .filter((r) => countsTowardsHours(r.attendance))
    .reduce((sum, r) => sum + (Number(r.durationMins) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#12463a]/10 text-[#12463a] border border-[#12463a]/20 px-3 py-1 text-xs font-bold">
                <FileText className="w-3.5 h-3.5" />
                تقارير الطالب: {student.name}
              </span>
              {teacher && (
                <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-900 border border-amber-400/30 px-3 py-1 text-xs font-semibold">
                  المعلم: {teacher.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-700 px-3 py-1 text-xs font-semibold">
                <Globe className="w-3.5 h-3.5" />
                {getTimezoneLabel(student.timezone)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onShareReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-4 py-2.5 text-xs font-bold shadow-sm transition self-start"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة التقرير</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-stone-100">
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-emerald-800 font-bold">أيام الحضور</div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {presentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-rose-700 font-bold">أيام الغياب</div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {absentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-[#12463a] font-bold">
              إجمالي مدة الحصص المحتسبة
            </div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {formatDuration(totalMins)}
            </div>
          </div>
        </div>
      </div>

      {targets.length > 0 && (
        <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-3">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-[#12463a]" />
            <span>مستهدفات سابقة</span>
          </h3>
          {targets.map((tgt) => (
            <div
              key={tgt.id}
              className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4 space-y-1"
            >
              <div className="text-xs font-bold text-[#12463a]">
                {formatMonthKeyArabic(tgt.monthKey)} — {tgt.title}
              </div>
              {tgt.plan && (
                <p className="text-xs text-stone-700 leading-relaxed">
                  {tgt.plan}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#12463a]" />
          <span>تقارير الحصص والواجبات والمراجعة والتقييمات</span>
        </h3>

        {records.length === 0 ? (
          <p className="text-sm text-stone-500 bg-[#fbf9f5] rounded-2xl p-4">
            لا توجد تقارير مسجلة للطالب حتى الآن.
          </p>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-stone-900">
                    {formatDateTimeDisplay(rec.date)}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-3 py-0.5 text-xs font-bold text-amber-950">
                      <Star className="w-3.5 h-3.5 text-amber-600" />
                      التقييم: {rec.evaluation || "ممتاز"}
                    </span>
                    <span className="rounded-full bg-white border border-stone-200 px-3 py-0.5 text-xs font-bold text-stone-800">
                      {ATTENDANCE_LABELS[rec.attendance] || "حاضر"}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-stone-500">
                  المدة:{" "}
                  {countsTowardsHours(rec.attendance)
                    ? formatDuration(rec.durationMins)
                    : "0 دقيقة (لا تُحتسب)"}
                </div>
                {rec.homework && (
                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                    <span className="font-bold text-[#12463a]">
                      الواجب المطلوب:{" "}
                    </span>
                    {rec.homework}
                  </div>
                )}
                {rec.review && (
                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                    <span className="font-bold text-amber-900">
                      المراجعة المطلوبة:{" "}
                    </span>
                    {rec.review}
                  </div>
                )}
                {rec.notes && (
                  <div className="text-xs text-stone-600">
                    <span className="font-semibold">ملاحظات المعلم: </span>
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

function StudentPortalView({
  student,
  teacher,
  zoomUrl,
  meetUrl,
  records,
  sessions,
  targets,
  onStartZoom,
  onStartMeet,
  onShareReport,
  onLogout,
}) {
  const presentCount = records.filter(
    (r) => r.attendance === "present"
  ).length;
  const absentCount = records.filter((r) => r.attendance === "absent").length;
  const totalMins = records
    .filter((r) => countsTowardsHours(r.attendance))
    .reduce((sum, r) => sum + (Number(r.durationMins) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#12463a]/10 text-[#12463a] border border-[#12463a]/20 px-3 py-1 text-xs font-bold">
                <GraduationCap className="w-3.5 h-3.5" />
                الطالب: {student.name}
              </span>
              {teacher && (
                <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-900 border border-amber-400/30 px-3 py-1 text-xs font-semibold">
                  المعلم: {teacher.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-700 px-3 py-1 text-xs font-semibold">
                <Globe className="w-3.5 h-3.5" />
                {getTimezoneLabel(student.timezone)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartZoom}
              className="inline-flex items-center gap-2 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-4 py-2.5 text-sm font-bold shadow-sm transition"
            >
              <Video className="w-4 h-4" />
              <span>دخول Zoom</span>
            </button>

            {meetUrl && (
              <button
                type="button"
                onClick={onStartMeet}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#0b342b] px-4 py-2.5 text-sm font-extrabold shadow-sm transition"
              >
                <Video className="w-4 h-4" />
                <span>دخول Google Meet</span>
              </button>
            )}

            <button
              type="button"
              onClick={onShareReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 px-3.5 py-2.5 text-xs font-bold transition"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-stone-100">
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-emerald-800 font-bold">أيام الحضور</div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {presentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-rose-700 font-bold">أيام الغياب</div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {absentCount} حصة
            </div>
          </div>
          <div className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4">
            <div className="text-xs text-[#12463a] font-bold">
              إجمالي مدة الحصص المحتسبة
            </div>
            <div className="text-lg font-extrabold text-stone-900 mt-1">
              {formatDuration(totalMins)}
            </div>
          </div>
        </div>
      </div>

      {targets.length > 0 && (
        <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-3">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-[#12463a]" />
            <span>مستهدفات سابقة</span>
          </h3>
          {targets.map((tgt) => (
            <div
              key={tgt.id}
              className="rounded-2xl bg-[#fbf9f5] border border-amber-900/15 p-4 space-y-1"
            >
              <div className="text-xs font-bold text-[#12463a]">
                {formatMonthKeyArabic(tgt.monthKey)} — {tgt.title}
              </div>
              {tgt.plan && (
                <p className="text-xs text-stone-700 leading-relaxed">
                  {tgt.plan}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {sessions.length > 0 && (
        <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-3">
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#12463a]" />
            <span>الحصص المجدولة</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 flex items-center justify-between gap-3"
              >
                <div className="text-xs space-y-1">
                  <div className="font-bold text-stone-900">
                    {formatDateTimeDisplay(sess.scheduledAt)}
                  </div>
                  <div className="text-stone-500">
                    تنبيه تلقائي قبل الموعد بـ 10 دقائق
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onStartZoom}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#12463a] hover:bg-[#0b342b] text-white px-3 py-2 text-xs font-bold shrink-0"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>دخول</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-amber-900/15 p-6 space-y-4">
        <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#12463a]" />
          <span>سجل الحصص والواجبات والمراجعة والتقييمات</span>
        </h3>

        {records.length === 0 ? (
          <p className="text-sm text-stone-500 bg-[#fbf9f5] rounded-2xl p-4">
            لا توجد تقارير حصص مسجلة حتى الآن.
          </p>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-amber-900/15 bg-[#fbf9f5] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-stone-900">
                    {formatDateTimeDisplay(rec.date)}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-3 py-0.5 text-xs font-bold text-amber-950">
                      <Star className="w-3.5 h-3.5 text-amber-600" />
                      التقييم: {rec.evaluation || "ممتاز"}
                    </span>
                    <span className="rounded-full bg-white border border-stone-200 px-3 py-0.5 text-xs font-bold text-stone-800">
                      {ATTENDANCE_LABELS[rec.attendance] || "حاضر"}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-stone-500">
                  المدة:{" "}
                  {countsTowardsHours(rec.attendance)
                    ? formatDuration(rec.durationMins)
                    : "0 دقيقة (لا تُحتسب)"}
                </div>
                {rec.homework && (
                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                    <span className="font-bold text-[#12463a]">
                      الواجب المطلوب:{" "}
                    </span>
                    {rec.homework}
                  </div>
                )}
                {rec.review && (
                  <div className="text-xs text-stone-800 bg-white rounded-xl p-2.5 border border-stone-200/70">
                    <span className="font-bold text-amber-900">
                      المراجعة المطلوبة:{" "}
                    </span>
                    {rec.review}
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
