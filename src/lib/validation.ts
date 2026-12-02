import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128)
  .regex(/[a-zA-Z]/, "Password needs at least one letter.")
  .regex(/[0-9]/, "Password needs at least one number.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be 3–20 characters.")
    .max(20, "Username must be 3–20 characters.")
    .regex(/^[a-z0-9_]+$/, "Username can only have letters, numbers and _."),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  phone: z
    .string()
    .trim()
    .regex(/^(\+94|0)7\d{8}$/, "Enter a Sri Lankan mobile number like 0771234567."),
  password: passwordSchema,
  terms: z.literal("on", { errorMap: () => ({ message: "You must accept the Terms." }) }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password.").max(128),
});

const pkg = (tier: string) =>
  z.object({
    name: z.string().trim().min(2, `${tier}: name is required.`).max(40),
    description: z.string().trim().min(5, `${tier}: describe what's included.`).max(300),
    priceLkr: z.coerce.number().int().min(500, `${tier}: minimum price is Rs. 500.`).max(5_000_000),
    deliveryDays: z.coerce.number().int().min(1).max(90),
    revisions: z.coerce.number().int().min(0).max(20),
  });

export const gigSchema = z.object({
  title: z.string().trim().min(10, "Title must be at least 10 characters.").max(80),
  categoryId: z.string().min(1, "Choose a category."),
  description: z.string().trim().min(50, "Description must be at least 50 characters.").max(5000),
  tags: z.string().max(200).transform((s) =>
    s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 5),
  ),
  serviceArea: z.array(z.string()).max(25),
  basic: pkg("Basic"),
  standard: pkg("Standard").optional(),
  premium: pkg("Premium").optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  headline: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(1500).optional(),
  district: z.string().max(30).optional(),
  languages: z.array(z.string().max(20)).max(5),
  skills: z.string().max(300).transform((s) =>
    s.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 15),
  ),
});

export function firstError(err: z.ZodError) {
  return err.issues[0]?.message ?? "Invalid input.";
}

export function safeVideoUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return `https://www.youtube.com/embed/${u.pathname.slice(1).split("/")[0]}`;
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(shorts|embed)\/([\w-]+)/)?.[2];
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}
