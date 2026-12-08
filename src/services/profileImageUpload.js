import getEnrollUploadUrls from "./courses/get_enroll_upload_urls.courses.service";
import putObjectService from "./putObjectService";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const uploadProfileImage = async (file, inputName = "profileImage") => {
  if (!file) {
    throw new Error("Please select a profile image");
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Use a JPEG, PNG, or WebP image");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("The image must be 5 MB or smaller");
  }

  const uploads = await getEnrollUploadUrls([{
    inputName,
    filename: file.name,
    filetype: file.type,
  }]);
  const upload = uploads[inputName];
  if (!upload?.uploadUrl || !upload.publicUrl) {
    throw new Error("AWS did not return a usable profile image upload URL");
  }

  await putObjectService(upload.uploadUrl, file, file.type);
  return upload.publicUrl;
};

export default uploadProfileImage;
