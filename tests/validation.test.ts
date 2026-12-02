import { describe, expect, it } from "vitest";
import { registerSchema, safeVideoUrl } from "@/lib/validation";

describe("safeVideoUrl", () => {
  it("converts YouTube and Vimeo links to embed URLs", () => {
    expect(safeVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
    expect(safeVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
    expect(safeVideoUrl("https://youtube.com/shorts/abcDEF12345")).toBe("https://www.youtube.com/embed/abcDEF12345");
    expect(safeVideoUrl("https://vimeo.com/123456")).toBe("https://player.vimeo.com/video/123456");
  });
  it("rejects anything else", () => {
    expect(safeVideoUrl("javascript:alert(1)")).toBeNull();
    expect(safeVideoUrl("http://youtu.be/abc")).toBeNull();
    expect(safeVideoUrl("https://evil.com/watch?v=abc")).toBeNull();
    expect(safeVideoUrl("https://www.youtube.com/watch?v=<script>")).toBeNull();
  });
});

describe("registerSchema", () => {
  const ok = { name: "Kasun Perera", username: "Kasun_P", email: "K@x.lk", phone: "0771234567", password: "abcd1234", terms: "on" };
  it("normalises username and email", () => {
    const r = registerSchema.parse(ok);
    expect(r.username).toBe("kasun_p");
    expect(r.email).toBe("k@x.lk");
  });
  it("rejects weak passwords and non-SL phones", () => {
    expect(registerSchema.safeParse({ ...ok, password: "password" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, phone: "12345" }).success).toBe(false);
  });
});
