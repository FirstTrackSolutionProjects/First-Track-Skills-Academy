const rosterImages = {
  "tejash parekh": "/images/team/tejash-parekh.jpeg",
  "aniket kumar": "/images/team/aniket-kumar.jpg",
};

export const getMentorProfileImage = (user) => {
  const savedImage =
    user?.profile_image_url ||
    user?.profile_image ||
    user?.mentor_profile?.profile_image_url ||
    user?.mentor_profile?.profile_image ||
    "";

  if (savedImage) return savedImage;

  return getMentorRosterPhotoFallback(user);
};

export const getMentorRosterPhotoFallback = (user) => {
  if (user?.role !== "MENTOR" && !user?.mentor_profile) return "";

  const name = [user?.first_name, user?.middle_name, user?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  return rosterImages[name] || "";
};
