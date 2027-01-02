import MarkAttendancePanel from '../attendance/MarkAttendancePanel';
import MentorSelfAttendancePanel from './MentorSelfAttendancePanel';

const MentorAttendancePanel = ({ courses, batches }) => (
  <div className="space-y-4">
    <MentorSelfAttendancePanel />
    <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
      <h2 className="text-lg font-black text-slate-900">My batch attendance</h2>
      <p className="mt-1 text-sm text-slate-600">Open one of your assigned batches to record or update the class roster. Access is limited to your assigned batches.</p>
    </div>
    <MarkAttendancePanel courses={courses} batches={batches} />
  </div>
);

export default MentorAttendancePanel;
