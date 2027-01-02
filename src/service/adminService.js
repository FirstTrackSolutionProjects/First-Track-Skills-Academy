import axiosAdminInstance from '../axiosInstance/axiosAdminInstance';

export const createAdmin = async (payload) => {
  const response = await axiosAdminInstance.post('/', payload);
  return response.data.data;
};

export const getAdminDashboardStats = async () => {
  const response = await axiosAdminInstance.get('/dashboard/stats');
  return response.data.data;
};

export const getReferralWithdrawals = async () => {
  const response = await axiosAdminInstance.get('/referral-withdrawals');
  return response.data.data;
};

export const reviewReferralWithdrawal = async (id, payload) => {
  const response = await axiosAdminInstance.patch(`/referral-withdrawals/${id}`, payload);
  return response.data.data;
};

export const getOperationsOverview = async () => (await axiosAdminInstance.get('/operations/overview')).data.data;
export const getAdminAuditLogs = async (params = {}) => (await axiosAdminInstance.get('/audit-logs', { params })).data.data;
export const getDeletedRecords = async () => (await axiosAdminInstance.get('/operations/deleted-records')).data.data;
export const permanentlyDeleteRecord = async (type, id) => (await axiosAdminInstance.delete(`/operations/deleted-records/${type}/${id}`)).data;
export const retryFailedNotifications = async () => (await axiosAdminInstance.post('/notifications/retry-failed')).data.data;
