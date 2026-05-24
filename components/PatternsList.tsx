interface PatternItem {
  type: string;
  severity: string;
  count: number;
  exampleMessage: string;
}

interface PatternsListProps {
  patterns: PatternItem[];
}

function typeBadgeClasses(type: string): string {
  switch (type) {
    case 'security':
      return 'bg-red-100 text-red-700';
    case 'bug':
      return 'bg-orange-100 text-orange-700';
    case 'performance':
      return 'bg-yellow-100 text-yellow-700';
    case 'quality':
      return 'bg-blue-100 text-blue-700';
    case 'style':
      return 'bg-slate-100 text-slate-600';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

function severityDotClass(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'bg-red-500';
    case 'warning':
      return 'bg-amber-400';
    case 'info':
      return 'bg-blue-400';
    default:
      return 'bg-slate-300';
  }
}

export default function PatternsList({ patterns }: PatternsListProps) {
  if (!patterns.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-6 text-sm text-slate-500">
        No recurring patterns yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {patterns.map((pattern, index) => (
        <div
          key={`${pattern.type}-${pattern.severity}-${index}`}
          className="rounded-2xl border border-slate-200 bg-white/90 p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${typeBadgeClasses(pattern.type)}`}>
              {pattern.type}
            </span>
            <span className={`h-2 w-2 rounded-full ${severityDotClass(pattern.severity)}`} />
            <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{pattern.severity}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              x{pattern.count}
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-700">
            {pattern.exampleMessage.length > 80
              ? `${pattern.exampleMessage.slice(0, 80)}...`
              : pattern.exampleMessage}
          </p>
        </div>
      ))}
    </div>
  );
}
