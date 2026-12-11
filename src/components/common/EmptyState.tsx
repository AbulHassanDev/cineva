import { Film } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 rounded-[12px] bg-[#111319] border border-[#292D37]">
      <div className="w-12 h-12 rounded-[10px] bg-[#191C24] border border-[#292D37] flex items-center justify-center mb-4">
        <Film className="w-6 h-6 text-[#FF5A36]" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm text-[#A4A8B5] max-w-md">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
