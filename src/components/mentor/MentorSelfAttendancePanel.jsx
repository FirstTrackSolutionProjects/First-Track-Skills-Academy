import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCamera, FaCalendarAlt, FaChevronLeft, FaChevronRight, FaClock } from 'react-icons/fa';
import { getMyMentorAttendance, recordMentorAttendance, uploadMentorAttendanceSelfie } from '../../service/attendanceService';

const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const clockTime = (value) => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const MentorSelfAttendancePanel = () => {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateKey(today));
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cameraAction, setCameraAction] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [saving, setSaving] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const todayRecord = records.find((record) => record.attendance_date === dateKey(today));
  const byDate = useMemo(() => new Map(records.map((record) => [record.attendance_date, record])), [records]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try { setRecords(await getMyMentorAttendance(monthKey(month))); }
    catch (error) { toast.error(error.response?.data?.message || error.message || 'Mentor attendance load nahi hui'); }
    finally { setLoading(false); }
  }, [month]);
  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!cameraAction) return undefined;
    let mounted = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera ke liye HTTPS ya localhost par page kholna aur camera permission dena zaroori hai.');
      return undefined;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((stream) => {
        if (!mounted) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCameraError('Camera permission allow karke dobara try karein.'));
    return () => { mounted = false; streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; };
  }, [cameraAction]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video?.videoWidth) { setCameraError('Camera start ho raha hai. Ek pal ruk kar phir try karein.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!blob) { setCameraError('Photo capture nahi hui. Dobara try karein.'); return; }
    setSaving(true);
    try {
      const selfieKey = await uploadMentorAttendanceSelfie(new File([blob], 'mentor-attendance.jpg', { type: 'image/jpeg' }));
      await recordMentorAttendance(cameraAction, selfieKey);
      toast.success(cameraAction === 'check-in' ? 'Clock in ho gaya.' : 'Clock out ho gaya.');
      setCameraAction(null);
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Attendance save nahi hui'); }
    finally { setSaving(false); }
  };

  const firstDayOffset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const monthDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarCells = [...Array(firstDayOffset).fill(null), ...Array.from({ length: monthDays }, (_, index) => index + 1)];
  const checkedIn = Boolean(todayRecord?.check_in_at);
  const checkedOut = Boolean(todayRecord?.check_out_at);
  const viewingCurrentMonth = monthKey(month) === monthKey(today);
  const selectedRecord = byDate.get(selectedDate);
  const workedMs = selectedRecord?.check_in_at && selectedRecord?.check_out_at
    ? Math.max(0, new Date(selectedRecord.check_out_at) - new Date(selectedRecord.check_in_at))
    : null;
  const workedDuration = workedMs === null ? 'In progress / not recorded' : `${Math.floor(workedMs / 3600000)}h ${Math.floor((workedMs % 3600000) / 60000)}m`;

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-orange-100 p-3 text-orange-600"><FaClock /></span><div><h2 className="text-lg font-black text-slate-900">My work attendance</h2><p className="text-sm text-slate-500">Camera selfie ke saath apna daily clock in / clock out record karein.</p></div></div>
      <div className="flex flex-wrap gap-2">
        {!viewingCurrentMonth && <button onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700">Return to current month</button>}
        {viewingCurrentMonth && !checkedIn && <button onClick={() => { setCameraError(''); setCameraAction('check-in'); }} className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"><FaCamera className="mr-2 inline" />Clock in</button>}
        {viewingCurrentMonth && checkedIn && !checkedOut && <button onClick={() => { setCameraError(''); setCameraAction('check-out'); }} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"><FaCamera className="mr-2 inline" />Clock out</button>}
        {viewingCurrentMonth && checkedOut && <span className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">Today complete</span>}
      </div>
    </header>
    <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[0.85fr_1.15fr]">
      <div className="rounded-2xl bg-slate-50 p-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Today · {today.toLocaleDateString([], { dateStyle: 'medium' })}</p><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">Clock in</p><p className="mt-1 text-xl font-black text-slate-900">{clockTime(todayRecord?.check_in_at)}</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">Clock out</p><p className="mt-1 text-xl font-black text-slate-900">{clockTime(todayRecord?.check_out_at)}</p></div></div><p className="mt-4 text-sm text-slate-600">{checkedOut ? 'Aaj ka attendance complete hai.' : checkedIn ? 'Clock in recorded hai. Din ke end par clock out karein.' : 'Abhi aaj ka clock in record nahi hua.'}</p></div>
      <div className="rounded-2xl border border-slate-200 p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><h3 className="flex items-center gap-2 font-bold text-slate-900"><FaCalendarAlt className="text-orange-500" />Attendance calendar</h3><div className="flex items-center gap-2"><button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg border p-2 text-slate-600"><FaChevronLeft /></button><span className="min-w-32 text-center text-sm font-bold">{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</span><button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg border p-2 text-slate-600"><FaChevronRight /></button></div></div><div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <div key={day} className="py-2">{day}</div>)}</div><div className="grid grid-cols-7 gap-1">{calendarCells.map((day, index) => { if (!day) return <div key={`empty-${index}`} />; const key = dateKey(new Date(month.getFullYear(), month.getMonth(), day)); const record = byDate.get(key); const isToday = key === dateKey(today); return <div key={key} title={record ? `In ${clockTime(record.check_in_at)} · Out ${clockTime(record.check_out_at)}` : 'No attendance'} className={`relative flex aspect-square items-center justify-center rounded-lg text-sm ${isToday ? 'ring-2 ring-orange-400' : ''} ${record?.check_out_at ? 'bg-emerald-100 font-bold text-emerald-800' : record?.check_in_at ? 'bg-amber-100 font-bold text-amber-800' : 'bg-slate-50 text-slate-500'}`}>{day}{record && <span className={`absolute bottom-1 h-1 w-1 rounded-full ${record.check_out_at ? 'bg-emerald-500' : 'bg-amber-500'}`} />}</div>; })}</div><div className="mt-3 flex gap-4 text-xs text-slate-500"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />Clocked in</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Clocked out</span>{loading && <span className="ml-auto">Loading…</span>}</div></div>
    </div>
    {cameraAction && <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/75 p-4" role="dialog" aria-modal="true" aria-labelledby="mentor-camera-title"><div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><h3 id="mentor-camera-title" className="text-xl font-bold">Camera {cameraAction === 'check-in' ? 'clock in' : 'clock out'}</h3><p className="mt-1 text-sm text-slate-500">Face ko frame mein rakhein, phir selfie confirm karein.</p></div><button aria-label="Close camera" disabled={saving} onClick={() => setCameraAction(null)} className="px-2 text-2xl text-slate-500">×</button></div><video ref={videoRef} autoPlay playsInline muted className="mt-4 aspect-video w-full rounded-xl bg-slate-950 object-cover" /><p role="alert" className="mt-2 min-h-5 text-sm text-rose-600">{cameraError}</p><button disabled={saving} onClick={capture} className="mt-2 w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white disabled:opacity-60">{saving ? 'Saving selfie…' : `Capture selfie & clock ${cameraAction === 'check-in' ? 'in' : 'out'}`}</button></div></div>}
  </section>;
};

export default MentorSelfAttendancePanel;
