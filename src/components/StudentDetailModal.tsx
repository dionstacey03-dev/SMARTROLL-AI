import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpDown,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquarePlus,
  Minus,
  Pencil,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AttendanceActivityItem,
  AttendanceStatus,
  ClassAttendanceRecord,
  StudentNoteEntry,
  StudentRecord,
  ThresholdAlert,
} from '../data/attendanceData';
import {
  buildStudentSemesterCalendar,
  computeAttendanceTrend,
  computeSemesterStats,
} from '../data/semesterCalendar';
import {SemesterHeatmap} from './SemesterHeatmap';
import {StudentAvatar} from './StudentAvatar';
import {CameraPhotoCapture} from './CameraPhotoCapture';
import {StudentReportCardModal} from './StudentReportCardModal';
import {exportStudentAttendanceCsv} from '../utils/csvExport';
import {resizeImageFileToSquareDataUrl} from '../utils/imageResize';
import {triggerHaptic} from '../utils/haptics';

export interface StudentProfileUpdates {
  name: string;
  classId: string;
  guardianName: string;
  guardianContact: string;
  note?: string;
  avatarUrl?: string;
}

interface StudentDetailModalProps {
  student: StudentRecord | null;
  classRecord?: ClassAttendanceRecord;
  classes?: ClassAttendanceRecord[];
  studentAlerts: ThresholdAlert[];
  studentActivities: AttendanceActivityItem[];
  studentNotes: StudentNoteEntry[];
  threshold: number;
  onClose: () => void;
  onUpdateStatus: (studentId: string, nextStatus: AttendanceStatus) => void;
  onUpdateStudentProfile?: (studentId: string, updates: StudentProfileUpdates) => void;
  onAddNote: (studentId: string, noteText: string) => void;
  onNotifyGuardian: (alertId: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onOpenRollCallForClass: (classId: string) => void;
}

type HistoryTab = 'status_timeline' | 'daily_log' | 'heatmap';
type TimelineFilter = 'all' | 'present' | 'late' | 'absent';

function NoteAuthorAvatar({
  name,
  initials,
  avatarUrl,
}: {
  name: string;
  initials: string;
  avatarUrl?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-9 w-9 shrink-0 rounded-2xl object-cover shadow-[3px_4px_10px_rgba(102,78,158,0.18)]"
      />
    );
  }

  return (
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 font-display text-xs font-bold text-white shadow-[3px_4px_10px_rgba(109,40,217,0.24),inset_1px_1px_2px_rgba(255,255,255,0.35)]"
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function StudentDetailModal({
  student,
  classRecord,
  classes = [],
  studentAlerts,
  studentActivities,
  studentNotes,
  threshold,
  onClose,
  onUpdateStatus,
  onUpdateStudentProfile,
  onAddNote,
  onNotifyGuardian,
  onAcknowledgeAlert,
  onOpenRollCallForClass,
}: StudentDetailModalProps) {
  const [historyTab, setHistoryTab] = useState<HistoryTab>('status_timeline');
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [timelineNewestFirst, setTimelineNewestFirst] = useState(true);
  const [showAllDays, setShowAllDays] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);
  const [exportedSingle, setExportedSingle] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [showReportCard, setShowReportCard] = useState(false);

  // Edit Student & Camera Profile Photo state
  const [isEditingStudent, setIsEditingStudent] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editClassId, setEditClassId] = useState('');
  const [editGuardianName, setEditGuardianName] = useState('');
  const [editGuardianContact, setEditGuardianContact] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [profileSavedToast, setProfileSavedToast] = useState(false);
  const photoUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Reset modal sub-filters when switching students
  useEffect(() => {
    setHistoryTab('status_timeline');
    setTimelineFilter('all');
    setTimelineNewestFirst(true);
    setShowAllDays(false);
    setCopiedContact(false);
    setExportedSingle(false);
    setNoteDraft('');
    setNoteSaved(false);
    setShowReportCard(false);
    setIsEditingStudent(false);
    setCameraOpen(false);
    setPhotoError(null);
    setProfileSavedToast(false);
  }, [student?.id]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!student) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showReportCard) {
          setShowReportCard(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [student, onClose, showReportCard]);

  useEffect(() => {
    if (!copiedContact) return;
    const t = window.setTimeout(() => setCopiedContact(false), 1800);
    return () => window.clearTimeout(t);
  }, [copiedContact]);

  useEffect(() => {
    if (!exportedSingle) return;
    const t = window.setTimeout(() => setExportedSingle(false), 1800);
    return () => window.clearTimeout(t);
  }, [exportedSingle]);

  useEffect(() => {
    if (!noteSaved) return;
    const t = window.setTimeout(() => setNoteSaved(false), 1800);
    return () => window.clearTimeout(t);
  }, [noteSaved]);

  useEffect(() => {
    if (!profileSavedToast) return;
    const t = window.setTimeout(() => setProfileSavedToast(false), 2000);
    return () => window.clearTimeout(t);
  }, [profileSavedToast]);

  const openEditStudent = (startWithCamera = false) => {
    if (!student) return;
    setEditName(student.name);
    setEditClassId(student.classId);
    setEditGuardianName(student.guardianName);
    setEditGuardianContact(student.guardianContact);
    setEditNote(student.note ?? '');
    setEditAvatarUrl(student.avatarUrl);
    setPhotoError(null);
    setIsEditingStudent(true);
    setCameraOpen(startWithCamera);
  };

  const handlePhotoFileSelected = async (file: File) => {
    setPhotoError(null);
    try {
      const dataUrl = await resizeImageFileToSquareDataUrl(file);
      setEditAvatarUrl(dataUrl);
      setCameraOpen(false);
      triggerHaptic('success');
    } catch {
      setPhotoError('Unable to read the selected image. Please try another JPG or PNG file.');
      triggerHaptic('warning');
    }
  };

  const calendarEntries = useMemo(
    () => (student ? buildStudentSemesterCalendar(student) : []),
    [student],
  );

  const stats = useMemo(
    () => computeSemesterStats(calendarEntries),
    [calendarEntries],
  );

  const trend = useMemo(
    () => computeAttendanceTrend(calendarEntries),
    [calendarEntries],
  );

  const schoolDayHistory = useMemo(() => {
    const ordered = calendarEntries
      .filter((entry) => entry.status !== 'holiday' && entry.status !== 'future')
      .slice()
      .reverse();
    if (timelineFilter === 'all') return ordered;
    return ordered.filter((entry) => entry.status === timelineFilter);
  }, [calendarEntries, timelineFilter]);

  const visibleHistory = showAllDays ? schoolDayHistory : schoolDayHistory.slice(0, 12);

  interface StatusTimelineEvent {
    id: string;
    dateLabel: string;
    timeLabel: string;
    headline: string;
    context: string;
    recordedBy: string;
    kind: 'transition' | 'note' | 'alert' | 'checkin';
    status: AttendanceStatus;
    orderKey: number;
  }

  const attendanceTimelineEvents = useMemo<StatusTimelineEvent[]>(() => {
    if (!student) return [];

    const events: StatusTimelineEvent[] = [];

    // 1. Chronological historical transitions across the Fall semester
    const chronologicalSchoolDays = calendarEntries.filter(
      (entry) => entry.status !== 'holiday' && entry.status !== 'future',
    );

    let prevStatus: AttendanceStatus | null = null;
    chronologicalSchoolDays.forEach((entry, idx) => {
      const curStatus = entry.status as AttendanceStatus;
      const isTransition = prevStatus !== null && prevStatus !== curStatus;
      const isNotable = curStatus === 'late' || curStatus === 'absent';

      if (isTransition || (idx === chronologicalSchoolDays.length - 1 && isNotable)) {
        const timeText =
          entry.checkInTime && entry.checkInTime !== '—' ? entry.checkInTime : '08:05 AM';
        const headline = isTransition
          ? `Changed from ${prevStatus} to ${curStatus} at ${timeText}`
          : `Marked ${curStatus} at ${timeText}`;

        events.push({
          id: `hist-${entry.isoDate}`,
          dateLabel: `${entry.weekdayShort}, ${entry.monthShort} ${entry.dayOfMonth}`,
          timeLabel: timeText,
          headline,
          context: entry.note,
          recordedBy: classRecord?.teacher ?? 'Homeroom Roll Call',
          kind: isTransition ? 'transition' : 'checkin',
          status: curStatus,
          orderKey: idx + 1,
        });
      }
      prevStatus = curStatus;
    });

    // Keep the most recent historical transitions so the timeline stays focused and scannable
    const recentHistorical = events.slice(-8);

    // 2. Live session status changes, threshold alerts, and notes (newest first in studentActivities)
    const liveEvents: StatusTimelineEvent[] = studentActivities
      .slice()
      .reverse()
      .map((act, idx) => {
        const updateMatch = act.detail.match(/Updated from (\w+) to (\w+) via (.+)/i);
        const isNote = act.detail.startsWith('Note added:');
        const isAlert =
          act.detail.toLowerCase().includes('alert') ||
          act.detail.toLowerCase().includes('notice');

        let headline = act.detail;
        let context = `${act.className}`;
        let kind: StatusTimelineEvent['kind'] = 'checkin';

        if (updateMatch) {
          const [, fromSt, toSt, source] = updateMatch;
          headline = `Changed from ${fromSt.toLowerCase()} to ${toSt.toLowerCase()} at ${act.timestamp}`;
          context = `Updated via ${source}`;
          kind = 'transition';
        } else if (isNote) {
          headline = `Staff note added at ${act.timestamp}`;
          context = act.detail.replace(/^Note added:\s*/i, '');
          kind = 'note';
        } else if (isAlert) {
          headline = `${act.detail} (${act.timestamp})`;
          context = `Automated monitoring · Rule <${threshold}%`;
          kind = 'alert';
        }

        return {
          id: `live-${act.id}`,
          dateLabel: 'Today, Dec 4',
          timeLabel: act.timestamp,
          headline,
          context,
          recordedBy: act.recordedBy,
          kind,
          status: act.status,
          orderKey: 1000 + idx,
        };
      });

    const combined = [...recentHistorical, ...liveEvents];
    return timelineNewestFirst ? combined.slice().reverse() : combined;
  }, [student, calendarEntries, studentActivities, classRecord?.teacher, threshold, timelineNewestFirst]);

  const statusMeta = (status: AttendanceStatus) => {
    if (status === 'present') {
      return {label: 'Present', icon: CheckCircle2, tone: 'text-emerald-700 dark:text-emerald-400'};
    }
    if (status === 'late') {
      return {label: 'Late', icon: Clock, tone: 'text-amber-700 dark:text-amber-400'};
    }
    return {label: 'Absent', icon: XCircle, tone: 'text-rose-700 dark:text-rose-400'};
  };

  const handleCopyContact = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      triggerHaptic('success');
      setCopiedContact(true);
    } catch {
      triggerHaptic('light');
      setCopiedContact(true);
    }
  };

  return (
    <AnimatePresence>
      {student && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          {/* Clay Modal Container */}
          <motion.div
            initial={{opacity: 0, scale: 0.96, y: 14}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.97, y: 8}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="clay-card relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden"
          >
            {/* Fixed Modal Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-5 sm:px-7 border-b clay-divider">
              <div className="flex items-start gap-4 min-w-0">
                <div className="relative shrink-0">
                  <StudentAvatar
                    name={student.name}
                    avatarUrl={student.avatarUrl}
                    size="lg"
                  />
                  {onUpdateStudentProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        openEditStudent(true);
                      }}
                      title="Update student photo with camera"
                      aria-label={`Update profile photo for ${student.name}`}
                      className="clay-button absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full text-violet-700 dark:text-violet-300"
                    >
                      <Camera className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="student-modal-title"
                      className="font-display text-xl font-bold text-[var(--text-primary)]"
                    >
                      {student.name}
                    </h2>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--text-muted)]">
                      {student.studentCode}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">·</span>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {student.className}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    {(() => {
                      const st = statusMeta(student.status);
                      const StIcon = st.icon;
                      return (
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${st.tone}`}>
                          <StIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{st.label} Today</span>
                        </span>
                      );
                    })()}
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tabular text-[var(--text-muted)]">
                      Check-in {student.checkInTime}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span
                      className={`font-mono-tabular font-bold ${
                        student.termAttendanceRate < threshold
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {student.termAttendanceRate.toFixed(1)}% Term Rate
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onClose();
                }}
                className="clay-button flex h-10 w-10 shrink-0 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Close student details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 space-y-6">
              {/* Quick Check-in Controls & Report Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">
                    Today’s Roll Call:
                  </span>
                  <div
                    className="clay-inset flex items-center p-1 gap-1"
                    role="group"
                    aria-label={`Set attendance status for ${student.name}`}
                  >
                    {(['present', 'late', 'absent'] as const).map((statusOption) => {
                      const active = student.status === statusOption;
                      const meta = statusMeta(statusOption);
                      const Icon = meta.icon;
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => {
                            if (active) return;
                            triggerHaptic(
                              statusOption === 'present'
                                ? 'success'
                                : statusOption === 'late'
                                  ? 'light'
                                  : 'warning',
                            );
                            onUpdateStatus(student.id, statusOption);
                          }}
                          aria-pressed={active}
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? 'clay-button text-violet-700 dark:text-violet-300'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? meta.tone : ''}`} aria-hidden="true" />
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onUpdateStudentProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        if (isEditingStudent) {
                          setCameraOpen(false);
                          setIsEditingStudent(false);
                        } else {
                          openEditStudent(false);
                        }
                      }}
                      aria-pressed={isEditingStudent}
                      className={`clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isEditingStudent
                          ? 'text-violet-700 dark:text-violet-300 ring-1 ring-violet-500/40'
                          : profileSavedToast
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {profileSavedToast && !isEditingStudent ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>Profile Updated</span>
                        </>
                      ) : (
                        <>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isEditingStudent ? 'Close Editor' : 'Edit Student'}</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      setShowReportCard(true);
                    }}
                    className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Generate Report Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('success');
                      const safeSlug = student.studentCode.toLowerCase().replace(/[^a-z0-9-]/g, '');
                      exportStudentAttendanceCsv(
                        [student],
                        threshold,
                        `smartroll-${safeSlug}-attendance.csv`,
                      );
                      setExportedSingle(true);
                    }}
                    className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
                  >
                    {exportedSingle ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Exported CSV</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Export Student CSV</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onOpenRollCallForClass(student.classId);
                    }}
                    className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Class Roll Call</span>
                  </button>
                </div>
              </div>

              {/* Inline Edit Student Profile & Camera Photo Capture Panel */}
              <AnimatePresence initial={false}>
                {isEditingStudent && onUpdateStudentProfile && (
                  <motion.form
                    key="edit-student-panel"
                    initial={{opacity: 0, y: -8}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmedName = editName.trim();
                      const trimmedGuardian = editGuardianName.trim();
                      if (!trimmedName || !trimmedGuardian) return;
                      triggerHaptic('success');
                      onUpdateStudentProfile(student.id, {
                        name: trimmedName,
                        classId: editClassId || student.classId,
                        guardianName: trimmedGuardian,
                        guardianContact: editGuardianContact.trim() || student.guardianContact,
                        note: editNote.trim() || undefined,
                        avatarUrl: editAvatarUrl,
                      });
                      setCameraOpen(false);
                      setIsEditingStudent(false);
                      setProfileSavedToast(true);
                    }}
                    className="clay-soft p-5 space-y-4"
                    aria-label={`Edit profile for ${student.name}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                          Edit Student Profile
                        </h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          Update student details or capture a new profile photo via camera or upload
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setCameraOpen(false);
                          setIsEditingStudent(false);
                        }}
                        className="clay-button flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        aria-label="Cancel editing student"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Profile Photo Row */}
                    <div className="clay-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <StudentAvatar
                          name={editName || student.name}
                          avatarUrl={editAvatarUrl}
                          size="xl"
                        />
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-bold text-[var(--text-primary)]">
                            Student Profile Photo
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {editAvatarUrl
                              ? 'Custom photo ready — save changes to apply across directory and roll call.'
                              : 'No photo set — displaying student initials badge.'}
                          </p>
                          {photoError && (
                            <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                              {photoError}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <input
                          ref={photoUploadInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              void handlePhotoFileSelected(file);
                            }
                            e.target.value = '';
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setCameraOpen((prev) => !prev);
                          }}
                          aria-pressed={cameraOpen}
                          className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{cameraOpen ? 'Hide Camera' : 'Take Photo'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            photoUploadInputRef.current?.click();
                          }}
                          className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Upload</span>
                        </button>

                        {editAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              setEditAvatarUrl(undefined);
                              setPhotoError(null);
                            }}
                            className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-rose-700 dark:text-rose-400 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Interactive Camera Capture Viewfinder */}
                    {cameraOpen && (
                      <CameraPhotoCapture
                        studentName={editName || student.name}
                        onCapture={(dataUrl) => {
                          setEditAvatarUrl(dataUrl);
                          setCameraOpen(false);
                          setPhotoError(null);
                        }}
                        onCancel={() => setCameraOpen(false)}
                        onUploadFile={(file) => {
                          void handlePhotoFileSelected(file);
                        }}
                      />
                    )}

                    {/* Student Details Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label htmlFor="edit-student-name" className="block font-semibold text-[var(--text-secondary)]">
                          Student Full Name
                        </label>
                        <input
                          id="edit-student-name"
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="clay-inset h-9 w-full px-3 text-xs text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="edit-student-class" className="block font-semibold text-[var(--text-secondary)]">
                          Homeroom Class
                        </label>
                        <select
                          id="edit-student-class"
                          value={editClassId}
                          onChange={(e) => setEditClassId(e.target.value)}
                          className="clay-inset h-9 w-full px-3 text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer"
                        >
                          {classes.length > 0 ? (
                            classes.map((cls) => (
                              <option key={cls.id} value={cls.id}>
                                {cls.className} ({cls.grade})
                              </option>
                            ))
                          ) : (
                            <option value={student.classId}>
                              {student.className} ({student.grade})
                            </option>
                          )}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="edit-student-guardian" className="block font-semibold text-[var(--text-secondary)]">
                          Primary Guardian
                        </label>
                        <input
                          id="edit-student-guardian"
                          type="text"
                          required
                          value={editGuardianName}
                          onChange={(e) => setEditGuardianName(e.target.value)}
                          className="clay-inset h-9 w-full px-3 text-xs text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="edit-student-email" className="block font-semibold text-[var(--text-secondary)]">
                          Guardian Email
                        </label>
                        <input
                          id="edit-student-email"
                          type="email"
                          required
                          value={editGuardianContact}
                          onChange={(e) => setEditGuardianContact(e.target.value)}
                          className="clay-inset h-9 w-full px-3 text-xs text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label htmlFor="edit-student-note" className="block font-semibold text-[var(--text-secondary)]">
                          Attendance Note
                        </label>
                        <input
                          id="edit-student-note"
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Optional homeroom note..."
                          maxLength={200}
                          className="clay-inset h-9 w-full px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setCameraOpen(false);
                          setIsEditingStudent(false);
                        }}
                        className="clay-button h-9 px-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={editName.trim().length === 0 || editGuardianName.trim().length === 0}
                        className="clay-button-primary flex h-9 items-center gap-1.5 px-4 text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Term Rate Bar + 4-Metric Semester Strip */}
              <div className="clay-inset p-4 sm:p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Fall Semester 2026 Attendance Progress
                    </span>
                    <span
                      className={`font-mono-tabular font-bold ${
                        student.termAttendanceRate < threshold
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {student.termAttendanceRate.toFixed(1)}% · Rule &ge; {threshold}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-clay)]/70 p-0.5">
                    <motion.div
                      key={student.id}
                      initial={{scaleX: 0}}
                      animate={{scaleX: 1}}
                      transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                      className={`h-full rounded-full ${
                        student.termAttendanceRate < threshold
                          ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                          : 'bg-gradient-to-r from-violet-500 to-purple-600'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, student.termAttendanceRate))}%`,
                        transformOrigin: 'left',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t clay-divider">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">Days Present</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {stats.presentDays}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      of {stats.schoolDays} school days
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">Late Arrivals</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-amber-700 dark:text-amber-400">
                      {stats.lateDays}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">After 08:05 AM bell</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">Days Absent</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-rose-700 dark:text-rose-400">
                      {stats.absentDays}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">Excused &amp; unexcused</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">Best Streak</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-violet-700 dark:text-violet-300">
                      {stats.longestPresentStreak}d
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      Current: {stats.currentStreak}d
                    </div>
                  </div>
                </div>

                {/* Attendance Trend: Current Weekly vs Historical Monthly Average */}
                {(() => {
                  const isUp = trend.direction === 'up';
                  const isDown = trend.direction === 'down';
                  const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
                  const trendTone = isUp
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : isDown
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-violet-700 dark:text-violet-300';
                  const trendLabel = isUp
                    ? 'Improving'
                    : isDown
                      ? 'Declining'
                      : 'Steady';
                  const deltaFormatted = `${trend.delta > 0 ? '+' : ''}${trend.delta.toFixed(1)}%`;

                  return (
                    <div
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t clay-divider"
                      aria-label="Attendance Trend comparison"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            isUp
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : isDown
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                          }`}
                          aria-hidden="true"
                        >
                          <TrendIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-display font-bold text-[var(--text-primary)]">
                              Attendance Trend
                            </span>
                            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                            <span className={`inline-flex items-center gap-1 font-semibold ${trendTone}`}>
                              <span>{trendLabel}</span>
                              <span className="font-mono-tabular">({deltaFormatted})</span>
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                            Current week ({trend.weeklyAttendedDays}/{trend.weeklySchoolDays} days attended) vs. prior {trend.monthlySchoolDays}-day monthly average
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-xs">
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">This Week</div>
                          <div className="font-mono-tabular text-sm font-bold text-[var(--text-primary)]">
                            {trend.currentWeeklyRate.toFixed(1)}%
                          </div>
                        </div>
                        <span className="h-6 w-px bg-[var(--divider-color)]" aria-hidden="true" />
                        <div>
                          <div className="text-[11px] text-[var(--text-muted)]">Monthly Avg</div>
                          <div className="font-mono-tabular text-sm font-bold text-[var(--text-secondary)]">
                            {trend.historicalMonthlyRate.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Contact Information & Recent Alerts Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1 border-t clay-divider">
                {/* Contact & Homeroom Details */}
                <section className="space-y-3 pt-4" aria-labelledby="student-contact-heading">
                  <h3
                    id="student-contact-heading"
                    className="font-display text-sm font-bold text-[var(--text-primary)]"
                  >
                    Guardian &amp; Homeroom Contact Information
                  </h3>

                  <dl className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3 py-1.5 border-b clay-divider">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
                        <User className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Primary Guardian</span>
                      </dt>
                      <dd className="font-semibold text-[var(--text-primary)] text-right">
                        {student.guardianName}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-1.5 border-b clay-divider">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Guardian Email</span>
                      </dt>
                      <dd className="flex items-center gap-2 min-w-0">
                        <a
                          href={`mailto:${student.guardianContact}`}
                          className="font-medium text-violet-700 dark:text-violet-300 hover:underline truncate"
                        >
                          {student.guardianContact}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyContact(student.guardianContact)}
                          className="clay-button flex h-7 items-center gap-1 px-2 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
                          aria-label={`Copy ${student.guardianContact}`}
                        >
                          {copiedContact ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-3 py-1.5 border-b clay-divider">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Homeroom Advisor</span>
                      </dt>
                      <dd className="font-medium text-[var(--text-primary)] text-right">
                        {classRecord ? classRecord.teacher : 'Assigned Advisor'}
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-3 py-1.5 border-b clay-divider">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Classroom &amp; Grade</span>
                      </dt>
                      <dd className="text-[var(--text-secondary)] text-right">
                        {classRecord ? `${classRecord.room} · ${student.grade}` : student.grade}
                      </dd>
                    </div>

                    <div className="pt-1">
                      <dt className="text-[var(--text-muted)] mb-1">Latest Attendance Note</dt>
                      <dd className="text-[var(--text-secondary)] leading-relaxed">
                        {student.note ?? 'No special attendance notes logged for today.'}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Recent Alerts & Session Activity */}
                <section className="space-y-3 pt-4" aria-labelledby="student-alerts-heading">
                  <h3
                    id="student-alerts-heading"
                    className="font-display text-sm font-bold text-[var(--text-primary)]"
                  >
                    Recent Alerts &amp; Activity
                  </h3>

                  {/* Threshold Alerts for this Student */}
                  {studentAlerts.length === 0 ? (
                    <div className="clay-inset p-3.5 flex items-start gap-2.5">
                      <ShieldCheck
                        className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">
                          No active threshold alerts
                        </p>
                        <p className="mt-0.5 text-[var(--text-muted)]">
                          Term attendance ({student.termAttendanceRate.toFixed(1)}%) meets the {threshold}% school rule.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {studentAlerts.map((alert) => {
                        const deficit = Math.max(0, alert.threshold - alert.attendanceRate);
                        const isNotified = alert.status === 'notified';
                        const isAcknowledged = alert.status === 'acknowledged';

                        return (
                          <div key={alert.id} className="clay-soft p-3.5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                {isAcknowledged ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>Acknowledged Alert</span>
                                  </span>
                                ) : isNotified ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
                                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>Guardian Notified ({alert.guardianName})</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
                                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>Below {alert.threshold}% Attendance Threshold</span>
                                  </span>
                                )}
                                <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                                  -{deficit.toFixed(1)}% below rule · Triggered {alert.triggeredAt}
                                </p>
                              </div>

                              <span className="font-mono-tabular text-xs font-bold text-rose-700 dark:text-rose-400">
                                {alert.attendanceRate.toFixed(1)}%
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isNotified || isAcknowledged}
                                onClick={() => {
                                  triggerHaptic('success');
                                  onNotifyGuardian(alert.id);
                                }}
                                className="clay-button flex h-8 items-center gap-1.5 px-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300 disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <Mail className="h-3 w-3" aria-hidden="true" />
                                <span>{isNotified ? 'Notified' : 'Notify Guardian'}</span>
                              </button>

                              {!isAcknowledged && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic('light');
                                    onAcknowledgeAlert(alert.id);
                                  }}
                                  className="clay-button flex h-8 items-center gap-1 px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  <span>Acknowledge</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Recent Session Activity Events */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Recent Log Entries
                    </div>
                    {studentActivities.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No live roll-call changes recorded for {student.name} during this session yet.
                      </p>
                    ) : (
                      <ul className="divide-y clay-divider">
                        {studentActivities.slice(0, 4).map((act) => {
                          const meta = statusMeta(act.status);
                          const ActIcon = meta.icon;
                          return (
                            <li key={act.id} className="py-2 first:pt-0 last:pb-0 text-xs space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.tone}`}>
                                  <ActIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{meta.label}</span>
                                </span>
                                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                                  {act.timestamp} · {act.recordedBy}
                                </span>
                              </div>
                              <p className="text-[var(--text-secondary)]">{act.detail}</p>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>
              </div>

              {/* Attendance Notes Chronological Thread */}
              <section className="pt-4 border-t clay-divider space-y-3.5" aria-labelledby="student-notes-heading">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3
                      id="student-notes-heading"
                      className="font-display text-sm font-bold text-[var(--text-primary)]"
                    >
                      Attendance Notes
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                      {studentNotes.length} chronological {studentNotes.length === 1 ? 'entry' : 'entries'} on {student.name}’s record
                    </p>
                  </div>
                </div>

                {studentNotes.length === 0 ? (
                  <div className="clay-inset py-6 px-4 text-center text-xs text-[var(--text-muted)]">
                    No attendance notes recorded yet. Add a comment below to start the thread.
                  </div>
                ) : (
                  <ol className="clay-inset p-4 divide-y clay-divider">
                    {studentNotes.map((entry) => (
                      <li key={entry.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                        <NoteAuthorAvatar
                          name={entry.authorName}
                          initials={entry.authorInitials}
                          avatarUrl={entry.authorAvatarUrl}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {entry.authorName}
                              </span>
                              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                              <span className="text-[var(--text-muted)]">{entry.authorRole}</span>
                            </div>
                            <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                              {entry.dateLabel} · {entry.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {entry.content}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = noteDraft.trim();
                    if (!trimmed) return;
                    triggerHaptic('success');
                    onAddNote(student.id, trimmed);
                    setNoteDraft('');
                    setNoteSaved(true);
                  }}
                  className="flex items-center gap-2"
                >
                  <label htmlFor="student-add-note-input" className="sr-only">
                    Add note to student record
                  </label>
                  <input
                    id="student-add-note-input"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add a comment or parent follow-up note..."
                    maxLength={200}
                    className="clay-inset h-9 flex-1 min-w-0 px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={noteDraft.trim().length === 0}
                    className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {noteSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Note</span>
                      </>
                    )}
                  </button>
                </form>
              </section>

              {/* Detailed Attendance History Section */}
              <section className="pt-4 border-t clay-divider space-y-4" aria-labelledby="student-history-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3
                      id="student-history-heading"
                      className="font-display text-sm font-bold text-[var(--text-primary)]"
                    >
                      Detailed Attendance History
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {stats.topPatternNote}
                    </p>
                  </div>

                  <div className="clay-inset flex flex-wrap items-center p-1 gap-1" role="group" aria-label="Attendance history view">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setHistoryTab('status_timeline');
                      }}
                      aria-pressed={historyTab === 'status_timeline'}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                        historyTab === 'status_timeline'
                          ? 'clay-button text-violet-700 dark:text-violet-300'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Attendance Timeline</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setHistoryTab('daily_log');
                      }}
                      aria-pressed={historyTab === 'daily_log'}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                        historyTab === 'daily_log'
                          ? 'clay-button text-violet-700 dark:text-violet-300'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Daily Log</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setHistoryTab('heatmap');
                      }}
                      aria-pressed={historyTab === 'heatmap'}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                        historyTab === 'heatmap'
                          ? 'clay-button text-violet-700 dark:text-violet-300'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Semester Heatmap</span>
                    </button>
                  </div>
                </div>

                {historyTab === 'status_timeline' ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        Showing {attendanceTimelineEvents.length} recent status transitions &amp; notes for {student.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setTimelineNewestFirst((prev) => !prev);
                        }}
                        className="clay-button flex h-8 items-center gap-1.5 px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                      >
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{timelineNewestFirst ? 'Newest First' : 'Oldest First'}</span>
                      </button>
                    </div>

                    {attendanceTimelineEvents.length === 0 ? (
                      <div className="clay-inset py-8 px-4 text-center text-xs text-[var(--text-muted)]">
                        Consistent on-time attendance with no recent status transitions recorded.
                      </div>
                    ) : (
                      <ol className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-[var(--divider-color)]">
                        {attendanceTimelineEvents.map((evt) => {
                          const meta = statusMeta(evt.status);
                          const NodeIcon =
                            evt.kind === 'note'
                              ? MessageSquarePlus
                              : evt.kind === 'alert'
                                ? AlertTriangle
                                : evt.kind === 'transition'
                                  ? ArrowRightLeft
                                  : meta.icon;

                          const nodeTone =
                            evt.kind === 'note'
                              ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300'
                              : evt.kind === 'alert'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                                : evt.status === 'present'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                                  : evt.status === 'late'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300';

                          return (
                            <li key={evt.id} className="relative">
                              <span
                                className={`absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full ${nodeTone}`}
                                aria-hidden="true"
                              >
                                <NodeIcon className="h-3 w-3" />
                              </span>

                              <div className="space-y-0.5 pb-3 border-b clay-divider last:border-b-0 last:pb-0">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                                    {evt.headline}
                                  </span>
                                  <span className="font-mono-tabular text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                                    {evt.dateLabel} · {evt.timeLabel}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                                  <span>{evt.context}</span>
                                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                                  <span className="text-[var(--text-muted)]">
                                    Recorded by {evt.recordedBy}
                                  </span>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                ) : historyTab === 'daily_log' ? (
                  <div className="space-y-3">
                    {/* Status Filter for Timeline */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="clay-inset flex items-center p-1 gap-1" role="group" aria-label="Filter daily attendance history">
                        {(
                          [
                            {id: 'all', label: `All (${stats.schoolDays})`},
                            {id: 'present', label: `Present (${stats.presentDays})`},
                            {id: 'late', label: `Late (${stats.lateDays})`},
                            {id: 'absent', label: `Absent (${stats.absentDays})`},
                          ] as const
                        ).map((opt) => {
                          const active = timelineFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                triggerHaptic('light');
                                setTimelineFilter(opt.id);
                              }}
                              aria-pressed={active}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                                active
                                  ? 'clay-button text-violet-700 dark:text-violet-300'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {schoolDayHistory.length > 12 && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setShowAllDays((prev) => !prev);
                          }}
                          className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline whitespace-nowrap shrink-0"
                        >
                          {showAllDays
                            ? 'Show Recent 12 Days'
                            : `Show All ${schoolDayHistory.length} School Days`}
                        </button>
                      )}
                    </div>

                    {visibleHistory.length === 0 ? (
                      <div className="clay-inset py-8 px-4 text-center text-xs text-[var(--text-muted)]">
                        No {timelineFilter} entries recorded during the Fall 2026 semester.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b clay-divider text-[11px] font-semibold text-[var(--text-muted)]">
                              <th className="py-2 pr-4">Date</th>
                              <th className="py-2 px-3">Status</th>
                              <th className="py-2 px-3">Check-In</th>
                              <th className="py-2 pl-3">Session Note</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y clay-divider text-xs">
                            {visibleHistory.map((day) => {
                              const st = statusMeta(day.status as AttendanceStatus);
                              const DayIcon = st.icon;
                              return (
                                <tr key={day.isoDate}>
                                  <td className="py-2.5 pr-4 font-mono-tabular font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                    {day.weekdayShort}, {day.monthShort} {day.dayOfMonth}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span className={`inline-flex items-center gap-1.5 font-semibold ${st.tone}`}>
                                      <DayIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>{st.label}</span>
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 font-mono-tabular text-[var(--text-muted)] whitespace-nowrap">
                                    {day.checkInTime}
                                  </td>
                                  <td className="py-2.5 pl-3 text-[var(--text-secondary)]">
                                    {day.note}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  <SemesterHeatmap
                    embedded
                    entries={calendarEntries}
                    studentName={student.name}
                    patternSummary={stats.topPatternNote}
                  />
                )}
              </section>
            </div>
          </motion.div>

          <StudentReportCardModal
            open={showReportCard}
            student={student}
            classRecord={classRecord}
            stats={stats}
            trend={trend}
            threshold={threshold}
            recentActivities={studentActivities}
            recentTimelineHighlights={attendanceTimelineEvents}
            notes={studentNotes}
            onClose={() => setShowReportCard(false)}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
