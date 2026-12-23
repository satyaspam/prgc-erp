import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { COLLEGE_INFO } from '../data/collegeData';

interface CollegeBannerProps {
  compact?: boolean;
  className?: string;
}

export function CollegeBanner({ compact = false, className = '' }: CollegeBannerProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-white border border-slate-200 px-6 ${
          compact ? 'py-4' : 'py-8'
        } ${className}`}
      >
        <div className="flex items-center gap-3 text-[#1B365D]">
          <GraduationCap className={compact ? 'h-6 w-6' : 'h-8 w-8'} />
          <span className={`font-serif font-bold tracking-tight ${compact ? 'text-lg' : 'text-2xl'}`}>
            {COLLEGE_INFO.name} ({COLLEGE_INFO.designation})
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600 text-center">
          Estd. {COLLEGE_INFO.established} · {COLLEGE_INFO.naacGrade} · Affiliated to {COLLEGE_INFO.affiliation}
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white border border-slate-200 overflow-hidden ${className}`}>
      <img
        src={COLLEGE_INFO.bannerImage}
        alt="Pithapur Rajah's Government College (Autonomous), Kakinada — Official Banner"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full object-contain mx-auto block ${compact ? 'max-h-20 py-1.5 px-2' : 'max-h-40 py-2 px-3'}`}
      />
    </div>
  );
}
