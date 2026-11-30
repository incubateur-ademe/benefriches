import { afterEach, describe, expect, it, vi } from "vitest";

// `devPagesByPath` is computed when the module loads, so each test sets the build mode first
// and then loads a fresh copy of the module.
const loadDevPagesInMode = async (isDevBuild: boolean) => {
  vi.stubEnv("DEV", isDevBuild);
  vi.resetModules();
  const { devPagesByPath } = await import("./devPages");
  return devPagesByPath;
};

describe("dev pages", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("registers the tiles comparison page in a dev build", async () => {
    const devPagesByPath = await loadDevPagesInMode(true);

    expect(Object.keys(devPagesByPath)).toEqual(["/dev/comparaison-tuiles"]);
  });

  it("registers no dev page in a production build", async () => {
    const devPagesByPath = await loadDevPagesInMode(false);

    expect(Object.keys(devPagesByPath)).toEqual([]);
  });
});
