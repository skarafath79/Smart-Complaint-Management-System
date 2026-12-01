import { useMemo, useState } from 'react';
import { MessageSquareHeart, Star } from 'lucide-react';
import type { Complaint } from '../types/domain';
import type { AppRoute } from './LandingPage';
import { formatDateTime } from '../components/StatusBadge';

interface AdminFeedbackPageProps {
  complaints: Complaint[];
  onNavigate: (route: AppRoute, param?: string) => void;
}

export function AdminFeedbackPage({ complaints, onNavigate }: AdminFeedbackPageProps) {
  const [ratingFilter, setRatingFilter] = useState<'all' | number>('all');

  const ratedComplaints = useMemo(
    () =>
      complaints
        .filter((c) => c.feedback !== null)
        .sort(
          (a, b) =>
            new Date(b.feedback!.submittedAt).getTime() -
            new Date(a.feedback!.submittedAt).getTime()
        ),
    [complaints]
  );

  const avgRating = useMemo(() => {
    if (ratedComplaints.length === 0) return 0;
    const sum = ratedComplaints.reduce((acc, c) => acc + (c.feedback?.rating ?? 0), 0);
    return Math.round((sum / ratedComplaints.length) * 10) / 10;
  }, [ratedComplaints]);

  const visible =
    ratingFilter === 'all'
      ? ratedComplaints
      : ratedComplaints.filter((c) => c.feedback?.rating === ratingFilter);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-center">
          <div className="text-xs font-medium text-slate-500">Overall Satisfaction Score</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">
              {avgRating > 0 ? avgRating : '—'}
            </span>
            <span className="text-sm text-slate-500">/ 5.0</span>
          </div>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`w-4 h-4 ${
                  n <= Math.round(avgRating) ? 'text-amber-500 fill-amber-500' : 'text-slate-200'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-3">
            Based on {ratedComplaints.length} verified post-resolution ratings
          </p>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Rating Breakdown</h3>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = ratedComplaints.filter((c) => c.feedback?.rating === stars).length;
            const pct = ratedComplaints.length > 0 ? (count / ratedComplaints.length) * 100 : 0;
            return (
              <button
                key={stars}
                type="button"
                onClick={() => setRatingFilter(ratingFilter === stars ? 'all' : stars)}
                className={`w-full flex items-center gap-3 text-xs p-1.5 rounded-lg transition-colors cursor-pointer ${
                  ratingFilter === stars ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                <span className="w-12 text-left font-mono font-semibold text-slate-700">
                  {stars} star{stars > 1 ? 's' : ''}
                </span>
                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono tabular-nums text-slate-600">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Citizen & Student Feedback ({visible.length})
          </h3>
          {ratingFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setRatingFilter('all')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Show all ratings
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquareHeart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">No feedback matches this filter</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((c) => (
              <div
                key={c.id}
                className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {c.complaintCode}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= c.feedback!.rating
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-slate-500">
                      by {c.feedback!.submittedBy} · {c.departmentName ?? 'Operations'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                  <p className="text-sm text-slate-600">
                    {c.feedback!.comment || 'Rated without written comment.'}
                  </p>
                  <p className="text-xs font-mono text-slate-400">
                    {formatDateTime(c.feedback!.submittedAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('complaint-detail', c.id)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect Ticket
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
