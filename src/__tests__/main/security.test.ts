import {
  getSafeExternalUrl,
  getTrustedRendererUrl,
  isTrustedRendererUrl,
} from "../../main/security";

describe("renderer document trust", () => {
  const globals = globalThis as unknown as Record<string, unknown>;
  const originalDevUrl = globals.MAIN_WINDOW_VITE_DEV_SERVER_URL;
  const originalName = globals.MAIN_WINDOW_VITE_NAME;

  beforeEach(() => {
    globals.MAIN_WINDOW_VITE_DEV_SERVER_URL = undefined;
    globals.MAIN_WINDOW_VITE_NAME = "main_window";
  });

  afterAll(() => {
    globals.MAIN_WINDOW_VITE_DEV_SERVER_URL = originalDevUrl;
    globals.MAIN_WINDOW_VITE_NAME = originalName;
  });

  it("trusts only the packaged renderer file and its fragment links", () => {
    const trusted = getTrustedRendererUrl();
    expect(trusted).toMatch(/\/renderer\/main_window\/index\.html$/);
    expect(isTrustedRendererUrl(trusted)).toBe(true);
    expect(isTrustedRendererUrl(`${trusted}#answer`)).toBe(true);
    expect(
      isTrustedRendererUrl(trusted.replace("index.html", "other.html")),
    ).toBe(false);
    expect(isTrustedRendererUrl(`${trusted}?source=untrusted`)).toBe(false);
    expect(isTrustedRendererUrl("file:///tmp/index.html")).toBe(false);
    expect(isTrustedRendererUrl("https://example.com/")).toBe(false);
  });

  it("uses the exact configured development document without trusting the whole origin", () => {
    globals.MAIN_WINDOW_VITE_DEV_SERVER_URL = "http://localhost:5173/";
    expect(isTrustedRendererUrl("http://localhost:5173/#answer")).toBe(true);
    for (const url of [
      "http://localhost:5173/other.html",
      "http://localhost:5174/",
      "http://localhost:5173.evil.test/",
      "http://localhost:5173@evil.test/",
      "file:///tmp/index.html",
      "not a URL",
    ]) {
      expect(isTrustedRendererUrl(url)).toBe(false);
    }
  });
});

describe("external links", () => {
  it.each(["https://example.com/docs", "http://example.com/docs"])(
    "allows a web link: %s",
    (url) => {
      expect(getSafeExternalUrl(url)).toBe(url);
    },
  );

  it.each([
    "file:///Applications/Calculator.app",
    "javascript:alert(1)",
    "data:text/html,hello",
    "mailto:user@example.com",
    "custom-protocol:launch",
    "https://user:password@example.com/",
    "not a URL",
  ])("rejects unsafe links: %s", (url) => {
    expect(getSafeExternalUrl(url)).toBeNull();
  });
});
