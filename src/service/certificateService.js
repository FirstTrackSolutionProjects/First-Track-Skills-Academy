import axiosAdminInstance from "../axiosInstance/axiosAdminInstance";
import axiosEnrollmentInstance from "../axiosInstance/axiosEnrollmentInstance";

export const getCourseCertificates = async () => {
  const { data } = await axiosAdminInstance.get("/certificates");
  return (data.data || []).map((row) => {
    const startDate = row.certificate?.start_date || row.batch_start_date || String(row.joined_at || "").slice(0, 10);
    let endDate = row.certificate?.end_date || row.batch_end_date || "";
    if (!endDate && startDate && Number(row.duration_weeks) > 0) {
      const end = new Date(`${startDate}T00:00:00`);
      end.setDate(end.getDate() + Number(row.duration_weeks) * 7);
      endDate = end.toISOString().slice(0, 10);
    }
    return {
      ...row,
      id: row.id ?? row.enrollment_id,
      certificate_id: row.certificate_id ?? row.certificate?.id ?? null,
      start_date: startDate,
      end_date: endDate,
      student: { id: row.student_id, name: row.student_name, first_name: row.student?.first_name, middle_name: row.student?.middle_name, last_name: row.student?.last_name, email: row.email },
      course: { id: row.course_id, course_name: row.course_title },
    };
  });
};
export const getManualCertificateOptions = async () => (await axiosAdminInstance.get("/certificates/options")).data.data;
export const publishManualCertificate = async (input) => (await axiosAdminInstance.post("/certificates/manual", input)).data.data;
export const getMyCertificates = async () => (await axiosEnrollmentInstance.get("/my-certificates")).data.data;
export const markCourseCompleted = async (enrollmentId) => (await axiosAdminInstance.patch(`/certificates/${enrollmentId}/complete`)).data.data;
export const publishCourseCertificate = async (enrollmentId, dates) => (await axiosAdminInstance.post(`/certificates/${enrollmentId}/publish`, dates)).data.data;
export const emailCourseCertificate = async (certificateId, pdfBase64) => (await axiosAdminInstance.post(`/certificates/${certificateId}/email`, { pdfBase64 })).data;
