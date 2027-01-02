import { useEffect, useRef, useState } from "react";
import { FaDownload, FaEye } from "react-icons/fa";
import { toast } from "react-toastify";
import CertificateArtwork from "../../certificates/CertificateArtwork";
import { downloadCertificatePdf } from "../../../utils/certificatePdf";
import { getMyCertificates } from "../../../service/certificateService";

const dateOnly = (value) => value ? String(value).slice(0, 10) : "";
const studentName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ") || user?.name || "Student";
export default function StudentCertificatesPanel({ courses = [], user }) {
  const [selected, setSelected] = useState(null);
  const [issuedCertificates, setIssuedCertificates] = useState([]);
  const previewRef = useRef(null);
  useEffect(() => {
    let active = true;
    getMyCertificates().then((data) => { if (active) setIssuedCertificates(data || []); }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Could not load your certificates.");
    });
    return () => { active = false; };
  }, []);
  const fromEnrollments = courses.filter((item) => item.certificate?.certificate_number).map((item) => ({ ...item, course_title: item.title || item.course_title }));
  const fromManual = issuedCertificates.map((certificate) => ({ certificate, course_title: certificate.course_title }));
  const certificates = [...new Map([...fromEnrollments, ...fromManual].map((item) => [item.certificate.certificate_number, item])).values()];
  const download = async (item) => {
    try { await downloadCertificatePdf(document.getElementById("course-certificate-artwork"), `${item.certificate.certificate_number}.pdf`); }
    catch (error) { toast.error(error.message || "Could not download certificate."); }
  };
  return <section className="space-y-5">
    <header className="rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Your achievements</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Certificates</h2><p className="mt-2 text-sm text-slate-300">Official course certificates published by First Track Skills Academy.</p></header>
    {certificates.length ? <div className="grid gap-4 md:grid-cols-2">{certificates.map((item) => { const cert = item.certificate; const course = item.course?.course_name || item.course?.name || item.course_name || "Course completion"; return <article key={cert.certificate_number} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">Published</span><h3 className="mt-3 text-lg font-black text-slate-950">{course}</h3><p className="mt-1 text-sm text-slate-500">Certificate No. {cert.certificate_number}</p></div><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-xl text-amber-700">✦</span></div><p className="mt-4 text-xs text-slate-500">Course period: {dateOnly(cert.start_date)} — {dateOnly(cert.end_date)}</p><div className="mt-5 flex gap-2"><button type="button" onClick={() => setSelected(item)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:border-orange-400"><FaEye className="mr-2 inline" /> Preview</button><button type="button" onClick={() => { setSelected(item); setTimeout(() => download(item), 120); }} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-orange-400"><FaDownload className="mr-2 inline" /> Download PDF</button></div></article>; })}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-2xl text-amber-600">✦</div><h3 className="mt-4 text-lg font-bold text-slate-900">Your certificate will appear here</h3><p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">After you complete a course, the academy owner will review and publish your certificate. You can preview and download it here once published.</p></div>}
    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-8" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><div className="max-h-[95vh] w-full max-w-6xl overflow-auto rounded-2xl bg-slate-100 p-3 sm:p-5"><div className="mb-3 flex items-center justify-between"><h3 className="font-bold text-slate-900">Official certificate</h3><button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold">Close</button></div><div ref={previewRef} className="overflow-hidden rounded-lg"><CertificateArtwork studentName={studentName(user)} courseTitle={selected.course?.course_name || selected.course?.name || selected.course_name} startDate={selected.certificate.start_date} endDate={selected.certificate.end_date} certificateNumber={selected.certificate.certificate_number} issuedAt={selected.certificate.published_at} /></div><div className="mt-4 flex justify-end"><button type="button" onClick={() => download(selected)} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-slate-950"><FaDownload className="mr-2 inline" /> Download PDF</button></div></div></div>}
  </section>;
}
