import axiosAttendanceInstance from "../axiosInstance/axiosAttendanceInstance";

const extractError = (error, fallback) => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const markAttendance = async (payload) => {
  try {
    const res = await axiosAttendanceInstance.post("/mark", payload);
    return res.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to save attendance"));
  }
};

export const getBatchAttendance = async (batchId, date) => {
  try {
    const params = date ? { date } : {};
    const res = await axiosAttendanceInstance.get(`/batches/${batchId}`, { params });
    return res.data.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to load batch attendance"));
  }
};

export const getAttendanceSessions = async (params = {}) => {
  try {
    const res = await axiosAttendanceInstance.get("/sessions", { params });
    return res.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to load attendance sessions"));
  }
};

export const getCollegeAttendance = async (params = {}) => {
  try {
    const res = await axiosAttendanceInstance.get("/college", { params });
    return res.data.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to load college attendance"));
  }
};

export const getMyAttendance = async () => {
  try {
    const res = await axiosAttendanceInstance.get("/my-attendance");
    return res.data.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to load attendance"));
  }
};

export const getStudentAttendanceDetails = async (studentId) => {
  try {
    const res = await axiosAttendanceInstance.get(`/students/${studentId}`);
    return res.data.data;
  } catch (error) {
    throw new Error(extractError(error, "Failed to load student attendance details"));
  }
};

export const getMyLiveSessions = async () => {
  const res = await axiosAttendanceInstance.get("/my-live-sessions");
  return res.data.data;
};

export const scheduleLiveSession = async (payload) => {
  const res = await axiosAttendanceInstance.post("/live-sessions", payload);
  return res.data.data;
};

export const cancelLiveSession = async (sessionId) => (await axiosAttendanceInstance.patch(`/live-sessions/${sessionId}/cancel`)).data.data;

export const createAttendanceSelfieUploadUrl = async (contentType) => {
  const res = await axiosAttendanceInstance.post("/selfie-upload-url", { content_type: contentType });
  return res.data.data;
};

export const checkInLiveSession = async (sessionId, selfieKey) => {
  const res = await axiosAttendanceInstance.post(`/live-sessions/${sessionId}/check-in`, { selfie_key: selfieKey });
  return res.data.data;
};

export const checkOutLiveSession = async (sessionId, selfieKey) => {
  const res = await axiosAttendanceInstance.post(`/live-sessions/${sessionId}/check-out`, { selfie_key: selfieKey });
  return res.data.data;
};

export const uploadAttendanceSelfie = async (file) => {
  const { upload_url: uploadUrl, selfie_key: selfieKey } = await createAttendanceSelfieUploadUrl(file.type);
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error("Could not securely upload the selfie. Please try again.");
  return selfieKey;
};

export const getMyMentorAttendance = async (month) => {
  const res = await axiosAttendanceInstance.get('/mentor/me', { params: { month } });
  return res.data.data;
};

export const recordMentorAttendance = async (action, selfieKey) => {
  const res = await axiosAttendanceInstance.post(`/mentor/${action}`, { selfie_key: selfieKey });
  return res.data.data;
};

export const uploadMentorAttendanceSelfie = async (file) => {
  const res = await axiosAttendanceInstance.post('/mentor/selfie-upload-url', { content_type: file.type });
  const { upload_url: uploadUrl, selfie_key: selfieKey } = res.data.data;
  const upload = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
  if (!upload.ok) throw new Error('Selfie upload failed. Check camera and network, then retry.');
  return selfieKey;
};

export const getMyStudentDailyAttendance = async (month) => {
  const res = await axiosAttendanceInstance.get('/student/daily-me', { params: { month } });
  return res.data.data;
};

export const recordStudentDailyAttendance = async (action, selfieKey) => {
  const res = await axiosAttendanceInstance.post(`/student/daily/${action}`, { selfie_key: selfieKey });
  return res.data.data;
};
