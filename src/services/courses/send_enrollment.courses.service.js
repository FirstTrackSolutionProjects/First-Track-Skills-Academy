import axiosCourseInstance from '../../axiosInstance/axiosCourseInstance';

/**
 * Submits the enrollment form data (text fields + fileData keys).
 * @param {object} payload - Form fields + fileData (no File objects, only fileKeys)
 * @returns {Promise<any>}
 */
const sendEnrollment = async (payload) => {
    const response = await axiosCourseInstance.post('/enroll', payload);
    return response.data?.data;
};

export default sendEnrollment;
