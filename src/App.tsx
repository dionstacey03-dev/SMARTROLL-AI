import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {Check, Download} from 'lucide-react';
import {Sidebar} from './components/Sidebar';
import {TopBar} from './components/TopBar';
import {KpiSummaryGrid} from './components/KpiSummaryGrid';
import {WeeklyAttendanceChart} from './components/WeeklyAttendanceChart';
import {ClassAttendanceList} from './components/ClassAttendanceList';
import {RecentActivityFeed} from './components/RecentActivityFeed';
import {AiInsightsPanel} from './components/AiInsightsPanel';
import {UpcomingEventsCard} from './components/UpcomingEventsCard';
import {RollCallView} from './components/RollCallView';
import {
  StudentDirectoryView,
  type DirectoryFilterMode,
} from './components/StudentDirectoryView';
import {EventsScheduleView} from './components/EventsScheduleView';
import {AttendanceAlertsCard} from './components/AttendanceAlertsCard';
import {NotificationDrawer} from './components/NotificationDrawer';
import {AlertToastStack, type ReminderToastItem} from './components/AlertToastStack';
import {
  StudentDetailModal,
  type StudentProfileUpdates,
} from './components/StudentDetailModal';
import {PredictiveAttendanceCard} from './components/PredictiveAttendanceCard';
import {AttendanceAnalyticsView} from './components/AttendanceAnalyticsView';
import {AttendanceRemindersCard, formatTime12h} from './components/AttendanceRemindersCard';
import {
  DEFAULT_ATTENDANCE_THRESHOLD,
  DEFAULT_ROLL_CALL_CUTOFF_TIME,
  DEMO_AI_INSIGHTS,
  INITIAL_ACTIVITY_LOG,
  INITIAL_CLASS_ATTENDANCE,
  INITIAL_SCHOOL_HOLIDAYS,
  INITIAL_STUDENT_NOTES,
  INITIAL_STUDENTS,
  PERSONA_PROFILES,
  SCHOOL_METADATA,
  UPCOMING_EVENTS,
  WEEKLY_ATTENDANCE_DATA,
  type AttendanceActivityItem,
  type AttendanceInsight,
  type AttendanceStatus,
  type ClassAttendanceRecord,
  type NavViewId,
  type SchoolEventItem,
  type SchoolHolidayItem,
  type StudentNoteEntry,
  type StudentRecord,
  type TeacherRollCallReminder,
  type ThresholdAlert,
  type UserRole,
} from './data/attendanceData';
import {triggerHaptic} from './utils/haptics';
import {exportStudentAttendanceCsv} from './utils/csvExport';

const DEMO_DATA_VERSION = 'sri-lanka-2026-12-04-v1';

function usePersistentState<T>(key: string, initialValue: T | (() => T)) {
  // Versioned namespace intentionally seeds the Sri Lankan demo pack instead of reusing older international demo data.
  const storageKey = `${DEMO_DATA_VERSION}:${key}`;
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    try { const stored = window.localStorage.getItem(storageKey); return stored ? (JSON.parse(stored) as T) : fallback; }
    catch { return fallback; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(value)); }
    catch (error) { console.warn(`Unable to persist ${storageKey}; changes remain in memory.`, error); }
  }, [storageKey, value]);
  return [value, setValue] as const;
}

function buildAlertFromStudent(student: StudentRecord, threshold: number, triggeredAt: string): ThresholdAlert {
  return {
    id: `alert-${student.id}`,
    studentId: student.id,
    studentName: student.name,
    studentCode: student.studentCode,
    classId: student.classId,
    className: student.className,
    guardianName: student.guardianName,
    guardianContact: student.guardianContact,
    attendanceRate: student.termAttendanceRate,
    threshold,
    triggeredAt,
    status: 'active',
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    let saved: string | null = null;
    try { saved = window.localStorage.getItem('smartroll-theme'); } catch { /* Storage may be unavailable. */ }
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState<NavViewId>('dashboard');
  const [activeRole, setActiveRole] = useState<UserRole>('Administrator');
  const [selectedRollCallClassId, setSelectedRollCallClassId] = useState<string>('cls-10b');
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilterMode>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [csvExported, setCsvExported] = useState(false);

  // Interactive attendance state seeded from realistic demo data
  const [classes, setClasses] = usePersistentState<ClassAttendanceRecord[]>('smartroll-classes', INITIAL_CLASS_ATTENDANCE);
  const [students, setStudents] = usePersistentState<StudentRecord[]>('smartroll-students', INITIAL_STUDENTS);
  const [studentNotes, setStudentNotes] = usePersistentState<StudentNoteEntry[]>('smartroll-student-notes', INITIAL_STUDENT_NOTES);
  const [activityLog, setActivityLog] = usePersistentState<AttendanceActivityItem[]>('smartroll-activity-log', INITIAL_ACTIVITY_LOG);
  const [events, setEvents] = usePersistentState<SchoolEventItem[]>('smartroll-events', UPCOMING_EVENTS);

  // Automated <80% threshold notification state
  const [attendanceThreshold, setAttendanceThreshold] = usePersistentState<number>('smartroll-attendance-threshold', DEFAULT_ATTENDANCE_THRESHOLD);
  const [alerts, setAlerts] = useState<ThresholdAlert[]>(() =>
    INITIAL_STUDENTS.filter((s) => s.termAttendanceRate < DEFAULT_ATTENDANCE_THRESHOLD).map((s) =>
      buildAlertFromStudent(s, DEFAULT_ATTENDANCE_THRESHOLD, '08:05 AM'),
    ),
  );
  const [toastAlerts, setToastAlerts] = useState<ThresholdAlert[]>([]);
  const [reminderToasts, setReminderToasts] = useState<ReminderToastItem[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const alertedStudentIdsRef = useRef<Set<string>>(
    new Set(
      INITIAL_STUDENTS.filter((s) => s.termAttendanceRate < DEFAULT_ATTENDANCE_THRESHOLD).map(
        (s) => s.id,
      ),
    ),
  );

  // Teacher Roll Call Attendance Reminder state
  const [rollCallCutoffTime, setRollCallCutoffTime] = usePersistentState<string>('smartroll-rollcall-cutoff', DEFAULT_ROLL_CALL_CUTOFF_TIME);
  const [schoolClockTime, setSchoolClockTime] = useState<string>('09:35');
  const [autoReminderEnabled, setAutoReminderEnabled] = usePersistentState<boolean>('smartroll-auto-reminders-enabled', true);
  const [reminderDispatchMap, setReminderDispatchMap] = usePersistentState<
    Record<string, {lastRemindedAt: string; reminderCount: number}>
  >('smartroll-reminder-dispatches', () => {
    const initialMap: Record<string, {lastRemindedAt: string; reminderCount: number}> = {};
    for (const cls of INITIAL_CLASS_ATTENDANCE) {
      if (!cls.rollCallCompleted) {
        initialMap[cls.id] = {
          lastRemindedAt: formatTime12h(DEFAULT_ROLL_CALL_CUTOFF_TIME),
          reminderCount: 1,
        };
      }
    }
    return initialMap;
  });

  // School Holidays Calendar & Alert/Reminder Suppression state
  const [holidays, setHolidays] = usePersistentState<SchoolHolidayItem[]>('smartroll-holidays', INITIAL_SCHOOL_HOLIDAYS);
  const [holidaysEnabled, setHolidaysEnabled] = usePersistentState<boolean>('smartroll-holidays-enabled', true);
  const [activeSchoolDateIso, setActiveSchoolDateIso] = useState<string>('2026-12-04');

  const activeHoliday = useMemo<SchoolHolidayItem | null>(() => {
    if (!holidaysEnabled) return null;
    return holidays.find((h) => h.isoDate === activeSchoolDateIso) ?? null;
  }, [holidaysEnabled, holidays, activeSchoolDateIso]);

  // AI Insights state (demonstration data by default; real Gemini API on demand)
  const [insights, setInsights] = useState<AttendanceInsight[]>(DEMO_AI_INSIGHTS);
  const [insightsMode, setInsightsMode] = useState<'demo' | 'live'>('demo');
  const [insightsGeneratedAt, setInsightsGeneratedAt] = useState<string | null>(null);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try { window.localStorage.setItem('smartroll-theme', theme); } catch { /* Storage may be blocked in embedded contexts. */ }
  }, [theme]);

  // Derived school-wide KPI totals synced with live roll-call edits
  const summary = useMemo(() => {
    const totalStudents = classes.reduce((sum, cls) => sum + cls.total, 0);
    const presentToday = classes.reduce((sum, cls) => sum + cls.present, 0);
    const absentToday = classes.reduce((sum, cls) => sum + cls.absent, 0);
    const lateArrivals = classes.reduce((sum, cls) => sum + cls.late, 0);
    const attendanceRate = totalStudents > 0 ? (presentToday / totalStudents) * 100 : 0;
    const weeklyTrendDelta = 1.4;

    return {
      totalStudents,
      presentToday,
      absentToday,
      lateArrivals,
      attendanceRate,
      weeklyTrendDelta,
    };
  }, [classes]);

  const weeklyChartData = useMemo(() => {
    return WEEKLY_ATTENDANCE_DATA.map((pt, idx) =>
      idx === WEEKLY_ATTENDANCE_DATA.length - 1
        ? {
            ...pt,
            present: summary.presentToday,
            absent: summary.absentToday,
            late: summary.lateArrivals,
            total: summary.totalStudents,
            rate: Number(summary.attendanceRate.toFixed(1)),
          }
        : pt,
    );
  }, [summary]);

  const activePersona = PERSONA_PROFILES[activeRole];

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleSimulateRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
    }, 550);
  };

  const handleUpdateStudentStatus = useCallback(
    (studentId: string, newStatus: AttendanceStatus, sourceLabel = 'Roll Call') => {
      const targetStudent = students.find((s) => s.id === studentId);
      if (!targetStudent || targetStudent.status === newStatus) return;

      const oldStatus = targetStudent.status;
      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
      });

      const nextRate = (() => {
        let delta = 0;
        if (oldStatus === 'absent' && newStatus === 'present') delta = 2.6;
        else if (oldStatus === 'absent' && newStatus === 'late') delta = 2.1;
        else if (oldStatus === 'late' && newStatus === 'present') delta = 0.5;
        else if (oldStatus === 'late' && newStatus === 'absent') delta = -2.1;
        else if (oldStatus === 'present' && newStatus === 'late') delta = -0.5;
        else if (oldStatus === 'present' && newStatus === 'absent') delta = -2.6;
        return Math.min(100, Math.max(0, Number((targetStudent.termAttendanceRate + delta).toFixed(1))));
      })();

      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                status: newStatus,
                checkInTime: newStatus === 'absent' ? '—' : nowTime,
                termAttendanceRate: nextRate,
              }
            : s,
        ),
      );

      setClasses((prev) =>
        prev.map((cls) => {
          if (cls.id !== targetStudent.classId) return cls;
          const next = {...cls};
          if (oldStatus === 'present') next.present = Math.max(0, next.present - 1);
          if (oldStatus === 'late') {
            next.late = Math.max(0, next.late - 1);
          }
          if (oldStatus === 'absent') next.absent = Math.max(0, next.absent - 1);

          if (newStatus === 'present') next.present += 1;
          if (newStatus === 'late') next.late += 1;
          if (newStatus === 'absent') next.absent += 1;
          if (!next.rollCallCompleted) {
            next.rollCallCompleted = true;
            next.rollCallCompletedAt = nowTime;
          }
          return next;
        }),
      );

      setActivityLog((prev) => [
        {
          id: `act-${Date.now()}`,
          studentName: targetStudent.name,
          className: targetStudent.className,
          status: newStatus,
          timestamp: nowTime,
          recordedBy: activePersona.name,
          detail: `Updated from ${oldStatus} to ${newStatus} via ${sourceLabel}`,
        },
        ...prev,
      ]);
    },
    [students, activePersona.name],
  );

  const handleMarkClassPresent = useCallback(
    (classId: string) => {
      const affected = students.filter((s) => s.classId === classId && s.status !== 'present');
      if (affected.length === 0) return;

      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});

      setStudents((prev) =>
        prev.map((s) =>
          s.classId === classId
            ? {
                ...s,
                status: 'present',
                checkInTime: nowTime,
                termAttendanceRate:
                  s.status === 'absent'
                    ? Math.min(100, Number((s.termAttendanceRate + 2.6).toFixed(1)))
                    : s.termAttendanceRate,
              }
            : s,
        ),
      );

      setClasses((prev) =>
        prev.map((cls) => {
          if (cls.id !== classId) return cls;
          let addedPresent = 0;
          let removedLate = 0;
          let removedAbsent = 0;
          for (const st of affected) {
            addedPresent += 1;
            if (st.status === 'late') removedLate += 1;
            if (st.status === 'absent') removedAbsent += 1;
          }
          return {
            ...cls,
            present: cls.present + addedPresent,
            late: Math.max(0, cls.late - removedLate),
            absent: Math.max(0, cls.absent - removedAbsent),
            rollCallCompleted: true,
            rollCallCompletedAt: cls.rollCallCompletedAt ?? nowTime,
          };
        }),
      );

      const targetClass = classes.find((c) => c.id === classId);
      setActivityLog((prev) => [
        {
          id: `act-batch-${Date.now()}`,
          studentName: `${affected.length} students`,
          className: targetClass?.className ?? 'Selected Homeroom',
          status: 'present',
          timestamp: nowTime,
          recordedBy: activePersona.name,
          detail: 'Roster marked present via quick roll call',
        },
        ...prev,
      ]);
    },
    [students, classes, activePersona.name],
  );

  // Automated threshold monitor: reacts whenever student attendance rates or threshold rule change
  useEffect(() => {
    if (activeHoliday) return;
    const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
    const breachedStudents = students.filter((s) => s.termAttendanceRate < attendanceThreshold);
    const breachedIds = new Set(breachedStudents.map((s) => s.id));

    const newlyTriggered: ThresholdAlert[] = breachedStudents
      .filter((s) => !alertedStudentIdsRef.current.has(s.id))
      .map((s) => buildAlertFromStudent(s, attendanceThreshold, nowTime));

    alertedStudentIdsRef.current = breachedIds;

    setAlerts((prevAlerts) => {
      const existingByStudent = new Map<string, ThresholdAlert>();
      for (const item of prevAlerts) {
        existingByStudent.set(item.studentId, item);
      }

      return breachedStudents.map((student) => {
        const existing = existingByStudent.get(student.id);
        if (existing) {
          return {
            ...existing,
            attendanceRate: student.termAttendanceRate,
            threshold: attendanceThreshold,
          };
        }
        return buildAlertFromStudent(student, attendanceThreshold, nowTime);
      });
    });

    if (newlyTriggered.length > 0) {
      triggerHaptic('warning');
      setToastAlerts((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const additions = newlyTriggered.filter((n) => !existingIds.has(n.id));
        return [...additions, ...prev].slice(0, 3);
      });
      setActivityLog((prev) => [
        ...newlyTriggered.map((alert) => ({
          id: `act-threshold-${alert.studentId}-${Date.now()}`,
          studentName: alert.studentName,
          className: alert.className,
          status: 'absent' as const,
          timestamp: nowTime,
          recordedBy: 'Threshold Monitor',
          detail: `Automated alert triggered: rate fell to ${alert.attendanceRate.toFixed(1)}% (<${alert.threshold}%)`,
        })),
        ...prev,
      ]);
    }
  }, [students, attendanceThreshold, activeHoliday]);

  // Auto-dismiss live toast notifications after 8 seconds
  useEffect(() => {
    if (toastAlerts.length === 0) return;
    const timer = window.setTimeout(() => {
      setToastAlerts((prev) => prev.slice(0, -1));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [toastAlerts]);

  useEffect(() => {
    if (reminderToasts.length === 0) return;
    const timer = window.setTimeout(() => {
      setReminderToasts((prev) => prev.slice(0, -1));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [reminderToasts]);

  // Derived teacher roll-call reminders evaluated against the configured cutoff time
  const reminders = useMemo<TeacherRollCallReminder[]>(() => {
    const isPastCutoff = schoolClockTime >= rollCallCutoffTime;
    return classes.map((cls) => {
      const dispatch = reminderDispatchMap[cls.id];
      if (cls.rollCallCompleted) {
        return {
          id: `rem-${cls.id}`,
          classId: cls.id,
          className: cls.className,
          grade: cls.grade,
          room: cls.room,
          teacherName: cls.teacher,
          teacherEmail: cls.teacherEmail,
          cutoffTime: rollCallCutoffTime,
          status: 'completed',
          completedAt: cls.rollCallCompletedAt ?? '08:05 AM',
          reminderCount: dispatch?.reminderCount ?? 0,
        };
      }

      if (!isPastCutoff) {
        return {
          id: `rem-${cls.id}`,
          classId: cls.id,
          className: cls.className,
          grade: cls.grade,
          room: cls.room,
          teacherName: cls.teacher,
          teacherEmail: cls.teacherEmail,
          cutoffTime: rollCallCutoffTime,
          status: 'scheduled',
          reminderCount: dispatch?.reminderCount ?? 0,
        };
      }

      if (dispatch) {
        return {
          id: `rem-${cls.id}`,
          classId: cls.id,
          className: cls.className,
          grade: cls.grade,
          room: cls.room,
          teacherName: cls.teacher,
          teacherEmail: cls.teacherEmail,
          cutoffTime: rollCallCutoffTime,
          status: 'reminded',
          triggeredAt: formatTime12h(rollCallCutoffTime),
          lastRemindedAt: dispatch.lastRemindedAt,
          reminderCount: dispatch.reminderCount,
        };
      }

      return {
        id: `rem-${cls.id}`,
        classId: cls.id,
        className: cls.className,
        grade: cls.grade,
        room: cls.room,
        teacherName: cls.teacher,
        teacherEmail: cls.teacherEmail,
        cutoffTime: rollCallCutoffTime,
        status: 'overdue',
        triggeredAt: formatTime12h(rollCallCutoffTime),
        reminderCount: 0,
      };
    });
  }, [classes, schoolClockTime, rollCallCutoffTime, reminderDispatchMap]);

  // Automatically notify overdue teachers when cutoff passes and Auto-Notify is active
  useEffect(() => {
    if (!autoReminderEnabled || activeHoliday || schoolClockTime < rollCallCutoffTime) return;
    const overdueClasses = classes.filter(
      (cls) => !cls.rollCallCompleted && !reminderDispatchMap[cls.id],
    );
    if (overdueClasses.length === 0) return;

    const sentAt = formatTime12h(schoolClockTime);
    const cutoffLabel = formatTime12h(rollCallCutoffTime);
    const stamp = Date.now();

    setReminderDispatchMap((prev) => {
      const next = {...prev};
      for (const cls of overdueClasses) {
        next[cls.id] = {
          lastRemindedAt: sentAt,
          reminderCount: (prev[cls.id]?.reminderCount ?? 0) + 1,
        };
      }
      return next;
    });

    setReminderToasts((prev) => [
      ...overdueClasses.map((cls, idx) => ({
        id: `toast-rem-${cls.id}-${stamp}-${idx}`,
        classId: cls.id,
        teacherName: cls.teacher,
        className: cls.className,
        cutoffLabel,
        sentAt,
      })),
      ...prev,
    ].slice(0, 3));

    setActivityLog((prev) => [
      ...overdueClasses.map((cls, idx) => ({
        id: `act-rem-auto-${cls.id}-${stamp}-${idx}`,
        studentName: cls.teacher,
        className: cls.className,
        status: 'late' as const,
        timestamp: sentAt,
        recordedBy: 'Attendance Reminder',
        detail: `Automated ${cutoffLabel} roll-call reminder sent to ${cls.teacherEmail}`,
      })),
      ...prev,
    ]);
  }, [autoReminderEnabled, activeHoliday, schoolClockTime, rollCallCutoffTime, classes, reminderDispatchMap]);

  const activeAlertsCount = useMemo(() => {
    if (activeHoliday) return 0;
    const studentCount = alerts.filter((a) => a.status !== 'acknowledged').length;
    const pendingTeacherCount = reminders.filter((r) => r.status !== 'completed').length;
    return studentCount + pendingTeacherCount;
  }, [activeHoliday, alerts, reminders]);

  const selectedStudent = useMemo(
    () => (selectedStudentId ? students.find((s) => s.id === selectedStudentId) ?? null : null),
    [students, selectedStudentId],
  );

  const handleNotifyGuardian = (alertId: string) => {
    if (activeHoliday) return;
    const target = alerts.find((a) => a.id === alertId);
    if (!target) return;
    const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? {...a, status: 'notified'} : a)),
    );
    setActivityLog((prev) => [
      {
        id: `act-notify-${Date.now()}`,
        studentName: target.studentName,
        className: target.className,
        status: 'absent',
        timestamp: nowTime,
        recordedBy: 'Automated Alert System',
        detail: `Threshold notice (<${target.threshold}%) sent to ${target.guardianName}`,
      },
      ...prev,
    ]);
  };

  const handleNotifyAllGuardians = () => {
    if (activeHoliday) return;
    const pendingTargets = alerts.filter((a) => a.status === 'active');
    if (pendingTargets.length === 0) return;
    const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
    const stamp = Date.now();

    setAlerts((prev) =>
      prev.map((a) => (a.status === 'active' ? {...a, status: 'notified'} : a)),
    );
    setActivityLog((prev) => [
      ...pendingTargets.map((target, idx) => ({
        id: `act-notify-all-${target.id}-${stamp}-${idx}`,
        studentName: target.studentName,
        className: target.className,
        status: 'absent' as const,
        timestamp: nowTime,
        recordedBy: 'Automated Alert System',
        detail: `Batch threshold notice (<${target.threshold}%) sent to ${target.guardianName}`,
      })),
      ...prev,
    ]);
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? {...a, status: 'acknowledged'} : a)),
    );
  };

  const handleAcknowledgeAllAlerts = () => {
    setAlerts((prev) => prev.map((a) => ({...a, status: 'acknowledged'})));
  };

  const handleSendTeacherReminder = useCallback(
    (classId: string) => {
      if (activeHoliday) return;
      const targetClass = classes.find((c) => c.id === classId);
      if (!targetClass || targetClass.rollCallCompleted) return;
      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
      const cutoffLabel = formatTime12h(rollCallCutoffTime);
      const stamp = Date.now();

      setReminderDispatchMap((prev) => ({
        ...prev,
        [classId]: {
          lastRemindedAt: nowTime,
          reminderCount: (prev[classId]?.reminderCount ?? 0) + 1,
        },
      }));

      setReminderToasts((prev) => [
        {
          id: `toast-rem-${classId}-${stamp}`,
          classId,
          teacherName: targetClass.teacher,
          className: targetClass.className,
          cutoffLabel,
          sentAt: nowTime,
        },
        ...prev,
      ].slice(0, 3));

      setActivityLog((prev) => [
        {
          id: `act-rem-${classId}-${stamp}`,
          studentName: targetClass.teacher,
          className: targetClass.className,
          status: 'late',
          timestamp: nowTime,
          recordedBy: 'Attendance Reminder',
          detail: `Roll-call reminder (${cutoffLabel} deadline) sent to ${targetClass.teacherEmail}`,
        },
        ...prev,
      ]);
    },
    [activeHoliday, classes, rollCallCutoffTime],
  );

  const handleSendAllTeacherReminders = useCallback(() => {
    if (activeHoliday) return;
    const incompleteClasses = classes.filter((c) => !c.rollCallCompleted);
    if (incompleteClasses.length === 0) return;
    const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
    const cutoffLabel = formatTime12h(rollCallCutoffTime);
    const stamp = Date.now();

    setReminderDispatchMap((prev) => {
      const next = {...prev};
      for (const cls of incompleteClasses) {
        next[cls.id] = {
          lastRemindedAt: nowTime,
          reminderCount: (prev[cls.id]?.reminderCount ?? 0) + 1,
        };
      }
      return next;
    });

    setReminderToasts((prev) => [
      {
        id: `toast-rem-batch-${stamp}`,
        classId: incompleteClasses[0].id,
        teacherName: `${incompleteClasses.length} Homeroom Teachers`,
        className: incompleteClasses.map((c) => c.grade).join(', '),
        cutoffLabel,
        sentAt: nowTime,
      },
      ...prev,
    ].slice(0, 3));

    setActivityLog((prev) => [
      ...incompleteClasses.map((cls, idx) => ({
        id: `act-rem-all-${cls.id}-${stamp}-${idx}`,
        studentName: cls.teacher,
        className: cls.className,
        status: 'late' as const,
        timestamp: nowTime,
        recordedBy: 'Attendance Reminder',
        detail: `Batch roll-call reminder (${cutoffLabel} deadline) sent to ${cls.teacherEmail}`,
      })),
      ...prev,
    ]);
  }, [activeHoliday, classes, rollCallCutoffTime]);

  const handleToggleHolidays = useCallback(() => {
    setHolidaysEnabled((prev) => !prev);
  }, []);

  const handleToggleHolidayForDate = useCallback(
    (isoDate: string, dateLabel: string) => {
      setHolidays((prev) => {
        const exists = prev.some((h) => h.isoDate === isoDate);
        if (exists) {
          return prev.filter((h) => h.isoDate !== isoDate);
        }
        const newHoliday: SchoolHolidayItem = {
          id: `hol-${isoDate}`,
          title: 'School-Wide Holiday',
          isoDate,
          dateLabel,
          holidayType: 'School-Wide Holiday',
          description:
            'Custom school-wide holiday · Attendance alerts and roll-call reminders suppressed.',
        };
        return [...prev, newHoliday].sort((a, b) => a.isoDate.localeCompare(b.isoDate));
      });
    },
    [],
  );

  const handleCompleteClassRollCall = useCallback(
    (classId: string) => {
      const targetClass = classes.find((c) => c.id === classId);
      if (!targetClass || targetClass.rollCallCompleted) return;
      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});

      setClasses((prev) =>
        prev.map((cls) =>
          cls.id === classId
            ? {...cls, rollCallCompleted: true, rollCallCompletedAt: nowTime}
            : cls,
        ),
      );

      setActivityLog((prev) => [
        {
          id: `act-rc-done-${classId}-${Date.now()}`,
          studentName: targetClass.teacher,
          className: targetClass.className,
          status: 'present',
          timestamp: nowTime,
          recordedBy: targetClass.teacher,
          detail: `Completed daily roll call for ${targetClass.grade}`,
        },
        ...prev,
      ]);
    },
    [classes],
  );

  const handleAddStudentNote = useCallback(
    (studentId: string, noteText: string) => {
      const trimmed = noteText.trim().slice(0, 1000);
      if (!trimmed) return;
      const targetStudent = students.find((s) => s.id === studentId);
      if (!targetStudent) return;

      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});
      const stamp = Date.now();

      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? {...s, note: trimmed} : s)),
      );

      setStudentNotes((prev) => [
        ...prev,
        {
          id: `note-${studentId}-${stamp}`,
          studentId,
          authorName: activePersona.name,
          authorRole: activePersona.title,
          authorAvatarUrl: activePersona.avatarUrl,
          authorInitials: activePersona.initials,
          content: trimmed,
          timestamp: nowTime,
          dateLabel: `Today, ${new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}`,
        },
      ]);

      setActivityLog((prev) => [
        {
          id: `act-note-${studentId}-${stamp}`,
          studentName: targetStudent.name,
          className: targetStudent.className,
          status: targetStudent.status,
          timestamp: nowTime,
          recordedBy: activePersona.name,
          detail: `Note added: ${trimmed.slice(0, 180)}`,
        },
        ...prev,
      ]);
    },
    [students, activePersona],
  );

  const handleUpdateStudentProfile = useCallback(
    (studentId: string, updates: StudentProfileUpdates) => {
      if (!updates.name.trim() || !updates.guardianName.trim() || !updates.guardianContact.trim()) return;
      if (updates.name.length > 100 || updates.guardianName.length > 100 || updates.guardianContact.length > 254 || (updates.note?.length ?? 0) > 200) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.guardianContact.trim())) return;
      if (updates.avatarUrl && (!updates.avatarUrl.startsWith('data:image/') || updates.avatarUrl.length > 2_000_000)) return;
      const targetStudent = students.find((s) => s.id === studentId);
      if (!targetStudent) return;

      const targetClass = classes.find((c) => c.id === updates.classId);
      const nextClassId = targetClass ? targetClass.id : targetStudent.classId;
      const nextClassName = targetClass ? targetClass.className : targetStudent.className;
      const nextGrade = targetClass ? targetClass.grade : targetStudent.grade;
      const photoUpdated = updates.avatarUrl !== targetStudent.avatarUrl;
      const nowTime = new Date().toLocaleTimeString('en-LK', {timeZone: 'Asia/Colombo',hour: '2-digit', minute: '2-digit'});

      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                name: updates.name,
                classId: nextClassId,
                className: nextClassName,
                grade: nextGrade,
                guardianName: updates.guardianName,
                guardianContact: updates.guardianContact,
                note: updates.note,
                avatarUrl: updates.avatarUrl,
              }
            : s,
        ),
      );

      if (nextClassId !== targetStudent.classId) {
        setClasses((prev) =>
          prev.map((cls) => {
            if (cls.id === targetStudent.classId) {
              return {
                ...cls,
                total: Math.max(0, cls.total - 1),
                present:
                  targetStudent.status === 'present'
                    ? Math.max(0, cls.present - 1)
                    : cls.present,
                late:
                  targetStudent.status === 'late' ? Math.max(0, cls.late - 1) : cls.late,
                absent:
                  targetStudent.status === 'absent' ? Math.max(0, cls.absent - 1) : cls.absent,
              };
            }
            if (cls.id === nextClassId) {
              return {
                ...cls,
                total: cls.total + 1,
                present: targetStudent.status === 'present' ? cls.present + 1 : cls.present,
                late: targetStudent.status === 'late' ? cls.late + 1 : cls.late,
                absent: targetStudent.status === 'absent' ? cls.absent + 1 : cls.absent,
              };
            }
            return cls;
          }),
        );
      }

      setAlerts((prev) =>
        prev.map((a) =>
          a.studentId === studentId
            ? {
                ...a,
                studentName: updates.name,
                classId: nextClassId,
                className: nextClassName,
                guardianName: updates.guardianName,
                guardianContact: updates.guardianContact,
              }
            : a,
        ),
      );

      setActivityLog((prev) => [
        {
          id: `act-profile-${studentId}-${Date.now()}`,
          studentName: updates.name,
          className: nextClassName,
          status: targetStudent.status,
          timestamp: nowTime,
          recordedBy: activePersona.name,
          detail: photoUpdated
            ? updates.avatarUrl
              ? 'Updated student profile & captured new profile photo'
              : 'Updated student profile & removed profile photo'
            : 'Updated student profile details',
        },
        ...prev,
      ]);
    },
    [students, classes, activePersona.name],
  );

  const handleGenerateLiveInsights = async () => {
    setIsGeneratingInsights(true);
    setInsightsError(null);
    try {
      const response = await fetch('/api/insights', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          persona: activeRole,
          summary,
          classes: classes.map((c) => ({
            className: c.className,
            grade: c.grade,
            teacher: c.teacher,
            total: c.total,
            present: c.present,
            absent: c.absent,
            late: c.late,
            rate: Number(((c.present / c.total) * 100).toFixed(1)),
          })),
          events: events.map((e) => ({
            title: e.title,
            dateLabel: e.dateLabel,
            category: e.category,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Request failed (${response.status})`);
      }

      if (Array.isArray(payload.insights) && payload.insights.length > 0) {
        setInsights(payload.insights);
        setInsightsMode('live');
        setInsightsGeneratedAt(payload.generatedAt ?? new Date().toISOString());
        triggerHaptic('success');
      } else {
        throw new Error('Gemini API returned an empty insight list.');
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unable to reach Gemini insights service.';
      setInsightsError(msg);
      triggerHaptic('warning');
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const handleKpiAction = (target: 'students' | 'present' | 'absent' | 'late' | 'rate') => {
    if (target === 'students' || target === 'present') {
      setDirectoryFilter(target === 'present' ? 'present' : 'all');
      setActiveView('students');
    } else if (target === 'absent') {
      setDirectoryFilter('absent');
      setActiveView('students');
    } else if (target === 'late') {
      setDirectoryFilter('late');
      setActiveView('students');
    } else {
      setActiveView('insights');
    }
  };

  const getRoleFocusBanner = () => {
    switch (activeRole) {
      case 'Teacher':
        return {
          heading: `Welcome back, ${activePersona.name}`,
          detail: `${activePersona.scopeLabel} · 28 of 32 homeroom students checked in on time today.`,
        };
      case 'Parent':
        return {
          heading: `Family Attendance Summary for ${activePersona.name}`,
          detail: `${activePersona.scopeLabel} · Checked in at 07:54 AM · 98.4% term attendance.`,
        };
      case 'Student':
        return {
          heading: `My Attendance Profile — ${activePersona.name}`,
          detail: `${activePersona.scopeLabel} · Present today at 07:56 AM · 95.8% Fall term record.`,
        };
      case 'Administrator':
      default:
        return {
          heading: `Campus Pulse — ${SCHOOL_METADATA.name}`,
          detail: `${SCHOOL_METADATA.term} · ${activePersona.scopeLabel} · Demonstration dataset with live roll-call sync.`,
        };
    }
  };

  const roleBanner = getRoleFocusBanner();

  useEffect(() => {
    const viewOrder: NavViewId[] = [
      'dashboard',
      'rollcall',
      'students',
      'analytics',
      'insights',
      'events',
    ];
    const handleKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key >= '1' && e.key <= '6') {
        e.preventDefault();
        const target = viewOrder[Number(e.key) - 1];
        if (target) {
          triggerHaptic('light');
          setActiveView(target);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 clay-button-primary px-4 py-2 text-xs font-semibold"
      >
        Skip to main content
      </a>
      <div className="min-h-screen w-full px-3 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px] flex items-start gap-5 lg:gap-6">
        <Sidebar
          activeView={activeView}
          onSelectView={(view) => {
            if (view === 'students') setDirectoryFilter('all');
            setActiveView(view);
          }}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          persona={activePersona}
          pendingAbsencesCount={summary.absentToday}
        />

        <div className="min-w-0 flex-1 space-y-6 pb-12">
          <TopBar
            activeView={activeView}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            activeRole={activeRole}
            onChangeRole={setActiveRole}
            onQuickRollCall={() => setActiveView('rollcall')}
            onSimulateRefresh={handleSimulateRefresh}
            isRefreshing={isRefreshing}
            activeAlertsCount={activeAlertsCount}
            onOpenNotifications={() => setNotificationsOpen(true)}
          />

          <main id="main-content" className="space-y-6">
            {/* Subtle Role Context Strip */}
            <div className="clay-soft px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {roleBanner.heading}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {roleBanner.detail}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('success');
                    exportStudentAttendanceCsv(students, attendanceThreshold);
                    setCsvExported(true);
                    window.setTimeout(() => setCsvExported(false), 2000);
                  }}
                  className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
                  aria-label="Export student attendance data as CSV"
                >
                  {csvExported ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Exported CSV</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Export CSV</span>
                    </>
                  )}
                </button>
                <span className="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
                  {activePersona.role} Perspective
                </span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {activeView === 'dashboard' && (
                <motion.div
                  key="view-dashboard"
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -8}}
                  transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                  className="space-y-6"
                >
                  {/* 5 Core KPI Cards */}
                  <KpiSummaryGrid
                    totalStudents={summary.totalStudents}
                    presentToday={summary.presentToday}
                    absentToday={summary.absentToday}
                    lateArrivals={summary.lateArrivals}
                    attendanceRate={summary.attendanceRate}
                    weeklyTrendDelta={summary.weeklyTrendDelta}
                    isLoading={isRefreshing}
                    onCardAction={handleKpiAction}
                  />

                  {/* Automated <80% Attendance Threshold Alerts */}
                  <AttendanceAlertsCard
                    alerts={alerts}
                    threshold={attendanceThreshold}
                    activeHoliday={activeHoliday}
                    onChangeThreshold={setAttendanceThreshold}
                    onNotifyGuardian={handleNotifyGuardian}
                    onAcknowledgeAlert={handleAcknowledgeAlert}
                    onOpenRollCallForClass={(classId) => {
                      setSelectedRollCallClassId(classId);
                      setActiveView('rollcall');
                    }}
                    onSelectStudent={setSelectedStudentId}
                    isLoading={isRefreshing}
                  />

                  {/* Automated Teacher Roll-Call Attendance Reminders */}
                  <AttendanceRemindersCard
                    reminders={reminders}
                    cutoffTime={rollCallCutoffTime}
                    schoolClockTime={schoolClockTime}
                    autoReminderEnabled={autoReminderEnabled}
                    activeHoliday={activeHoliday}
                    onChangeCutoffTime={(nextTime) => {
                      setRollCallCutoffTime(nextTime);
                      // Clear prior dispatch records if moving back to pre-cutoff so re-triggering works cleanly
                      if (schoolClockTime < nextTime) {
                        setReminderDispatchMap({});
                      }
                    }}
                    onChangeSchoolClockTime={(nextTime) => {
                      setSchoolClockTime(nextTime);
                      if (nextTime < rollCallCutoffTime) {
                        setReminderDispatchMap({});
                      }
                    }}
                    onToggleAutoReminder={() => setAutoReminderEnabled((v) => !v)}
                    onSendReminder={handleSendTeacherReminder}
                    onSendAllReminders={handleSendAllTeacherReminders}
                    onCompleteRollCall={handleCompleteClassRollCall}
                    onOpenRollCallForClass={(classId) => {
                      setSelectedRollCallClassId(classId);
                      setActiveView('rollcall');
                    }}
                    isLoading={isRefreshing}
                  />

                  {/* Primary Analytics + AI Insights */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    <div className="xl:col-span-7 flex flex-col">
                      <WeeklyAttendanceChart data={weeklyChartData} isLoading={isRefreshing} />
                    </div>
                    <div className="xl:col-span-5 flex flex-col">
                      <AiInsightsPanel
                        insights={insights}
                        sourceMode={insightsMode}
                        generatedAt={insightsGeneratedAt}
                        persona={activeRole}
                        isGenerating={isGeneratingInsights}
                        errorMessage={insightsError}
                        onGenerateLiveInsights={handleGenerateLiveInsights}
                        onDismissError={() => setInsightsError(null)}
                      />
                    </div>
                  </div>

                  {/* 7-Day Predictive Attendance Forecast (Recharts) */}
                  <PredictiveAttendanceCard
                    weeklyData={weeklyChartData}
                    events={events}
                    holidays={holidays}
                    holidaysEnabled={holidaysEnabled}
                    totalStudents={summary.totalStudents}
                    isLoading={isRefreshing}
                  />

                  {/* Class-wise Attendance + Recent Activity & Events */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-7">
                      <ClassAttendanceList
                        classes={classes}
                        isLoading={isRefreshing}
                        onSelectClassForRollCall={(classId) => {
                          setSelectedRollCallClassId(classId);
                          setActiveView('rollcall');
                        }}
                      />
                    </div>

                    <div className="xl:col-span-5 space-y-6">
                      <RecentActivityFeed
                        activities={activityLog}
                        isLoading={isRefreshing}
                        onViewAllStudents={() => {
                          setDirectoryFilter('all');
                          setActiveView('students');
                        }}
                      />
                      <UpcomingEventsCard
                        events={events}
                        isLoading={isRefreshing}
                        onOpenScheduleView={() => setActiveView('events')}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activeView === 'rollcall' && (
                <RollCallView
                  key="view-rollcall"
                  classes={classes}
                  students={students}
                  selectedClassId={selectedRollCallClassId}
                  onSelectClassId={setSelectedRollCallClassId}
                  onUpdateStudentStatus={handleUpdateStudentStatus}
                  onMarkClassPresent={handleMarkClassPresent}
                  onCompleteRollCall={handleCompleteClassRollCall}
                  cutoffTime={rollCallCutoffTime}
                  threshold={attendanceThreshold}
                />
              )}

              {activeView === 'students' && (
                <StudentDirectoryView
                  key={`view-students-${directoryFilter}`}
                  students={students}
                  activityLog={activityLog}
                  initialFilter={directoryFilter}
                  threshold={attendanceThreshold}
                  onQuickCheckIn={(studentId, nextStatus) =>
                    handleUpdateStudentStatus(studentId, nextStatus, 'Directory Quick Check-in')
                  }
                  onSelectStudent={setSelectedStudentId}
                />
              )}

              {activeView === 'analytics' && (
                <AttendanceAnalyticsView
                  key="view-analytics"
                  students={students}
                  threshold={attendanceThreshold}
                  onSelectStudent={setSelectedStudentId}
                />
              )}

              {activeView === 'insights' && (
                <motion.div
                  key="view-insights"
                  initial={{opacity: 0, y: 12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -8}}
                  transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  <div className="lg:col-span-7">
                    <AiInsightsPanel
                      insights={insights}
                      sourceMode={insightsMode}
                      generatedAt={insightsGeneratedAt}
                      persona={activeRole}
                      isGenerating={isGeneratingInsights}
                      errorMessage={insightsError}
                      onGenerateLiveInsights={handleGenerateLiveInsights}
                      onDismissError={() => setInsightsError(null)}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <WeeklyAttendanceChart data={weeklyChartData} isLoading={isRefreshing} />
                  </div>
                </motion.div>
              )}

              {activeView === 'events' && (
                <EventsScheduleView
                  key="view-events"
                  events={events}
                  onAddEvent={(evt) => setEvents((prev) => [evt, ...prev])}
                  holidays={holidays}
                  holidaysEnabled={holidaysEnabled}
                  onToggleHolidays={handleToggleHolidays}
                  onToggleHolidayForDate={handleToggleHolidayForDate}
                  activeSchoolDateIso={activeSchoolDateIso}
                  onSelectActiveSchoolDate={setActiveSchoolDateIso}
                />
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>

    <NotificationDrawer
      open={notificationsOpen}
      onClose={() => setNotificationsOpen(false)}
      alerts={alerts}
      reminders={reminders}
      threshold={attendanceThreshold}
      cutoffTime={rollCallCutoffTime}
      activeHoliday={activeHoliday}
      onNotifyGuardian={handleNotifyGuardian}
      onNotifyAllGuardians={handleNotifyAllGuardians}
      onAcknowledgeAlert={handleAcknowledgeAlert}
      onAcknowledgeAll={handleAcknowledgeAllAlerts}
      onSendTeacherReminder={handleSendTeacherReminder}
      onSendAllTeacherReminders={handleSendAllTeacherReminders}
      onOpenRollCallForClass={(classId) => {
        setSelectedRollCallClassId(classId);
        setActiveView('rollcall');
      }}
      onOpenStudentDirectory={() => {
        setDirectoryFilter('below_threshold');
        setActiveView('students');
      }}
      onSelectStudent={(studentId) => {
        setNotificationsOpen(false);
        setSelectedStudentId(studentId);
      }}
    />

    <StudentDetailModal
      student={selectedStudent}
      classRecord={
        selectedStudent
          ? classes.find((c) => c.id === selectedStudent.classId)
          : undefined
      }
      classes={classes}
      studentAlerts={
        selectedStudent
          ? alerts.filter((a) => a.studentId === selectedStudent.id)
          : []
      }
      studentActivities={
        selectedStudent
          ? activityLog.filter((a) => a.studentName === selectedStudent.name)
          : []
      }
      studentNotes={
        selectedStudent
          ? studentNotes.filter((n) => n.studentId === selectedStudent.id)
          : []
      }
      threshold={attendanceThreshold}
      onClose={() => setSelectedStudentId(null)}
      onUpdateStatus={(studentId, nextStatus) =>
        handleUpdateStudentStatus(studentId, nextStatus, 'Student Detail Modal')
      }
      onUpdateStudentProfile={handleUpdateStudentProfile}
      onAddNote={handleAddStudentNote}
      onNotifyGuardian={handleNotifyGuardian}
      onAcknowledgeAlert={handleAcknowledgeAlert}
      onOpenRollCallForClass={(classId) => {
        setSelectedStudentId(null);
        setSelectedRollCallClassId(classId);
        setActiveView('rollcall');
      }}
    />

    <AlertToastStack
      toasts={toastAlerts}
      reminderToasts={reminderToasts}
      onDismissToast={(id) => setToastAlerts((prev) => prev.filter((t) => t.id !== id))}
      onDismissReminderToast={(id) =>
        setReminderToasts((prev) => prev.filter((t) => t.id !== id))
      }
      onInspectAlerts={() => {
        setActiveView('dashboard');
        setNotificationsOpen(true);
      }}
      onOpenRollCallForClass={(classId) => {
        setSelectedRollCallClassId(classId);
        setActiveView('rollcall');
      }}
    />
    </MotionConfig>
  );
}
