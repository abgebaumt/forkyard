/** "What's new": the palette command and the check when a repository is opened. */
import { core, type Id, type Tab } from "../../core";
import { qk, queryClient } from "../../app/queries";
import { runAction } from "../../app/run";
import { useAppStore } from "../../app/store";
import { t } from "../../i18n";
import { showDigestDialog } from "./index";

/** Repositories with a dialog open or a palette request in flight: a second check or command meanwhile asks nothing. */
const busy = new Set<Id>();
/** Tabs of this window already checked: switching back to one is not opening it. */
const opened = new Set<Id>();
/** Checks still asking the core: resolves with whether the check found news (it then shows them itself). */
const checking = new Map<Id, Promise<boolean>>();

/** Resolves once no sign-in or host prompt is open: that one lives outside the dialog queue, and a dialog opened over it would take its focus. */
function credentialsAnswered(): Promise<void> {
  return new Promise((resolve) => {
    if (!useAppStore.getState().credentialQueue.length) return resolve();
    const stop = useAppStore.subscribe((state) => {
      if (state.credentialQueue.length) return;
      stop();
      resolve();
    });
  });
}

/**
 * When a repository's tab becomes active for the first time in this window: the dialog opens, at most once a
 * day, when the remote refs changed since the last one and the last 24 hours hold news.
 */
export async function checkDigestOnOpen(repoId: Id): Promise<void> {
  // Only for the repository in front: a dialog about a background tab would name nothing the user sees.
  const tab = (queryClient.getQueryData<Tab[]>(qk.tabs) ?? []).find((tab) => tab.repoId === repoId && tab.isActive);
  if (!tab || opened.has(tab.id)) return;
  opened.add(tab.id);
  if (busy.has(repoId) || checking.has(repoId)) return;
  const asking = core.digestGet({ repoId, ifChanged: true }).then(
    (digest) => {
      checking.delete(repoId);
      if (digest) busy.add(repoId);
      return digest;
    },
    (error) => {
      checking.delete(repoId);
      // A background check: the user asked for nothing, the palette command still shows errors.
      console.debug("What's new: check on open failed", error);
      return null;
    },
  );
  checking.set(
    repoId,
    asking.then((digest) => digest !== null),
  );
  const digest = await asking;
  if (!digest) return;
  try {
    await credentialsAnswered();
    await showDigestDialog(repoId, tab.id, digest);
  } catch (error) {
    console.debug("What's new: check on open failed", error);
  } finally {
    busy.delete(repoId);
  }
}

/** From the palette: always opens, with the empty state when the last 24 hours hold nothing. */
export async function openDigest(repoId: Id, tabId: Id): Promise<void> {
  // A check is still asking: wait for it; with news it opens the dialog itself.
  const pending = checking.get(repoId);
  if (pending && (await pending)) return;
  if (busy.has(repoId)) return;
  busy.add(repoId);
  try {
    const result = await runAction(t("commands.repo.digest.title"), () => core.digestGet({ repoId }));
    if (result.ok && result.value) await showDigestDialog(repoId, tabId, result.value);
  } finally {
    busy.delete(repoId);
  }
}
