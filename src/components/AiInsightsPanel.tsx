import React from 'react';
import {motion} from 'motion/react';
import {AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles} from 'lucide-react';
import type {AttendanceInsight, UserRole} from '../data/attendanceData';
import {triggerHaptic} from '../utils/haptics';

interface AiInsightsPanelProps {
  insights: AttendanceInsight[];
  sourceMode: 'demo' | 'live';
  generatedAt: string | null;
  persona: UserRole;
  isGenerating: boolean;
  errorMessage: string | null;
  onGenerateLiveInsights: () => void;
  onDismissError: () => void;
}

export function AiInsightsPanel({
  insights,
  sourceMode,
  generatedAt,
  persona,
  isGenerating,
  errorMessage,
  onGenerateLiveInsights,
  onDismissError,
}: AiInsightsPanelProps) {
  const getSeverityVisual = (severity: AttendanceInsight['severity']) => {
    switch (severity) {
      case 'positive':
        return {
          icon: CheckCircle2,
          label: 'Positive Trend',
          tone: 'text-emerald-700 dark:text-emerald-400',
        };
      case 'alert':
        return {
          icon: AlertTriangle,
          label: 'Needs Follow-up',
          tone: 'text-rose-700 dark:text-rose-400',
        };
      case 'attention':
      default:
        return {
          icon: Info,
          label: 'Watchlist',
          tone: 'text-amber-700 dark:text-amber-400',
        };
    }
  };

  return (
    <motion.section
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
      className="clay-card h-full p-6 flex flex-col gap-5"
      aria-labelledby="ai-insights-heading"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="ai-insights-heading" className="font-display text-lg font-bold text-[var(--text-primary)]">
            AI Attendance Insights
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {sourceMode === 'live'
              ? `Live Gemini briefing for ${persona}${generatedAt ? ` · Updated ${new Date(generatedAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}` : ''}`
              : `Demonstration insights · Sample school dataset (${persona} lens)`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            onGenerateLiveInsights();
          }}
          disabled={isGenerating}
          className="clay-button-primary flex h-10 items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-65"
        >
          <Sparkles className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>{isGenerating ? 'Analyzing...' : 'Generate Live Insights'}</span>
        </button>
      </div>

      {/* Explicit Error Banner when server key is missing or upstream fails */}
      {errorMessage && (
        <div
          role="alert"
          className="clay-inset p-4 flex items-start justify-between gap-3 text-xs text-rose-700 dark:text-rose-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to fetch live Gemini insights</p>
              <p className="mt-0.5 text-[var(--text-secondary)]">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading Skeleton or Insights List */}
      {isGenerating ? (
        <div className="space-y-4" aria-label="Generating AI attendance insights">
          {Array.from({length: 3}).map((_, idx) => (
            <div key={idx} className="pt-4 first:pt-0 border-t first:border-t-0 clay-divider space-y-2.5">
              <div className="clay-skeleton h-3.5 w-36" />
              <div className="clay-skeleton h-5 w-3/4" />
              <div className="clay-skeleton h-10 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y clay-divider">
          {insights.map((insight) => {
            const sev = getSeverityVisual(insight.severity);
            const SevIcon = sev.icon;

            return (
              <article key={insight.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`inline-flex items-center gap-1.5 font-semibold ${sev.tone}`}>
                    <SevIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{sev.label}</span>
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-muted)] font-medium">{insight.category}</span>
                </div>

                <h3 className="font-display text-sm sm:text-[15px] font-bold text-[var(--text-primary)]">
                  {insight.title}
                </h3>

                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  {insight.summary}
                </p>

                <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                  Suggested action: {insight.recommendedAction}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
