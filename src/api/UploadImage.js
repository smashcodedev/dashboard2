// const IMGBB_API_KEY = "YOUR_API_KEY_HERE";
const IMGBB_API_KEY = "bb713b02a015153e441d4be53e6f9d64";

export const uploadImage = async (file) => {
  if (!file) throw new Error("No file provided");

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error("Failed to upload image");
  }

  const data = await response.json();
  return data.data.url; // returns direct image link
};
