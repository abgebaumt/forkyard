import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Digest } from "../../core";

type GetInput = { repoId: string; ifChanged?: boolean | null };
const digestGet = vi.fn<(input: GetInput) => Promise<Digest | null>>();
const showDigestDialog = vi.fn<(repoId: string, tabId: string, digest: Digest) => Promise<null>>();

vi.mock("../../core", async (original) => ({
  ...(await original<typeof import("../../core")>()),
  core: { digestGet: (input: GetInput) => digestGet(input), on: () => () => undefined },
}));
vi.mock("./index", () => ({ showDigestDialog: (...args: [string, string, Digest]) => showDigestDialog(...args) }));

const sample = {
  since: "2026-11-19T08:00:00Z",
  refs: [{ name: "origin/main", kind: "remote", newSha: "b".repeat(40), newCommits: 1, commits: [] }],
  newCommits: 1,
  yourFiles: [],
  behind: null,
  prs: null,
  prDataMissing: null,
  isEmpty: false,
} satisfies Digest;

const { qk, queryClient } = await import("../../app/queries");
const { useAppStore } = await import("../../app/store");
const { checkDigestOnOpen, openDigest } = await import("./actions");

let tabId = "t0";
// A fresh tab per test: each tab is checked once.
const withTab = (isActive = true) => queryClient.setQueryData(qk.tabs, [{ id: tabId, kind: "repo", repoId: "r1", isActive }]);

let tabCount = 0;
beforeEach(() => {
  tabId = `t${++tabCount}`;
  digestGet.mockReset();
  showDigestDialog.mockReset();
  showDigestDialog.mockResolvedValue(null);
  queryClient.clear();
});

describe("checkDigestOnOpen", () => {
  it("asks the core for a changed digest and shows the dialog in the repository's tab", async () => {
    withTab();
    digestGet.mockResolvedValue(sample);
    await checkDigestOnOpen("r1");
    expect(digestGet).toHaveBeenCalledWith({ repoId: "r1", ifChanged: true });
    expect(showDigestDialog).toHaveBeenCalledWith("r1", tabId, sample);
  });

  it("waits until an open sign-in prompt is answered", async () => {
    withTab();
    digestGet.mockResolvedValue(sample);
    useAppStore.setState({ credentialQueue: [{ requestId: "c1" } as never] });
    const check = checkDigestOnOpen("r1");
    await vi.waitFor(() => expect(digestGet).toHaveBeenCalled());
    await Promise.resolve();
    expect(showDigestDialog).not.toHaveBeenCalled();
    useAppStore.setState({ credentialQueue: [] });
    await check;
    expect(showDigestDialog).toHaveBeenCalledWith("r1", tabId, sample);
  });

  it("shows nothing when the core has nothing new", async () => {
    withTab();
    digestGet.mockResolvedValue(null);
    await checkDigestOnOpen("r1");
    expect(showDigestDialog).not.toHaveBeenCalled();
  });

  it("does nothing for a repository in a background tab", async () => {
    withTab(false);
    await checkDigestOnOpen("r1");
    expect(digestGet).not.toHaveBeenCalled();
  });

  it("does nothing in a window without a tab for the repository", async () => {
    queryClient.setQueryData(qk.tabs, [{ id: "t2", kind: "repo", repoId: "r2" }]);
    await checkDigestOnOpen("r1");
    expect(digestGet).not.toHaveBeenCalled();
  });

  it("a failing check is silent", async () => {
    withTab();
    digestGet.mockRejectedValue(new Error("network down"));
    await expect(checkDigestOnOpen("r1")).resolves.toBeUndefined();
    expect(showDigestDialog).not.toHaveBeenCalled();
  });

  it("asks once per tab: switching back to it is not opening it", async () => {
    withTab();
    digestGet.mockResolvedValue(null);
    await checkDigestOnOpen("r1");
    await checkDigestOnOpen("r1");
    expect(digestGet).toHaveBeenCalledTimes(1);
  });

  it("the palette command does nothing while the dialog is open", async () => {
    withTab();
    let close: (value: null) => void = () => undefined;
    digestGet.mockResolvedValue(sample);
    showDigestDialog.mockImplementation(() => new Promise((resolve) => (close = resolve)));
    const first = checkDigestOnOpen("r1");
    await vi.waitFor(() => expect(showDigestDialog).toHaveBeenCalledTimes(1));
    await openDigest("r1", tabId);
    expect(digestGet).toHaveBeenCalledTimes(1);
    close(null);
    await first;
  });
});

describe("openDigest", () => {
  it("waits for a running check and asks itself when that one found nothing", async () => {
    withTab();
    let answer: (value: Digest | null) => void = () => undefined;
    digestGet.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const check = checkDigestOnOpen("r1");
    const open = openDigest("r1", tabId);
    answer(null);
    digestGet.mockResolvedValue(sample);
    await Promise.all([check, open]);
    expect(digestGet).toHaveBeenLastCalledWith({ repoId: "r1" });
    expect(showDigestDialog).toHaveBeenCalledWith("r1", tabId, sample);
  });

  it("leaves the dialog to a running check that found news", async () => {
    withTab();
    let answer: (value: Digest | null) => void = () => undefined;
    digestGet.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const check = checkDigestOnOpen("r1");
    const open = openDigest("r1", tabId);
    answer(sample);
    await Promise.all([check, open]);
    expect(digestGet).toHaveBeenCalledTimes(1);
    expect(showDigestDialog).toHaveBeenCalledTimes(1);
  });

  it("asks without ifChanged and shows the digest, also an empty one", async () => {
    digestGet.mockResolvedValue({ ...sample, refs: [], isEmpty: true });
    await openDigest("r1", tabId);
    expect(digestGet).toHaveBeenCalledWith({ repoId: "r1" });
    expect(showDigestDialog).toHaveBeenCalledWith("r1", tabId, expect.objectContaining({ isEmpty: true }));
  });
});
