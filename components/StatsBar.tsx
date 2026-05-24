import { AlertCircle, GitPullRequest, RefreshCw, ShieldAlert } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

interface StatsBarProps {
  totalReviews: number;
  totalIssues: number;
  criticalCount: number;
  recurringCount: number;
}

const statsConfig = [
  {
    key: 'totalReviews',
    label: 'Total reviews',
    icon: GitPullRequest,
    color: 'text-blue-600',
    bg: 'bg-blue-50'
  },
  {
    key: 'totalIssues',
    label: 'Issues found',
    icon: AlertCircle,
    color: 'text-slate-600',
    bg: 'bg-slate-100'
  },
  {
    key: 'criticalCount',
    label: 'Critical issues',
    icon: ShieldAlert,
    color: 'text-red-600',
    bg: 'bg-red-50'
  },
  {
    key: 'recurringCount',
    label: 'Recurring patterns',
    icon: RefreshCw,
    color: 'text-amber-600',
    bg: 'bg-amber-50'
  }
] as const;

export default function StatsBar({ totalReviews, totalIssues, criticalCount, recurringCount }: StatsBarProps) {
  const values: Record<string, number> = {
    totalReviews,
    totalIssues,
    criticalCount,
    recurringCount
  };

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {statsConfig.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.key} className="border-slate-200 bg-white/90">
            <CardContent className="flex items-center gap-4 pt-5">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg}`}>
                <Icon className={`h-6 w-6 ${item.color}`} />
              </div>
              <div>
                <div className="text-2xl font-semibold text-slate-900">{values[item.key]}</div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{item.label}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
