import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaCamera, FaCheckCircle, FaExternalLinkAlt, FaVideo } from "react-icons/fa";
import { checkInLiveSession, checkOutLiveSession, getMyLiveSessions, uploadAttendanceSelfie } from "../../../service/attendanceService";

const when = (value) => value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Time not set";

const StudentLiveSessionsPanel = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const refresh = useCallback(async () => {
    try { setSessions(await getMyLiveSessions()); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load live sessions"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    if (!active) return undefined;
    let mounted = true;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((stream) => {
        if (!mounted) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCameraError("Camera permission is required to take the attendance selfie. Allow camera access and try again."));
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [active]);

  const captureAndSubmit = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { setCameraError("Camera is still starting. Please wait a moment."); return; }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78));
    if (!blob) { setCameraError("Could not capture the selfie. Please try again."); return; }
    setSaving(true);
    try {
      const selfieKey = await uploadAttendanceSelfie(new File([blob], "attendance-selfie.jpg", { type: "image/jpeg" }));
      if (active.action === "CHECK_IN") await checkInLiveSession(active.session.id, selfieKey);
      else await checkOutLiveSession(active.session.id, selfieKey);
      toast.success(active.action === "CHECK_IN" ? "Selfie checked in. You can now join the class." : "Session ended and checkout selfie saved.");
      setActive(null);
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Attendance could not be saved"); }
    finally { setSaving(false); }
  };

  if (loading) return <section className="rounded-2xl border bg-white p-5 text-slate-500">Loading live sessions…</section>;

  return <>
    <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-3 text-blue-600"><FaVideo /></span><div><h3 className="text-lg font-bold text-slate-900">Live sessions & selfie attendance</h3><p className="text-sm text-slate-500">Check in with a selfie before joining Google Meet. Take another selfie to end the session.</p></div></div>
      {!sessions.length ? <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No live sessions are scheduled for your enrolled batches yet.</p> : <div className="grid gap-4 lg:grid-cols-2">{sessions.map((session) => {
        const attendance = session.attendance;
        const checkedIn = Boolean(attendance?.check_in_at);
        const checkedOut = Boolean(attendance?.check_out_at);
        const closed = ["COMPLETED", "CANCELLED"].includes(session.status);
        return <article key={session.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-bold text-slate-900">{session.topic || session.course}</h4><p className="mt-1 text-sm text-slate-600">{session.course} · {session.batch}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${checkedOut ? "bg-emerald-50 text-emerald-700" : checkedIn ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700"}`}>{checkedOut ? "ATTENDED" : checkedIn ? "IN SESSION" : session.status}</span></div>
          <p className="mt-3 text-sm text-slate-500">{when(session.starts_at)} – {session.ends_at ? new Date(session.ends_at).toLocaleTimeString([], { timeStyle: "short" }) : ""}</p>
          {checkedIn && <p className="mt-2 text-xs text-slate-500">Check-in: {when(attendance.check_in_at)}{checkedOut ? ` · Check-out: ${when(attendance.check_out_at)}` : ""}</p>}
          <div className="mt-4 flex flex-wrap gap-2">{!checkedIn && !closed && <button onClick={() => { setCameraError(""); setActive({ session, action: "CHECK_IN" }); }} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-white"><FaCamera /> Selfie check in</button>}{checkedIn && !checkedOut && <><a href={session.meet_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white">Join Google Meet <FaExternalLinkAlt /></a><button onClick={() => { setCameraError(""); setActive({ session, action: "CHECK_OUT" }); }} className="inline-flex items-center gap-2 rounded-lg border border-orange-300 px-4 py-2 text-sm font-bold text-orange-700"><FaCamera /> End with selfie</button></>}{checkedOut && attendance.check_in_selfie_url && <a href={attendance.check_in_selfie_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold text-slate-600"><FaCheckCircle /> View check-in selfie</a>}</div>
        </article>;
      })}</div>}
    </section>
    {active && <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-labelledby="selfie-title"><div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-3"><div><h3 id="selfie-title" className="text-xl font-bold">{active.action === "CHECK_IN" ? "Take check-in selfie" : "Take check-out selfie"}</h3><p className="mt-1 text-sm text-slate-500">Keep your face clearly visible in the camera.</p></div><button onClick={() => setActive(null)} disabled={saving} className="rounded-lg px-3 py-1 text-xl text-slate-500" aria-label="Close camera">×</button></div><video ref={videoRef} autoPlay playsInline muted className="mt-4 aspect-video w-full rounded-xl bg-slate-950 object-cover"/><p role="alert" className="mt-2 min-h-5 text-sm text-rose-600">{cameraError}</p><button disabled={saving} onClick={captureAndSubmit} className="mt-2 w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white disabled:opacity-60">{saving ? "Uploading selfie…" : active.action === "CHECK_IN" ? "Capture selfie & check in" : "Capture selfie & check out"}</button></div></div>}
  </>;
};

export default StudentLiveSessionsPanel;

