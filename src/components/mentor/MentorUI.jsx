import React from "react";

export const InfoBox = ({ label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
    <p className="mt-2 break-words text-lg font-semibold text-slate-900">{value}</p>
  </div>
);

export const Panel = ({ icon, title, action, children }) => (
  <section className="rounded-3xl bg-white p-4 shadow-lg sm:p-8">
    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-lg text-slate-900">{icon}</div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
      </div>
      {action && <div>{action}</div>}
    </div>
    {children}
  </section>
);
