import React, { Suspense } from 'react';
import { InsercaoView } from '@/components/insercao/InsercaoView';

export default function InsercaoPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-24 rounded-2xl bg-slate-200/70" />
          <div className="h-96 rounded-2xl bg-slate-200/70" />
        </div>
      }
    >
      <InsercaoView />
    </Suspense>
  );
}
