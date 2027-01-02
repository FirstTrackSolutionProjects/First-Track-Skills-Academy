const prettyDate = (value) => value
  ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
  : "—";

export default function CertificateArtwork({ studentName, courseTitle, startDate, endDate, certificateNumber, issuedAt }) {
  return (
    <article id="course-certificate-artwork" className="relative mx-auto flex aspect-[1.414/1] w-full max-w-[1120px] flex-col overflow-hidden bg-[#fffdf8] p-[3.3%] text-center text-slate-900 shadow-2xl">
      <div className="pointer-events-none absolute inset-[1.2%] border border-[#c99b42]" />
      <div className="pointer-events-none absolute inset-[1.7%] border border-[#e9d8ae]" />
      <div className="pointer-events-none absolute -right-[7%] -top-[20%] h-[38%] aspect-square rounded-full border-[18px] border-amber-100/60" />
      <div className="pointer-events-none absolute -bottom-[28%] -left-[7%] h-[45%] aspect-square rounded-full border-[22px] border-orange-100/50" />
      <div className="relative flex items-center justify-center gap-3 text-[clamp(9px,1.15vw,15px)] font-black uppercase tracking-[0.24em] text-slate-900">
        <span className="flex h-[clamp(25px,3.8vw,50px)] w-[clamp(25px,3.8vw,50px)] items-center justify-center rounded-full bg-slate-950 text-[clamp(8px,1vw,13px)] tracking-normal text-amber-300 ring-2 ring-amber-500">FTS</span>
        First Track Skills Academy
      </div>
      <p className="relative mt-[3%] text-[clamp(8px,1vw,13px)] font-bold uppercase tracking-[0.35em] text-amber-700">Certificate of Completion</p>
      <h1 className="relative mt-[1.2%] font-serif text-[clamp(27px,5.4vw,70px)] font-semibold leading-none tracking-wide text-slate-950">CERTIFICATE</h1>
      <p className="relative mt-[1.6%] text-[clamp(9px,1.15vw,15px)] text-slate-500">This certificate is proudly presented to</p>
      <h2 className="relative mx-auto mt-[1%] max-w-[86%] truncate border-b border-amber-300 px-4 pb-[0.8%] font-serif text-[clamp(19px,3.4vw,44px)] font-semibold text-slate-900">{studentName || "Student Name"}</h2>
      <p className="relative mx-auto mt-[1.5%] max-w-[83%] text-[clamp(8px,1.05vw,14px)] leading-relaxed text-slate-600">for the successful completion of the course</p>
      <h3 className="relative mx-auto mt-[0.6%] max-w-[84%] truncate text-[clamp(15px,2.4vw,31px)] font-extrabold text-orange-700">{courseTitle || "Course title"}</h3>
      <p className="relative mt-[1.3%] text-[clamp(8px,1vw,13px)] text-slate-600">Course period: <strong>{prettyDate(startDate)}</strong> <span className="px-1 text-amber-600">to</span> <strong>{prettyDate(endDate)}</strong></p>
      <div className="relative mt-auto grid grid-cols-[1fr_auto_1fr] items-end gap-[8%] px-[4%] pb-[1.2%]">
        <div className="border-t border-slate-300 pt-1.5 text-left">
          <p className="text-[clamp(7px,0.8vw,11px)] font-bold uppercase tracking-widest text-slate-400">Issued on</p>
          <p className="mt-0.5 text-[clamp(8px,0.95vw,12px)] font-semibold text-slate-700">{prettyDate(issuedAt || new Date().toISOString().slice(0, 10))}</p>
          <p className="mt-1 text-[clamp(7px,0.8vw,10px)] text-slate-400">Certificate No. {certificateNumber || "On publication"}</p>
        </div>
        <div className="pb-1 text-amber-600" aria-hidden="true">
          <div className="flex h-[clamp(37px,5.5vw,72px)] w-[clamp(37px,5.5vw,72px)] items-center justify-center rounded-full border-2 border-amber-500 bg-amber-50 text-[clamp(7px,0.8vw,11px)] font-black uppercase leading-tight tracking-widest shadow-inner">Verified<br />Award</div>
        </div>
        <div className="border-t border-slate-300 pt-1.5 text-right">
          <p className="font-serif text-[clamp(14px,2vw,26px)] italic leading-none text-slate-900">Tejash Parekh</p>
          <p className="mt-1 text-[clamp(7px,0.8vw,11px)] font-bold uppercase tracking-widest text-slate-500">Founder | CEO</p>
          <p className="mt-1 text-[clamp(7px,0.8vw,10px)] text-slate-400">First Track Skills Academy</p>
        </div>
      </div>
    </article>
  );
}
