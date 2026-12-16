/* Images from the dashboard are full Cloudinary URLs; the original ones are paths inside /public. */
export const asset = src => (/^https?:\/\//i.test(src) ? src : "/" + String(src).replace(/^\/+/, ""));
