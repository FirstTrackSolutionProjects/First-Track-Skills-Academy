import axiosCourseInstance from '../../axiosInstance/axiosCourseInstance';

/**
 * Requests presigned S3 PUT URLs for file uploads.
 * @param {{ inputName: string, filename: string, filetype: string }[]} files
 * @returns {Promise<{ [inputName: string]: { uploadUrl: string, fileKey: string } }>}
 */
const getEnrollUploadUrls = async (files) => {
    const response = await axiosCourseInstance.post('/enroll/upload-urls', { files });
    return response.data?.data;
};

export default getEnrollUploadUrls;
