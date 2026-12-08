export const DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle", "Matara",
  "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
  "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
  "Monaragala", "Ratnapura", "Kegalle",
] as const;

export const LANGUAGES = ["Sinhala", "Tamil", "English"] as const;

export const CATEGORIES = [
  { slug: "graphic-design", name: "Graphic Design", nameSi: "ග්‍රැෆික් නිර්මාණ", icon: "🎨" },
  { slug: "logo-branding", name: "Logo & Branding", nameSi: "ලාංඡන සහ බ්‍රෑන්ඩිං", icon: "✒️" },
  { slug: "social-media-design", name: "Social Media Design", nameSi: "සමාජ මාධ්‍ය නිර්මාණ", icon: "📱" },
  { slug: "video-editing", name: "Video Editing", nameSi: "වීඩියෝ සංස්කරණය", icon: "🎬" },
  { slug: "photography", name: "Photography", nameSi: "ඡායාරූපකරණය", icon: "📷" },
  { slug: "wedding-photography", name: "Wedding Photography", nameSi: "මංගල ඡායාරූප", icon: "💍" },
  { slug: "photo-editing", name: "Photo Editing & Retouching", nameSi: "ඡායාරූප සංස්කරණය", icon: "🖌️" },
  { slug: "motion-graphics", name: "Motion Graphics", nameSi: "චලන ග්‍රැෆික්ස්", icon: "✨" },
] as const;

export const SESSION_COOKIE = "lg_session";
export const SESSION_DAYS = 30;
// Vercel rejects request bodies over 4.5 MB, so uploads are smaller there.
export const ON_VERCEL = Boolean(process.env.VERCEL);
export const MAX_UPLOAD_MB = ON_VERCEL ? 4 : 8;
export const MAX_FILE_MB = ON_VERCEL ? 4 : 25;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const AUTO_COMPLETE_DAYS = 3;
