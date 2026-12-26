import axiosUserInstance from '../axiosInstance/axiosUserInstance';
import axiosAdminInstance from '../axiosInstance/axiosAdminInstance';

export const getMyLeaveRequests = async () => (await axiosUserInstance.get('/me/leave-requests')).data.data;
export const createLeaveRequest = async (payload) => (await axiosUserInstance.post('/me/leave-requests', payload)).data.data;
export const cancelLeaveRequest = async (id) => (await axiosUserInstance.patch(`/me/leave-requests/${id}/cancel`)).data;
export const getStudentLeaveRequests = async (status = 'ALL') => (await axiosAdminInstance.get('/student-leave-requests', { params: { status } })).data.data;
export const reviewStudentLeaveRequest = async (id, payload) => (await axiosAdminInstance.patch(`/student-leave-requests/${id}`, payload)).data.data;
