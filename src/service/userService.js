import axiosUserInstance from '../axiosInstance/axiosUserInstance';
import axiosAdminInstance from '../axiosInstance/axiosAdminInstance';

export const createStudent = async (payload) => {
  const response = await axiosUserInstance.post('/', payload);
  return response.data.data;
};

export const updateStudentResume = async (resume) => {
  const response = await axiosUserInstance.patch('/me/resume', { resume });
  return response.data;
};

export const updateMyStudentProfile = async (payload) => {
  const response = await axiosUserInstance.patch('/me/profile', payload);
  return response.data.data;
};

export const getMyStudentProfile = async () => {
  const response = await axiosUserInstance.get('/me/profile');
  return response.data.data;
};

export const getMyReferralSummary = async () => {
  const response = await axiosUserInstance.get('/me/referrals');
  return response.data.data;
};

export const validateReferralCode = async (code) => {
  const response = await axiosUserInstance.get(`/referrals/validate/${encodeURIComponent(code)}`);
  return response.data.data;
};

export const requestReferralWithdrawal = async (payload) => {
  const response = await axiosUserInstance.post('/me/referrals/withdrawals', payload);
  return response.data.data;
};

export const getUsers = async (_token, params = {}) => {
  const filteredParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null)
  );

  const response = await axiosUserInstance.get('/', {
    params: filteredParams,
  });
  return response.data.data;
};

export const updateUserStatus = async (userId, payload) => {
  const response = await axiosUserInstance.patch(`/${userId}/status`, payload);
  return response.data;
};

export const updateUserProfile = async (userId, payload) => {
  const response = await axiosUserInstance.patch(`/admin/${userId}/profile`, payload);
  return response.data;
};

export const updateStudentProfileByAdmin = async (userId, payload) => {
  const response = await axiosUserInstance.patch(`/admin/${userId}/profile`, payload);
  return response.data;
};

export const getStudentEmiPlansByAdmin = async (userId) => {
  const response = await axiosAdminInstance.get(`/students/${userId}/emi-plans`);
  return response.data.data;
};

export const createStudentEmiPlanByAdmin = async (userId, payload) => {
  const response = await axiosAdminInstance.post(`/students/${userId}/emi-plans`, payload);
  return response.data.data;
};

export const softDeleteUser = async (userId) => {
  const response = await axiosUserInstance.delete(`/${userId}`);
  return response.data;
};
