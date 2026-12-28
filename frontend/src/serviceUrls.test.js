import { describe, expect, it } from "vitest";

import { serviceUrl } from "./serviceUrls";


describe("serviceUrl", () => {
  it("uses the address of the page on any live domain", () => {
    const page = new URL("https://twin.example.me/?year=2025");

    expect(serviceUrl("api", undefined, page)).toBe("https://twin.example.me");
    expect(serviceUrl("titiler", "", page)).toBe("https://twin.example.me/titiler");
    expect(serviceUrl("tiles", "", page)).toBe("https://twin.example.me/tiles");
  });

  it("uses the local ports on a laptop", () => {
    for (const address of ["http://localhost:5173/", "http://127.0.0.1:4173/"]) {
      const page = new URL(address);

      expect(serviceUrl("api", undefined, page)).toBe("http://127.0.0.1:8001");
      expect(serviceUrl("titiler", undefined, page)).toBe("http://127.0.0.1:8000");
      expect(serviceUrl("tiles", undefined, page)).toBe("http://127.0.0.1:7800");
    }
  });

  it("prefers the configured address", () => {
    const page = new URL("https://twin.example.me/");

    expect(serviceUrl("api", "https://api.example.org", page)).toBe(
      "https://api.example.org"
    );
  });
});
