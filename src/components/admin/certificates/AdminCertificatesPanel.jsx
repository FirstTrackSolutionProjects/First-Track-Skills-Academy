import { useEffect, useRef, useState } from "react";
import { FaCheck, FaDownload, FaEnvelope, FaEye, FaSpinner, FaTimes } from "react-icons/fa";
import { toast } from "react-toastify";
import CertificateArtwork from "../../certificates/CertificateArtwork";
import { downloadCertificatePdf } from "../../../utils/certificatePdf";
import { emailCourseCertificate, getCourseCertificates, markCourseCompleted, publishCourseCertificate } from "../../../service/certificateService";

const dateOnly = (value) => value ? String(value).slice(0, 10) : "";
const nameOf = (row) => [row.student?.first_name, row.student?.middle_name, row.student?.last_name].filter(Boolean).join(" ") || row.student?.name || row.student?.email || "Student";

export default function AdminCertificatesPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [preview, setPreview] = useState(null);
  const previewRef = useRef(null);

  const refresh = async () => {
    setLoading(true);
    try { setRows(await getCourseCertificates()); }
    catch (error) { toast.error(error.response?.data?.message || "Could not load certificate records."); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);

  const updateDates = (id, field, value) => setRows((current) => current.map((row) => row.id === id ? { ...row, [field]: value } : row));
  const perform = async (row, action) => {
    setBusyId(row.id);
    try {
      if (action === "complete") {
        await markCourseCompleted(row.id);
        toast.success("Course marked complete. Certificate is ready to publish.");
      } else if (action === "publish") {
        const result = await publishCourseCertificate(row.id, { start_date: row.start_date, end_date: row.end_date });
        toast.success("Certificate published to the student dashboard.");
        if (preview?.id === row.id) setPreview({ ...row, certificate: result.certificate || result });
      } else {
        await emailCourseCertificate(row.id);
        toast.success(`Certificate email sent to ${row.student?.email || "the student"}.`);
      }
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Certificate action failed."); }
    finally { setBusyId(null); }
  };

  if (loading) return <div className="flex min-h-64 items-center justify-center gap-3 text-slate-600"><FaSpinner className="animate-spin text-orange-500" /> Loading certificates…</div>;

  return <section className="space-y-5">
    <header className="rounded-2xl bg-slate-950 p-6 text-white sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Owner certificate studio</p>
      <h2 className="mt-2 text-2xl font-black sm:text-3xl">Course completion certificates</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">Mark a course complete, set its actual course dates, preview the award, then publish it to the student dashboard or email the student.</p>
      <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full bg-white/10 px-3 py-1.5">{rows.length} enrollments</span><span className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-emerald-200">{rows.filter((r) => r.certificate).length} published</span><span className="rounded-full bg-amber-400/15 px-3 py-1.5 text-amber-100">Signature: Tejash Parekh · Founder | CEO</span></div>
    </header>

    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {rows.length === 0 ? <div className="p-12 text-center"><h3 className="font-bold text-slate-900">No course enrollments found</h3><p className="mt-1 text-sm text-slate-500">Student course registrations will appear here for completion and certificate publishing.</p></div> : <div className="divide-y divide-slate-100">
        {rows.map((row) => {
          const published = Boolean(row.certificate);
          const status = String(row.enrollment_status).toUpperCase();
          const completed = status === "COMPLETED";
          const canComplete = ["ENROLLED", "IN_PROGRESS"].includes(status);
          const student = nameOf(row);
          const course = row.course?.course_name || row.course?.name || row.course_name || "Course";
          return <article key={row.id} className="grid gap-4 p-4 sm:p-5 xl:grid-cols-[minmax(190px,1.1fr)_minmax(140px,.8fr)_minmax(270px,1.5fr)_auto] xl:items-center">
            <div className="min-w-0"><h3 className="truncate font-bold text-slate-950">{student}</h3><p className="truncate text-sm text-slate-500">{row.student?.email || "Email unavailable"}</p><p className="mt-1 text-xs text-slate-400">Enrollment #{row.id}</p></div>
            <div className="min-w-0"><p className="truncate font-semibold text-slate-800">{course}</p><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${published ? "bg-emerald-100 text-emerald-800" : completed ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`}>{published ? "Published" : completed ? "Completed · ready" : (row.enrollment_status || "Enrolled")}</span></div>
            <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold text-slate-500">Course start<input aria-label={`Course start date for ${student}`} type="date" value={dateOnly(row.certificate?.start_date || row.start_date)} onChange={(e) => updateDates(row.id, "start_date", e.target.value)} disabled={published} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-800 disabled:bg-slate-100" /></label><label className="text-xs font-semibold text-slate-500">Course end<input aria-label={`Course end date for ${student}`} type="date" value={dateOnly(row.certificate?.end_date || row.end_date)} onChange={(e) => updateDates(row.id, "end_date", e.target.value)} disabled={published} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-800 disabled:bg-slate-100" /></label></div>
            <div className="flex flex-wrap gap-2 xl:justify-end">
              {!published && canComplete && <button type="button" disabled={busyId === row.id} onClick={() => perform(row, "complete")} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-50"><FaCheck className="mr-1 inline" /> Mark complete</button>}
              <button type="button" onClick={() => setPreview(row)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-orange-400"><FaEye className="mr-1 inline" /> Preview</button>
              {published ? <><button type="button" onClick={() => { setPreview(row); setTimeout(async () => { try { await downloadCertificatePdf(document.getElementById("course-certificate-artwork"), `${row.certificate.certificate_number}.pdf`); } catch (e) { toast.error(e.message); } }, 100); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><FaDownload className="mr-1 inline" /> PDF</button><button type="button" disabled={busyId === row.id} onClick={() => perform(row, "email")} className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"><FaEnvelope className="mr-1 inline" /> Email</button></> : <button type="button" disabled={!completed || busyId === row.id || !row.start_date || !row.end_date} onClick={() => perform(row, "publish")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{busyId === row.id ? <FaSpinner className="animate-spin" /> : "Publish certificate"}</button>}
            </div>
          </article>;
        })}
      </div>}
    </div>

    {preview && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-8" onMouseDown={(e) => { if (e.target === e.currentTarget) setPreview(null); }}><div className="max-h-[95vh] w-full max-w-6xl overflow-auto rounded-2xl bg-slate-100 p-3 sm:p-5"><div className="mb-3 flex items-center justify-between"><h3 className="font-bold text-slate-900">Certificate preview · {nameOf(preview)}</h3><button type="button" onClick={() => setPreview(null)} aria-label="Close preview" className="rounded-full p-2 text-slate-600 hover:bg-white"><FaTimes /></button></div><div ref={previewRef} className="overflow-hidden rounded-lg"><CertificateArtwork studentName={nameOf(preview)} courseTitle={preview.course?.course_name || preview.course?.name || preview.course_name} startDate={preview.certificate?.start_date || preview.start_date} endDate={preview.certificate?.end_date || preview.end_date} certificateNumber={preview.certificate?.certificate_number} issuedAt={preview.certificate?.published_at} /></div><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={async () => { try { await downloadCertificatePdf(document.getElementById("course-certificate-artwork"), `${preview.certificate?.certificate_number || "certificate-preview"}.pdf`); } catch (e) { toast.error(e.message); } }} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold"><FaDownload className="mr-2 inline" /> Download PDF</button><button type="button" onClick={() => setPreview(null)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">Close</button></div></div></div>}
  </section>;
}
