/**
 * All commands the UI can call in the core.
 *
 * Rules of the contract:
 * - Method `repoOpen` is called `repo_open` as a Tauri command (camelCase → snake_case).
 * - Every method takes at most one object. Its keys are the parameters of the
 *   Tauri command (`repoId` arrives in Rust as `repo_id`).
 * - Errors always arrive as `CoreError` (see types.ts).
 * - Long network actions get a `jobId` from the caller. `job:progress` and `job:done`
 *   run under this ID, and `jobCancel` cancels them. The promise resolves with the
 *   result when the job is done.
 * - Write actions additionally report their consequences as `repo:changed`.
 *
 * The UI never calls Git directly and never builds command lines.
 */
import type {
  AiAskTrigger,
  AiCommitMessage,
  AiDigest,
  AiDetection,
  AiFeature,
  AiInput,
  AiModelList,
  AiPreview,
  AiPushReview,
  AiStackSplit,
  AiPrDescription,
  AiReviewFix,
  AiProviderKind,
  AiStatus,
  AiUsageSummary,
  ArchaeologyAnswer,
  BranchCleanupList,
  BranchCleanupTarget,
  Digest,
  Agent,
  AgentCleanupPreview,
  AgentSuggestion,
  AgentTemplateInfo,
  AgentTestResult,
  ChangelogInsertResult,
  ReleaseNotes,
  ReleaseNotesRange,
  CliStatus,
  AgentReview,
  AgentReviewSource,
  CrashReportSummary,
  ActivityPage,
  ActivityScope,
  AppInfo,
  StartupReport,
  BisectStatus,
  BisectScript,
  BisectScriptRequest,
  BisectAutopilot,
  BisectVerdict,
  BlameLine,
  CloneOptions,
  CollisionPreview,
  CollisionReport,
  CommitDetails,
  CommitDraft,
  CommitResult,
  CommitSummary,
  ComposeKeep,
  ComposePlan,
  ComposeProposal,
  ComposeResult,
  ComposeState,
  CommitSearchFilters,
  ConflictBlockRange,
  ConflictFile,
  ConflictIntent,
  ConflictPreview,
  CoreEvents,
  CustomCommandContext,
  CustomCommandDef,
  CustomCommandList,
  CustomCommandResult,
  DiffSource,
  ExternalTarget,
  FetchResult,
  FileContent,
  FileDiff,
  FileHistoryEntry,
  LineHistoryStep,
  LineArchaeology,
  GitflowFinishOptions,
  GitflowKind,
  GitflowPrefixes,
  GitflowStatus,
  GraphPage,
  HostAccount,
  HostComment,
  HostKind,
  HostRelease,
  HostRepoInfo,
  HosterAccount,
  Id,
  InitOptions,
  InitTemplates,
  IssueDetails,
  IssuePage,
  IssueSummary,
  IssueState,
  LaunchRequest,
  LfsStatus,
  LfsLockList,
  LfsLockOutcome,
  CleanupLfsEstimate,
  CleanupOptions,
  CleanupPreview,
  CleanupResult,
  MergeMode,
  OpResult,
  OpenedRepo,
  RepoTrust,
  PatchSelection,
  RangeApplyTarget,
  PatchText,
  PlanPreview,
  PlanRunResult,
  PlanStep,
  PrDetails,
  PreviewOp,
  PrListState,
  PrMergeMethod,
  PrPage,
  PrSummary,
  Profile,
  ProfileRef,
  PullMode,
  PushExtra,
  PushResult,
  RebasePlan,
  RebasePlanRow,
  ReviewReply,
  ReviewDraft,
  PrReviewDrafts,
  NewReviewComment,
  ReviewSubmitResult,
  ReviewVote,
  ReviewFixApplied,
  ReviewFixInput,
  ReviewThread,
  ReflogPage,
  Ref,
  RefsSnapshot,
  Remote,
  Repo,
  LinkRules,
  RepoSettings,
  RepoStats,
  RepoViewState,
  ResetMode,
  Settings,
  Sha,
  SigningFormat,
  SigningStatus,
  SshKey,
  Stash,
  StatsRange,
  StackCut,
  StackCheckResult,
  StackPlan,
  StackPrOutcome,
  StackPrPart,
  StackStatus,
  StashSelection,
  Status,
  Submodule,
  Tab,
  UndoState,
  UpdateInfo,
  WindowInfo,
  WindowLayout,
  Worktree,
  ScreenPoint,
  StripReport,
  AiSemanticIndexUpdate,
  AiSemanticResult,
  AiSemanticStatus,
} from "./types";

type R = { repoId: Id };

export interface CoreCommands {
  // --- App -----------------------------------------------------------------
  appInfo(): Promise<AppInfo>;
  /** Whether the operating system's keychain is reachable (checked once per run; not part of `appInfo`, so the start never waits for it). */
  appKeyringAvailable(): Promise<boolean>;
  /** Looks for Git again ("Check again") and returns the new state; a Git installed later counts without a restart. */
  appRecheckGit(): Promise<AppInfo>;
  /**
   * Asks GitHub for the newest stable release (`/repos/abgebaumt/forkyard/releases/latest`, only
   * the app version in the user agent). `manual: false`: only while `checkForUpdates` is on and at
   * most once a day (also across restarts) – otherwise the remembered result. `manual: true` always
   * asks. Errors: `host_rate_limited` (403/429), `offline`/`timeout`, `not_allowed` (release page not
   * under github.com/abgebaumt/forkyard), `unknown`. No release yet (404) is "up to date".
   */
  updateCheck(input: { manual: boolean }): Promise<UpdateInfo>;
  /** The notice for `version` was seen (`skip: false`, no second toast) or the version is skipped (`skip: true`, no notice at all). */
  updateDismiss(input: { version: string; skip: boolean }): Promise<UpdateInfo>;
  /** Downloads and verifies the update for `version` (the one `updateCheck` reported); progress arrives for `jobId`. Installing is a separate click. */
  updateDownload(input: { jobId: string; version: string }): Promise<void>;
  /** Installs the downloaded update and restarts the app; only after `updateDownload`. */
  updateInstall(): Promise<void>;
  /** The version whose "What's new" to show now – exactly once per version, null on a new installation, the same version or a downgrade. */
  updateWhatsNew(): Promise<string | null>;
  /**
   * The request the app was started with (start argument or `forkyard://` link) –
   * exactly once, null afterwards. Call it at startup (after subscribing to `app:open_request`):
   * only then does the core send further requests as events.
   */
  appLaunchRequest(): Promise<LaunchRequest | null>;
  /**
   * Reports whether closing the window would lose something (unsaved text, running
   * action). Only then does the window hold and send `app:close_requested`. Every call also
   * counts as a sign of life in response to such a request.
   */
  appCloseGuard(input: { active: boolean }): Promise<void>;
  /** How many other windows report something to lose (`appCloseGuard`); asked once before quitting. */
  appLossesElsewhere(): Promise<number>;
  /**
   * The UI's startup milestones (once per run, later calls are ignored): logged as one
   * `Startup (UI): …` line, with the slowest core calls of the start.
   */
  appStartupReport(input: { report: StartupReport }): Promise<void>;
  /** Quits the app: cancels running actions (cleans up a half-finished clone) and closes all windows. */
  appQuit(): Promise<void>;

  // --- Repositories and tabs ----------------------------------------------------
  /** Checks the folder, registers it and opens a tab (or activates the existing one). */
  /**
   * If only another profile lists the repository, `repo_other_profile` comes back (the profiles
   * are named by `repoProfiles`); with `addToProfile: true` it is also listed in the active profile and opened.
   */
  repoOpen(input: { path: string; addToProfile?: boolean }): Promise<OpenedRepo>;
  /**
   * State of trust and what the check finds in the repository: entries of its configuration
   * and hooks that Git would run without a prompt. Only reads; runs none of it.
   */
  repoTrustGet(input: R): Promise<RepoTrust>;
  /**
   * The user agrees (`trusted: true`) or withdraws the agreement. Only with the agreement
   * does the core work in a repository that brings its own commands.
   */
  repoTrustSet(input: R & { trusted: boolean }): Promise<RepoTrust>;
  repoList(): Promise<Repo[]>;
  /** The profiles other than the active one that list the repository at `path`. Unknown folder: empty list. */
  repoProfiles(input: { path: string }): Promise<ProfileRef[]>;
  repoUpdate(input: R & { alias?: string | null; isFavorite?: boolean; groupName?: string | null; color?: number | null }): Promise<Repo>;
  /** Removes the entry from the list and closes its tabs. Deletes nothing on disk. */
  repoForget(input: R): Promise<void>;
  /** Clones into `parentPath/name`. Progress via `job:progress`. */
  repoClone(input: { jobId: string; url: string; parentPath: string; name: string; options: CloneOptions }): Promise<OpenedRepo>;
  repoInit(input: { options: InitOptions }): Promise<OpenedRepo>;
  initTemplates(): Promise<InitTemplates>;
  /** README.md in the root directory for the preview in the repository manager; null if there is none. */
  repoReadme(input: R): Promise<string | null>;

  tabsList(): Promise<Tab[]>;
  /** Opens a repository manager tab (repoId null) or a repo tab. */
  tabOpen(input: { repoId: Id | null }): Promise<Tab[]>;
  tabClose(input: { tabId: Id }): Promise<Tab[]>;
  tabMove(input: { tabId: Id; position: number }): Promise<Tab[]>;
  tabActivate(input: { tabId: Id }): Promise<Tab[]>;

  // --- Windows ---------------------------------------------------------------
  /** Windows of the active profile in their order. */
  windowList(): Promise<WindowInfo[]>;
  /** Opens a further window with a repository manager tab; returns its label. */
  windowNew(): Promise<string>;
  /**
   * Closing the calling window is confirmed: stops the jobs it started and closes it. As the only
   * window it quits the app (cancels all running actions).
   */
  windowClose(): Promise<void>;
  /** All windows for a drop decision: strips and tab middles in screen coordinates, ranked by focus. */
  windowLayout(): Promise<WindowLayout>;
  /** Where the calling window's tab strip is (client coordinates); `null` forgets it. */
  windowStripReport(input: { strip: StripReport | null }): Promise<void>;
  /** Moves a tab of the calling window into `window` at `position`; returns the caller's tabs. */
  tabMoveToWindow(input: { tabId: Id; window: string; position: number }): Promise<Tab[]>;
  /** Tears a tab out into a new window at `at` (screen, logical; null: next to this window); returns its label. */
  tabMoveToNewWindow(input: { tabId: Id; at: ScreenPoint | null }): Promise<string>;
  /**
   * Keeps a tab's view state (JSON, at most 4 MB) for the window it moves to. `terminalIds`: the running
   * terminals that move along; the move makes the target window their owner (they end with their owner).
   */
  tabHandoffPut(input: { tabId: Id; handoff: string; terminalIds: Id[] }): Promise<void>;
  /** The view state left for this tab, once; null when there is none. */
  tabHandoffTake(input: { tabId: Id }): Promise<string | null>;

  // --- Graph, refs, search ---------------------------------------------------
  /** First page with `cursor: null`. Contains the WIP row at the top if there are changes, and stash rows. */
  graphPage(input: R & { cursor: string | null; limit: number }): Promise<GraphPage>;
  refsList(input: R): Promise<RefsSnapshot>;
  commitDetails(input: R & { source: DiffSource }): Promise<CommitDetails>;
  /**
   * Searches message, SHA and author across the whole history. A new search cancels the one
   * still running with the same `searchId` in the same repository (that one ends with `cancelled`);
   * searches with different IDs (e.g. "palette", "searchbar") run side by side.
   * Without `searchId` all callers share a common one.
   */
  /** `filters` narrow the search (code, time window, paths); with filters a SHA prefix is not searched as such. */
  commitSearch(
    input: R & { query: string; limit: number; searchId?: string | null; filters?: CommitSearchFilters | null },
  ): Promise<CommitSummary[]>;
  /** All files of a commit (`sha: null` = working directory), optionally filtered. */
  treeList(input: R & { sha: Sha | null; filter: string | null }): Promise<string[]>;
  viewStateGet(input: R): Promise<RepoViewState>;
  viewStateSet(input: R & { patch: Partial<RepoViewState> }): Promise<RepoViewState>;
  /**
   * Reflog of HEAD (`refName` null) or a branch (`refs/heads/…`, `refs/remotes/…`), newest first.
   * First page with `cursor: null`; entries added between two pages do not shift the next one.
   * Entries whose commit Git has removed come with `exists: false`. Errors: `not_allowed` (other
   * ref), `not_found` (branch gone), `stale_state` (the cursor no longer fits: reload).
   */
  reflogList(input: R & { refName?: string | null; cursor?: string | null; limit: number }): Promise<ReflogPage>;

  // --- Working directory, staging, committing -------------------------------------
  statusGet(input: R): Promise<Status>;
  /**
   * `encoding` sets the encoding of both sides for this one call (name as in
   * `FileContent.encoding`); if omitted or null it is guessed per side. Unknown: `not_allowed`.
   */
  diffFile(
    input: R & { path: string; source: DiffSource; force?: boolean; ignoreWhitespace?: boolean; encoding?: string | null },
  ): Promise<FileDiff>;
  /** `paths: null` means all. */
  stagePaths(input: R & { paths: string[] | null }): Promise<Status>;
  unstagePaths(input: R & { paths: string[] | null }): Promise<Status>;
  /** Selection from the `unstaged` diff into the index. */
  stagePatch(input: R & { selection: PatchSelection }): Promise<Status>;
  /** Take the selection from the `staged` diff back out of the index. */
  unstagePatch(input: R & { selection: PatchSelection }): Promise<Status>;
  /** Discard the selection from the `unstaged` diff in the working directory. Reversible via undo. */
  discardPatch(input: R & { selection: PatchSelection }): Promise<Status>;
  /**
   * Takes selected hunks or lines of the diff `from..to` (refs or SHAs; `from` may be the empty tree)
   * into the working directory, the index or both. `selections[].expect` is `TextDiff.rangeToken` of
   * that file's range diff. A conflict with own changes → `conflict` naming the files, nothing changes;
   * a selected file that changed in the range → `stale_state`. One undo entry (`range_apply`).
   */
  rangeApply(input: R & { from: string; to: string; selections: PatchSelection[]; target: RangeApplyTarget }): Promise<Status>;
  /** `paths: null` means everything, including untracked files. Creates a backup for undo first. */
  discardPaths(input: R & { paths: string[] | null }): Promise<Status>;
  commitCreate(
    input: R & {
      opId: string;
      summary: string;
      description: string;
      amend: boolean;
      skipHooks: boolean;
      pushAfter: boolean;
      /** Stage everything before the commit (Ctrl+Shift+Enter). */
      stageAll: boolean;
      /**
       * Only with `amend`: the commit the UI last showed. If HEAD has become a different one in
       * the meantime, the core refuses with `stale_state` instead of changing someone else's commit.
       */
      expectedHead: Sha | null;
    },
  ): Promise<CommitResult>;
  /**
   * Commits exactly these lines of the unstaged diffs (`selections[].expect` = `TextDiff.token`) on HEAD;
   * the working directory stays, staged changes stay staged. Errors: `stale_state`, `selection_conflicts_with_index`
   * (names the file), `nothing_to_commit`, `empty_message`, `identity_missing`, `hook_failed`, `signing_failed`, `conflict`,
   * `not_allowed`.
   */
  commitSelection(
    input: R & { opId: string; selections: PatchSelection[]; summary: string; description: string; skipHooks: boolean; expectHead: Sha },
  ): Promise<CommitResult>;
  /**
   * Commits exactly these lines of the unstaged diffs on a new branch `branch` from HEAD; HEAD stays; the
   * lines leave the working directory. One undo entry. Errors as `commitSelection`, plus `name_exists`, `invalid_name`.
   */
  selectionToBranch(
    input: R & {
      opId: string;
      selections: PatchSelection[];
      branch: string;
      summary: string;
      description: string;
      skipHooks: boolean;
      expectHead: Sha;
    },
  ): Promise<CommitResult>;
  /**
   * Change the message of the last commit without touching the index. `sha`: the commit whose
   * message was edited – if HEAD has become a different one in the meantime, `stale_state` comes back.
   */
  commitReword(input: R & { summary: string; description: string; sha: Sha | null }): Promise<CommitResult>;
  /** "Compose commits": every change since HEAD as units (hunks, whole files). Reads only, no AI. */
  composeUnits(input: R): Promise<ComposeState>;
  /**
   * The AI provider's grouping of the units, as job `jobId` (`jobCancel` → `cancelled`). Show and
   * confirm `aiPreview({ input: { kind: "compose", instruction, keep } })` first – the core refuses an
   * unconfirmed text. `instruction`: the user's words for a new proposal (at most 300 characters);
   * `keep`: units the user placed – the answer leaves them out, the UI keeps them where they are.
   */
  composeProposal(input: R & { jobId: string; locale: string; instruction: string | null; keep: ComposeKeep[] }): Promise<ComposeProposal>;
  /**
   * Creates the planned commits under ONE undo entry, hooks and signing per commit, the working
   * directory untouched. `expectToken` from the units shown (otherwise `stale_state`). Job `jobId`:
   * `job:progress` phase "compose", line "<n>/<total>"; cancellable between commits. Any failure takes
   * every commit of the run back.
   */
  composeApply(input: R & { jobId: string; plan: ComposePlan; expectToken: string }): Promise<ComposeResult>;
  draftGet(input: R): Promise<CommitDraft>;
  draftSet(input: R & { draft: CommitDraft }): Promise<void>;
  /** Pattern into the .gitignore in the root directory; optionally `git rm --cached`. */
  ignoreAdd(input: R & { pattern: string; stopTracking: boolean }): Promise<Status>;
  /**
   * Restore a file from a commit; it ends up staged. Whatever gets overwritten is
   * backed up: undo entry `discard` (label "Undo restore of …").
   */
  fileRestore(input: R & { sha: Sha; paths: string[] }): Promise<Status>;
  /**
   * Deletes a file in the working directory (tracked or untracked; the index stays as it
   * is). Backed up first: undo entry `discard` ("Undo deletion of '…'").
   * Creating goes through `fileWrite`. Errors: `not_found` (file missing), `not_allowed` (folder,
   * outside, `.git`, ignored by Git), `conflict` (conflicted file), `locked`.
   * Reports `repo:changed` with `worktree`.
   */
  fileDelete(input: R & { path: string }): Promise<Status>;

  // --- Branches, merge, rebase ------------------------------------------------------
  /** `start: null` = HEAD. */
  branchCreate(input: R & { name: string; start: string | null; checkout: boolean }): Promise<RefsSnapshot>;
  /**
   * `target` is a local branch, a remote branch (`origin/x` creates the local
   * tracking branch) or a SHA (detached).
   */
  branchCheckout(input: R & { target: string }): Promise<Status>;
  branchRename(input: R & { name: string; newName: string }): Promise<RefsSnapshot>;
  /** Without `force`, deleting unmerged branches fails with `not_merged`. */
  branchDelete(input: R & { names: string[]; force: boolean }): Promise<RefsSnapshot>;
  /** Branch cleaner: local branches that can go, with class and reasons (without the current and the default branch). */
  branchCleanupCandidates(input: R): Promise<BranchCleanupList>;
  /**
   * Branch cleaner: deletes the targets as one undo step. `stale_state` if one no longer points to its `sha`;
   * `not_allowed` for the current, the default or a protected branch; `not_found` if one is gone. Nothing is deleted then.
   */
  branchCleanupDelete(input: R & { targets: BranchCleanupTarget[] }): Promise<RefsSnapshot>;
  /**
   * "What's new": the last 24 hours – remote branches with commits (other people's and your own) and
   * new tags, which of your files other people's commits touch, how far the current branch is behind
   * and, with a host, active, merged and closed pull requests. Every answer stores the remote refs it
   * was based on. With `ifChanged` (the check when a repository is opened) `null` while they are the ones the
   * last answer was based on (no Git work beyond reading them), when the last answer is from today, and
   * when the window holds nothing.
   */
  digestGet(input: R & { ifChanged?: boolean | null }): Promise<Digest | null>;
  /**
   * One paragraph about the digest from `since` on (the shown `Digest.since`), as plain text. Job `jobId`
   * (cancellable). Show and confirm `aiPreview` with `{ kind: "digest", since }` first. Errors: `ai_disabled`,
   * `ai_not_configured`, `ai_provider_unavailable`, `ai_invalid_answer`, `ai_refused`, `ai_limit_reached`,
   * `ai_too_large`, `not_allowed` (not confirmed), `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiDigest(input: R & { jobId: string; since: string; locale: string }): Promise<AiDigest>;
  /**
   * Deletes the branch `name` on the remote (`git push <remote> --delete <name>`); `name` without
   * the remote prefix (`origin/x` works too). `done`: deleted; `up_to_date`: did not exist there
   * (any more), the stale remote branch here has been cleaned up. Job like `push`. Deletes with a lease:
   * only the tip `expected` (else the one the remote branch here knows); `push_rejected` if it has moved there.
   */
  branchDeleteRemote(input: R & { jobId: string; remote: string; name: string; expected?: Sha | null }): Promise<PushResult>;
  /** `upstream: null` removes the link. */
  branchSetUpstream(input: R & { name: string; upstream: string | null }): Promise<RefsSnapshot>;
  /**
   * Fast-forwards a local branch that is NOT checked out to its upstream – only the ref
   * moves, working directory and index stay. Nothing is fetched (state of the last
   * fetch). `done` (with `fastForward: true` and a finished `summary`) or `up_to_date` (already
   * there or only ahead). Errors: `not_allowed` (own commits – no fast-forward
   * possible; or checked out: here → pull with `ff_only`, in another worktree → pull
   * there), `no_upstream` (none set or no longer present), `not_found`,
   * `stale_state`. Undo step `merge`; reports `repo:changed` with `refs`.
   */
  branchFastForward(input: R & { branch: string }): Promise<OpResult>;

  // --- Gitflow (no add-on program; configuration in the usual `gitflow.*` keys) ----
  /** Always works. Without setup (`initialized: false`), `main`, `develop`, `prefixes` are suggestions. */
  gitflowStatus(input: R): Promise<GitflowStatus>;
  /**
   * Writes the setup into the repository's configuration. `main` must exist as a local
   * branch; `develop` is created if missing (from `origin/<develop>`, otherwise
   * from `main`). HEAD stays. `prefixes` if omitted: `feature/`, `release/`, `hotfix/`, no
   * tag prefix. Errors: `invalid_name`, `not_found` (main missing), `not_allowed` (no commit,
   * main = develop). Reports `repo:changed` with config, refs.
   */
  gitflowInit(input: R & { main: string; develop: string; prefixes?: GitflowPrefixes | null }): Promise<GitflowStatus>;
  /**
   * Creates `<prefix><name>` and checks it out. `base` if omitted: feature and release from the
   * development branch, hotfix from the main branch. At most one release and one hotfix at a time
   * (`not_allowed`). Other errors as for `branchCreate` with checkout. Undo step `checkout`.
   */
  gitflowStart(input: R & { kind: GitflowKind; name: string; base?: string | null }): Promise<GitflowStatus>;
  /**
   * Feature: merge (with merge commit) into the development branch. Release/hotfix: merge into the
   * main branch, annotated tag, merge back into the development branch. Afterwards HEAD is
   * on the development branch and the branch is deleted (`options.deleteBranch`).
   * - `done` with a finished `summary`; `up_to_date` if there was nothing left to do.
   * - `conflict` as with `mergeStart` (with `note`): resolve, finish via `operationContinue`
   *   and call `gitflowFinish` again – steps already done are skipped.
   * - Errors: `not_found`, `dirty_worktree` (working directory must be clean),
   *   `operation_in_progress`, `identity_missing`, `name_exists` (tag), `not_allowed`.
   * One undo step (`merge`) reverts the whole finish. With `options.push` the push runs
   * as a job under `jobId` (progress, cancellable); if only the push fails, everything is
   * finished locally and the error says so.
   */
  gitflowFinish(
    input: R & { kind: GitflowKind; name: string; options?: GitflowFinishOptions | null; jobId?: string | null },
  ): Promise<OpResult>;

  /** Proposal: valid? Reason if not. For inline input. */
  refNameCheck(input: R & { name: string; kind: "branch" | "tag" }): Promise<{ valid: boolean; reason: string | null }>;

  mergeStart(input: R & { source: string; mode: MergeMode }): Promise<OpResult>;
  conflictGet(input: R & { path: string }): Promise<ConflictFile>;
  /** Either `content` (result from the conflict tool) or take `side` entirely. Afterwards the file is staged. */
  conflictResolve(input: R & { path: string; content: string | null; side: "ours" | "theirs" | null }): Promise<Status>;
  /** `message` only when finishing a merge. */
  /** `skipHooks`: the merge commit is created without hooks (as with a normal commit); otherwise no effect. */
  operationContinue(input: R & { message: string | null; skipHooks: boolean | null }): Promise<OpResult>;
  operationAbort(input: R): Promise<Status>;
  /** Rebases the checked-out branch (or `branch`) onto `onto`. `updateRefs`: dependent branches move along (`--update-refs`); one undo step resets all. */
  rebaseStart(input: R & { onto: string; branch: string | null; updateRefs?: boolean | null }): Promise<OpResult>;
  /**
   * Commits between `base` and HEAD as a plan, with a check of the preconditions. `autosquash: true` (8.2) orders it like Git's
   * `--autosquash`: every `fixup! <subject>` / `squash! <subject>` commit right after the commit it names,
   * with the action `fixup` / `squash`.
   */
  rebasePlan(input: R & { base: string; autosquash?: boolean | null }): Promise<RebasePlan>;
  /** `from: null` = the branch since the default branch and its upstream; a SHA = from that commit, included. */
  rebaseBranchPlan(input: R & { from?: Sha | null }): Promise<RebasePlan>;
  /** The local branches `rebaseStart` with `updateRefs` would move along (`branch: null` = the checked-out one). */
  rebaseDependents(input: R & { onto: string; branch: string | null }): Promise<string[]>;
  rebaseApply(input: R & { base: Sha; rows: RebasePlanRow[]; updateRefs?: boolean | null }): Promise<OpResult>;
  cherryPick(input: R & { shas: Sha[] }): Promise<OpResult>;
  /** Combine consecutive commits of the checked-out branch into one. */
  squashCommits(input: R & { shas: Sha[]; message: string }): Promise<OpResult>;
  revertCommit(input: R & { sha: Sha }): Promise<OpResult>;
  /**
   * Would the operation stop on conflicts? Simulated without touching working directory, index or
   * refs (`git merge-tree`; a series is replayed commit by commit, at most 200; a patch via
   * `git apply --check`). Background read as a job: `jobCancel(jobId)` stops it (`cancelled`).
   * Git problems come back as `unknown` with a reason, not as an error.
   */
  conflictPreview(input: R & { jobId: string; op: PreviewOp }): Promise<ConflictPreview>;
  /** Resets the checked-out branch to `sha`. */
  resetBranch(input: R & { sha: Sha; mode: ResetMode }): Promise<Status>;
  /** Bisect state, read from the Git directory – also one started on the command line. */
  bisectStatus(input: R): Promise<BisectStatus>;
  /**
   * Starts a bisect between `bad` and the `good` commits and checks out the first commit to test.
   * Errors: `bisect_active`, `not_allowed` (working directory not clean, no good commit, the same
   * commit twice, Git refuses the pair), `operation_in_progress`, `not_found`. Reports `repo:changed`.
   */
  bisectStart(input: R & { bad: Sha; good: Sha[] }): Promise<BisectStatus>;
  /** Marks `sha` (null = the commit under test) and checks out the next one. Without a bisect: `no_operation`. */
  bisectMark(input: R & { verdict: BisectVerdict; sha?: Sha | null }): Promise<BisectStatus>;
  /** Ends the bisect and returns to where it started. Without a bisect: `no_operation`. */
  bisectReset(input: R): Promise<BisectStatus>;
  /**
   * Bisect autopilot: the AI writes a test script for the range (exit 0 good, 1–127 except 125 bad,
   * 125 skip). Only text – nothing runs. Job `jobId` (`jobCancel`). Errors: `ai_*` of the AI
   * foundation, `repo_untrusted`, `not_allowed` (description missing, range invalid), `not_found`.
   */
  bisectAutopilotScript(input: R & { jobId: string; request: BisectScriptRequest; locale: string }): Promise<BisectScript>;
  /**
   * Bisect autopilot: runs the confirmed `script` in a temporary worktree `<parent>/<repo>.agents/bisect-<n>`
   * (base `bad`) and resolves with the final state. Progress as `job:progress` (phase
   * `bisect-autopilot`); `jobCancel(jobId)` ends the script, resets and removes the worktree
   * (`cancelled`). Errors: `bisect_active` (already running), `not_allowed` (empty script, time
   * limit outside 1 s–24 h, invalid range, last result not closed), `not_found`, `repo_untrusted`.
   */
  bisectAutopilotRun(
    input: R & { jobId: string; bad: Sha; good: Sha[]; script: string; stepTimeoutSecs: number },
  ): Promise<BisectAutopilot>;
  /** The running or finished autopilot run of the repository, null = none. */
  bisectAutopilotStatus(input: R): Promise<BisectAutopilot | null>;
  /** Closes a finished run: keeps the worktree (unlocked, returns its path) or removes it (null). `not_allowed` while running. */
  bisectAutopilotClose(input: R & { keepWorktree: boolean }): Promise<string | null>;

  // --- Remotes and syncing -----------------------------------------------------
  remoteList(input: R): Promise<Remote[]>;
  remoteAdd(input: R & { name: string; fetchUrl: string; pushUrl: string | null }): Promise<Remote[]>;
  remoteEdit(input: R & { name: string; newName: string; fetchUrl: string; pushUrl: string | null }): Promise<Remote[]>;
  remoteRemove(input: R & { name: string }): Promise<Remote[]>;
  /** `remote: null` = all. */
  fetch(input: R & { jobId: string; remote: string | null; prune: boolean }): Promise<FetchResult>;
  /** `mode: null` takes the default from the settings. */
  pull(input: R & { jobId: string; mode: PullMode | null }): Promise<OpResult>;
  /**
   * `branch: null` = the checked-out one. Without an upstream `remote` must be set, otherwise `no_upstream`.
   * `force` always uses `--force-with-lease`.
   */
  /** `expected` (only with `force`): the state of the remote branch the prompt showed – only that one is overwritten. */
  /**
   * `extra`: further branches and tags in the same push (force per branch only with lease, tags never
   * forced); `atomic` (default true) = all or nothing (`--atomic`). With `extra` the result is
   * `multi` with one entry per ref; errors before sending: `invalid_name`, `not_found`, `not_allowed`.
   */
  /** `acceptedSecrets`: IDs of the findings of a `secrets_found` result the user pushes anyway; other findings stop the push again. */
  push(
    input: R & {
      jobId: string;
      branch: string | null;
      remote: string | null;
      remoteBranch: string | null;
      force: boolean;
      expected: string | null;
      extra?: PushExtra[] | null;
      atomic?: boolean | null;
      acceptedSecrets?: string[] | null;
    },
  ): Promise<PushResult>;
  jobCancel(input: { jobId: string }): Promise<void>;
  /** "Don't report again" for findings of the secret scan (IDs = hashes of path + line, never values). Returns how many this repository no longer reports. */
  pushScanIgnore(input: R & { ids: string[] }): Promise<number>;
  /** "Report again": forgets every "Don't report again" of the repository. */
  pushScanForget(input: R): Promise<RepoSettings>;

  // --- Stash, tags, undo, history ------------------------------------------------
  stashList(input: R): Promise<Stash[]>;
  /**
   * `paths: null` = everything.
   * `undoable: false`: without an undo entry – for "stash and undo", so that the following
   * undo hits the intended action and not the stash just created.
   * `selection`: only these hunks and lines go into the stash (index and working directory keep the
   * rest); `paths` must then be null, `includeUntracked` does not apply. Errors: `stale_state` (HEAD
   * or a diff changed), `not_allowed` (selected unstaged lines build on unselected staged ones),
   * `nothing_to_commit`. Undo step `stash`.
   */
  stashCreate(
    input: R & {
      opId: string;
      message: string | null;
      paths: string[] | null;
      includeUntracked: boolean;
      undoable?: boolean | null;
      selection?: StashSelection | null;
    },
  ): Promise<Stash[]>;
  stashApply(input: R & { index: number; expectedSha?: Sha | null }): Promise<OpResult>;
  stashPop(input: R & { index: number; expectedSha?: Sha | null }): Promise<OpResult>;
  /**
   * Apply only these files of a stash to the working directory (index and stash stay).
   * All or nothing. Errors: `not_found` (stash, or file not in it), `conflict` (the
   * file has since changed so that the change no longer fits – the whole stash merges
   * it), `dirty_worktree` (an untracked file already exists). Undo step `discard`.
   */
  stashApplyPaths(input: R & { index: number; expectedSha?: Sha | null; paths: string[] }): Promise<Status>;
  stashDrop(input: R & { index: number; expectedSha?: Sha | null }): Promise<Stash[]>;
  stashRename(input: R & { index: number; message: string }): Promise<Stash[]>;

  /** Annotated with `message`, otherwise lightweight. `sha: null` = HEAD. */
  tagCreate(input: R & { name: string; sha: Sha | null; message: string | null }): Promise<RefsSnapshot>;
  /** `remote` set: delete it there too. */
  tagDelete(input: R & { name: string; remote: string | null }): Promise<RefsSnapshot>;
  /** Runs the secret scan like `push`; `acceptedSecrets` as there. */
  tagPush(input: R & { jobId: string; name: string; remote: string; acceptedSecrets?: string[] | null }): Promise<PushResult>;

  undo(input: R): Promise<UndoState>;
  redo(input: R): Promise<UndoState>;
  undoPeek(input: R): Promise<UndoState>;

  /**
   * Follows renames. `offset` skips that many entries at the start – for loading more:
   * `{ limit: 200, offset: <number already loaded> }`; fewer than `limit` entries means the end.
   */
  fileHistory(input: R & { path: string; limit: number; offset?: number | null }): Promise<FileHistoryEntry[]>;
  /**
   * The commits that shaped line `line` (1-based) of `path` at commit `sha`, newest first, at most 20
   * (`git log -L`); follows renames. Each step names the file's path and the line range in that commit.
   */
  lineHistory(input: R & { path: string; line: number; sha: Sha }): Promise<LineHistoryStep[]>;
  /**
   * Why a line looks the way it does (no AI): the commits that shaped line `line` of `path` at `sha`
   * (`null` = working directory, traced to the commit that last changed it), newest first, at most 20,
   * with full messages, the change of the line and the references they name. Cached ten minutes.
   * Errors: `not_allowed` (line 0, path outside, line not committed yet), `not_found`, `repo_untrusted`.
   */
  lineArchaeology(input: R & { path: string; line: number; sha: Sha | null }): Promise<LineArchaeology>;
  /**
   * “Why is this so?”: the AI provider summarises the timeline of `lineArchaeology` – exactly the text
   * `aiPreview` shows for `{ kind: "archaeology", path, line, sha }`. Job `jobId` (`jobCancel` → `cancelled`).
   * Notes only for commits of the timeline. Errors: `ai_disabled`, `ai_not_configured`, `not_allowed`
   * (confirm what is sent first, file excluded from AI), `repo_untrusted`, `ai_*`, `timeout`, `cancelled`.
   */
  aiArchaeology(input: R & { jobId: string; path: string; line: number; sha: Sha | null; locale: string }): Promise<ArchaeologyAnswer>;
  /** `sha: null` = working directory. `encoding`: encoding for this one call, otherwise detected. */
  fileBlame(input: R & { path: string; sha: Sha | null; encoding?: string | null }): Promise<BlameLine[]>;
  /**
   * `fileBlame` as job `jobId` (`jobCancel` → `cancelled`): sends `blame:chunk` (all lines first, then
   * the spans as Git finds them; `done`/`total` is the progress), resolves with the same lines as
   * `fileBlame`. It sends no `job:progress`, so it never shows in the status bar. Results are cached (the 32 most recently used); a cached one sends no `blame:chunk`.
   */
  fileBlameJob(input: R & { jobId: string; path: string; sha: Sha | null; encoding?: string | null }): Promise<BlameLine[]>;
  /**
   * `sha: null` = working directory. `encoding` ("Reopen as"): read with exactly this encoding
   * instead of detecting – `utf-8`, `utf-8-bom`, `utf-16le`, `utf-16be`, `windows-1252`,
   * `iso-8859-15` … (any name the Encoding Standard knows); unknown: `not_allowed`.
   * If omitted or null: detect, using the repository's default (`RepoSettings.encoding`).
   */
  fileRead(input: R & { path: string; sha: Sha | null; encoding?: string | null }): Promise<FileContent>;
  fileWrite(input: R & { path: string; content: string; encoding: string; eol: "lf" | "crlf" }): Promise<void>;

  // --- Profiles, settings, credentials ----------------------------------------
  profileList(): Promise<Profile[]>;
  /** Without `id` a new profile is created. */
  /** `color`: lane colour 1 to 8 or null (by position); otherwise `not_allowed`. */
  profileSave(input: {
    id: Id | null;
    name: string;
    authorName: string;
    authorEmail: string;
    syncGitconfig: boolean;
    color: number | null;
  }): Promise<Profile[]>;
  profileDelete(input: { id: Id }): Promise<Profile[]>;
  profileActivate(input: { id: Id }): Promise<Profile[]>;

  settingsGet(): Promise<Settings>;
  settingsSet(input: { patch: Partial<Settings> }): Promise<Settings>;
  /** Avatar for the email address from GitHub as a data URL; null if none is known. */
  avatarGet(input: { email: string }): Promise<string | null>;
  repoSettingsGet(input: R): Promise<RepoSettings>;
  /** `linkRules` is checked (`not_allowed` with the reason) and stored in its canonical form. */
  repoSettingsSet(input: R & { patch: Partial<RepoSettings> }): Promise<RepoSettings>;
  /**
   * Effective ticket link rules in order of precedence (where two match at the same place, the
   * earlier wins): own rules, presets, `.forkyard/links.json` (working directory, otherwise HEAD),
   * host (`#123`, on GitLab also `!123`; off with `linkRules.hostRules`). Invalid entries of the
   * repository file are skipped and listed in `problems`. The core checks the patterns; the UI matches them.
   */
  linkRulesGet(input: R): Promise<LinkRules>;

  sshKeyList(): Promise<SshKey[]>;
  /** Generates an ed25519 pair in the user's SSH folder. */
  sshKeyGenerate(input: { label: string; fileName: string; passphrase: string | null }): Promise<SshKey[]>;
  sshKeyImport(input: { label: string; privateKeyPath: string; publicKeyPath: string | null }): Promise<SshKey[]>;
  /** Removes the entry; the files stay where they are. */
  sshKeyRemove(input: { id: Id }): Promise<SshKey[]>;
  sshKeySetDefault(input: { id: Id | null }): Promise<SshKey[]>;

  /** `value: null` cancels the prompt. */
  credentialAnswer(input: { requestId: string; value: string | null; remember: boolean }): Promise<void>;
  credentialsList(): Promise<HostAccount[]>;
  /** Returns the number of deleted entries. */
  credentialsForgetAll(): Promise<number>;

  activityList(input: { scope: ActivityScope; repoId: Id | null; cursor: string | null; limit: number }): Promise<ActivityPage>;

  // --- Crash reports (written by the core's panic hook or after an unexpected exit; never uploaded) ---
  /** Pending reports, newest first. */
  crashReportsList(): Promise<CrashReportSummary[]>;
  /** Full text of a report (already redacted), with the last Git calls up to the crash appended. */
  crashReportGet(input: { id: Id }): Promise<string>;
  /** Writes the full text to `path` (absolute, from the save dialog). */
  crashReportSave(input: { id: Id; path: string }): Promise<void>;
  /** Deletes a report; no error if it is already gone. */
  crashReportDiscard(input: { id: Id }): Promise<void>;
  /**
   * `path` relative to the repository; null = the repository itself (only editor, terminal, file_manager).
   * - `diff_tool`: `path` is required; `source` picks the comparison (if omitted: unstaged).
   *   With `settings.externalDiffTool` the command gets both versions as files
   *   (`{local}` old, `{remote}` new – for the working directory the real file; without placeholders
   *   both are appended), otherwise `git difftool --no-prompt` starts with the user's `diff.tool`.
   * - `merge_tool`: `path` must be a conflicted file. With `settings.externalMergeTool`:
   *   `{base}`, `{local}` (ours), `{remote}` (theirs), `{merged}` (file in the working directory;
   *   appended if there is no placeholder), otherwise `git mergetool --no-prompt` with `merge.tool`.
   * Both templates also support `{path}` (= `{merged}`) and `{repo}`.
   * Errors: `not_found` (no tool set up – the message explains it –, program missing, file
   * unchanged or without conflict), `not_allowed` (no `path`, path outside, conflicted file
   * in the diff tool). The app does not wait for the tool; what it writes arrives as `repo:changed`.
   */
  openExternal(input: R & { target: ExternalTarget; path: string | null; source?: DiffSource | null }): Promise<void>;

  // --- Custom commands (Settings → Custom commands, `.forkyard/commands.json`) ----------------
  /**
   * The user's own commands and – with `repoId` – those of the repository's `.forkyard/commands.json`
   * with the state of their approval. Repository commands are listed for review but only `runnable`
   * when exactly this version of the file is approved. A locked repository: `repo_untrusted`.
   */
  customCommandsList(input: { repoId: Id | null }): Promise<CustomCommandList>;
  /** Replaces the user's own commands. One invalid command: `not_allowed` naming it, nothing changes. */
  customCommandsSave(input: { commands: CustomCommandDef[] }): Promise<CustomCommandDef[]>;
  /**
   * Approves `.forkyard/commands.json` in the version with `hash` (from the list) or withdraws the
   * approval (`hash: null`). File changed in between: `stale_state`; no usable file: `not_found`.
   */
  customCommandsTrust(input: R & { hash: string | null }): Promise<CustomCommandList>;
  /**
   * Runs a custom command. `id` is the entry's `key`. `inputs`: the form's values by input ID
   * (checkbox "true"/"false"). With `confirm: true` and `confirmed: false` nothing runs: the result is
   * `{ status: "confirm" }` with the finished command line – call again with `confirmed: true`.
   * `shell` and `git` run as job `jobId` (`job:progress`, `jobCancel`); `url` returns the address.
   * Errors: `command_untrusted` (repository file not approved in this version), `not_found` (gone,
   * program missing), `not_allowed` (a value would become an option of Git, a choice that isn't
   * offered, missing commit/branch/file/remote), `invalid_name` (branch in the context).
   */
  customCommandRun(
    input: R & { id: string; context: CustomCommandContext; inputs: Record<string, string>; jobId: string; confirmed: boolean },
  ): Promise<CustomCommandResult>;
  /** Reads commands from a JSON file (absolute path from the open dialog) without saving them. Any invalid command: `not_allowed`. */
  customCommandsImport(input: { path: string }): Promise<CustomCommandDef[]>;
  /** Writes the user's own commands to `path` (absolute, from the save dialog). */
  customCommandsExport(input: { path: string }): Promise<void>;

  // --- Command line ---------------------------------------------------------------------------
  /** Whether this installation can link the `forkyard` command itself (AppImage, macOS app) and whether it is linked. */
  cliStatus(): Promise<CliStatus>;
  /**
   * Links the command (AppImage: `~/.local/bin/forkyard`, macOS: `/usr/local/bin/forkyard`).
   * Installers that do it themselves (Windows, deb, rpm): `unsupported`. Another file in the way:
   * `path_exists`. No permission: `not_allowed` with the line to run in a terminal.
   */
  cliInstall(): Promise<CliStatus>;

  // --- Built-in terminal ---------------------------------------------------------
  /**
   * Starts the user's shell in the repository's folder on a pseudo-terminal and
   * returns the `terminalId`. Windows: PowerShell 7 → Windows PowerShell → cmd; otherwise `$SHELL`
   * → bash → sh (as a login shell). `cols`/`rows` in characters (2 to 1000). At most 16
   * terminals at a time (`not_allowed`). Output: event `terminal:data`; end: `terminal:exit`.
   * The events start immediately: listen to `terminal:data` before the call and, until the
   * response with the ID is there, buffer by `terminalId` – otherwise the beginning (greeting, prompt) is missing.
   * What xterm.js reports via `onData` (keys, answers to queries from the shell) goes
   * unchanged to `terminalWrite`.
   */
  terminalOpen(input: R & { cols: number; rows: number }): Promise<Id>;
  /** Input to the shell (e.g. `onData` from xterm.js), at most 1 MB. Terminal already ended: `not_found`. */
  terminalWrite(input: { terminalId: Id; data: string }): Promise<void>;
  terminalResize(input: { terminalId: Id; cols: number; rows: number }): Promise<void>;
  /** Ends the shell along with its child processes; `terminal:exit` still follows. Unknown ID: no error. */
  terminalClose(input: { terminalId: Id }): Promise<void>;

  // --- Worktrees ------------------------------------------------------------------
  // A worktree is opened like a repository via `repoOpen({ path })`. All writing
  // commands return the new list and report `repo:changed` with `refs`.
  /** The main worktree comes first. */
  worktreeList(input: R): Promise<Worktree[]>;
  /**
   * `path`: full path; the folder must not exist or must be empty.
   * `newBranch: true` creates `branch` from `start` (null = HEAD). Otherwise the local branch
   * `branch` is checked out; if `branch` is a remote branch, tag or SHA, the worktree is created
   * detached at that commit (`start` is then ignored).
   * Errors: `not_allowed` (path not absolute; branch already checked out in another
   * worktree), `path_not_found`, `path_exists`, `invalid_name`, `name_exists`, `not_found`.
   */
  worktreeAdd(input: R & { path: string; branch: string; newBranch: boolean; start: string | null }): Promise<Worktree[]>;
  /**
   * The branch stays. Errors: `dirty_worktree` (changes or untracked files, without
   * `force`), `not_allowed` (main worktree, the one currently open, or locked), `not_found`.
   */
  worktreeRemove(input: R & { path: string; force: boolean }): Promise<Worktree[]>;
  /** Already locked: the reason is replaced. */
  worktreeLock(input: R & { path: string; reason: string | null }): Promise<Worktree[]>;
  worktreeUnlock(input: R & { path: string }): Promise<Worktree[]>;
  /** Cleans up entries whose folder is missing (`isPrunable`); locked ones stay. */
  worktreePrune(input: R): Promise<Worktree[]>;

  // --- Coding agents (cockpit) ---------------------------------------------------------
  // Each agent works in a worktree `<parent>/<repo>.agents/<short name>` on its own branch. The core
  // builds every command line; the UI passes only the template and the task.
  /** Built-in templates (Claude Code, Codex, opencode) and the user's own, with where their program is. */
  agentTemplates(): Promise<AgentTemplateInfo[]>;
  /**
   * Defaults for the start dialog: short name and branch from the task (or from `branch`, checked
   * live: `branchProblem`), worktree folder, base commit, agent configurations in the base commit.
   * Errors: `not_found` (base), `name_exists` (no free name left).
   */
  agentSuggest(input: R & { task: string; branch: string | null; base: string | null }): Promise<AgentSuggestion>;
  /**
   * Creates branch and worktree from `base` and starts the template in a terminal there (`cols`/`rows`:
   * its size); the task is typed in once the program is ready. Listen to `terminal:data` before the call
   * (as for `terminalOpen`). Errors: `repo_untrusted`; `not_allowed` (template or program missing,
   * “without prompts” not available, empty task, 16 terminals); `invalid_name`; `name_exists`; `not_found`.
   */
  agentStart(
    input: R & { templateId: string; task: string; branch: string; base: string; unattended: boolean; cols: number; rows: number },
  ): Promise<Agent>;
  /** The repository's agents, newest first; branch and worktree checked against Git (`orphaned`). */
  agentList(input: R): Promise<Agent[]>;
  /** Ends the agent's program; the status follows with `agents:changed`. */
  agentStop(input: { agentId: Id }): Promise<Agent>;
  /** Starts the template again in the same worktree (`--continue` …) with the same permission mode. Errors: `not_allowed`. */
  agentResume(input: { agentId: Id; cols: number; rows: number }): Promise<Agent>;
  /** Removes the entry of an orphaned agent; Git is not touched. Errors: `not_allowed` (not orphaned). */
  agentForget(input: { agentId: Id }): Promise<void>;
  /** What cleaning up would destroy (unpushed commits, uncommitted files, running, locked). */
  agentCleanupPreview(input: { agentId: Id }): Promise<AgentCleanupPreview>;
  /**
   * “Stop agent and clean up”: ends the program, removes worktree and branch; one undo step in the
   * repository brings both back (with the uncommitted changes). Returns its undo state.
   * Errors: `not_allowed` (worktree locked), `repo_untrusted`, `not_found`.
   */
  agentCleanup(input: { agentId: Id }): Promise<UndoState>;
  /** Runs the repository's test command in the agent's worktree (job). Errors: `not_allowed`, `cancelled`, `timeout`. */
  agentRunTests(input: { agentId: Id; jobId: string }): Promise<AgentTestResult>;
  /**
   * The two commits the review of an agent compares: `to` is its state (a snapshot of its worktree;
   * the branch tip if the worktree is clean or `source: "branch"`), `from` the commit it forked from.
   * Diffs and `rangeApply` use exactly these two SHAs. Errors: `not_found`, `not_allowed` (orphaned), `repo_untrusted`.
   */
  agentReview(input: { agentId: Id; source: AgentReviewSource }): Promise<AgentReview>;
  /**
   * Commits a selection of the agent's changes (`from`/`to` from `agentReview`, `selections[].expect`
   * = `TextDiff.rangeToken`) on the checked-out branch. Nothing of your own may be staged (`not_allowed`)
   * and no merge, rebase, cherry-pick or revert may be in progress (`operation_in_progress`).
   * Errors: `empty_message`, `nothing_to_commit`, `conflict`, `stale_state`, `hook_failed`,
   * `signing_failed` – after a failed commit the selection stays staged.
   */
  agentReviewCommit(input: {
    agentId: Id;
    opId: string;
    from: Sha;
    to: Sha;
    selections: PatchSelection[];
    summary: string;
    description: string;
    skipHooks: boolean;
  }): Promise<CommitResult>;
  /**
   * Discards every uncommitted change in the agent's worktree (ignored files and its commits stay)
   * and returns that worktree's status. Undo: `undo` with `repoId: worktreeRepoId`. Errors: `not_allowed`
   * (the agent runs, orphaned), `operation_in_progress`, `not_found`.
   */
  agentDiscardRest(input: { agentId: Id }): Promise<Status>;
  /** The last collision report of the repository's coding agents (`pending` before the first check; asking starts one). */
  agentCollisions(input: R): Promise<CollisionReport>;
  /** Checks the agents for collisions now; a failure is `state: "failed"` of the report. Errors: `repo_untrusted`. */
  agentCollisionCheck(input: R): Promise<CollisionReport>;
  /** Both sides of every conflict of `path` in the collision `collisionId` of the last report. Errors: `not_found`. */
  agentCollisionPreview(input: R & { collisionId: string; path: string }): Promise<CollisionPreview>;
  /** Types `text` (confirmed by the user) into the running agent's terminal. Errors: `not_allowed` (empty, > 4 KB, not running), `not_found`. */
  agentInform(input: { agentId: Id; text: string }): Promise<void>;

  // --- Submodules -------------------------------------------------------------------
  submoduleList(input: R): Promise<Submodule[]>;
  /**
   * Clones `url` into `path` (relative to the repository) and registers the submodule; afterwards
   * it is staged. Job like `fetch`. Errors: `not_allowed` (URL, path outside, local URL without
   * `protocol.file.allow=always`), `path_exists`, network errors. Reports `repo:changed` with
   * worktree, index, config.
   */
  submoduleAdd(input: R & { jobId: string; url: string; path: string }): Promise<Submodule[]>;
  /**
   * Checks out the recorded commits (recursively), `paths: null` = all; `init` initializes
   * first. Job like `fetch`. Errors: `not_found` (no submodule at the path),
   * `dirty_worktree` (changes in the submodule in the way), network errors.
   */
  submoduleUpdate(input: R & { jobId: string; paths: string[] | null; init: boolean }): Promise<Submodule[]>;
  /**
   * deinit + `git rm` + delete the Git directory under `.git/modules`; the removal is then
   * staged. With state `modified` or `out_of_sync` only with `force` (otherwise `dirty_worktree`).
   */
  submoduleRemove(input: R & { path: string; force?: boolean }): Promise<Submodule[]>;
  /**
   * Moves a submodule (`git mv`; Git updates `.gitmodules`); the move is staged afterwards. `newPath`
   * is relative to the repository and must not exist yet (missing parent folders are created).
   * Errors: `not_found`, `path_exists`, `not_allowed` (outside, in `.git`, into itself). Reports
   * `repo:changed` with worktree, index, config.
   */
  submoduleMove(input: R & { path: string; newPath: string }): Promise<Submodule[]>;

  // --- Git LFS ------------------------------------------------------------------------
  /** Always works. If Git LFS is not installed (`installed: false`), the others answer with `unsupported`. */
  lfsStatus(input: R): Promise<LfsStatus>;
  /** Adds the pattern to `.gitattributes` and sets up LFS in the repository the first time. */
  lfsTrack(input: R & { pattern: string }): Promise<LfsStatus>;
  /** `not_found` if the pattern is not tracked. */
  lfsUntrack(input: R & { pattern: string }): Promise<LfsStatus>;
  /** `git lfs pull` as a job (progress, cancellable); afterwards `repo:changed` with worktree. */
  lfsPull(input: R & { jobId: string }): Promise<void>;
  /** Returns Git LFS's summary (one line, English). */
  lfsPrune(input: R): Promise<string>;
  /**
   * LFS file locks at the server (`git lfs locks --verify`), sorted by path; `filter` narrows by
   * path or owner. The core keeps the list and asks the server again only with `refresh` or
   * after a fetch (then `repo:changed` with `locks`). Without `refresh` Git never asks for
   * credentials. Without Git LFS or on a server without the locking API: `unsupported`.
   */
  lfsLocks(input: R & { filter?: string | null; refresh?: boolean }): Promise<LfsLockList>;
  /** Locks the files; paths that could not be locked are in `failed`. `repo:changed` with `locks`. */
  lfsLock(input: R & { paths: string[] }): Promise<LfsLockOutcome>;
  /** Unlocks; `force` also removes other people's locks and own locks on changed files. */
  lfsUnlock(input: R & { paths: string[]; force: boolean }): Promise<LfsLockOutcome>;

  // --- Repository clean-up ------------------------------------------------------------
  /**
   * What takes space now: `git count-objects -v` (in bytes), the LFS cache (null without LFS),
   * undo backups with their age, orphaned and linked worktrees, reflog entries older than 90 days
   * (null: not counted within 2 s) and the free disk space. Only reads.
   */
  repoCleanupPreview(input: R): Promise<CleanupPreview>;
  /** `git lfs prune --dry-run`: how many LFS files and bytes the LFS step would free. `unsupported` without Git LFS. */
  repoCleanupLfsEstimate(input: R): Promise<CleanupLfsEstimate>;
  /**
   * Cleans up as job `jobId` (`job:progress` with the step key in `line`, cancellable via
   * `jobCancel`) under the network and write lock of the repository and of all its listed
   * worktrees: orphaned worktrees → undo backups → reflog → LFS → `git gc`. A cancel or a failed
   * step still resolves with the result (`cancelled`, `failure`); errors before the first step:
   * `repo_untrusted`, `not_allowed` (options), `cancelled` (while waiting), `duplicate`.
   * Afterwards `repo:changed` with refs.
   */
  repoCleanupRun(input: R & { jobId: string; options: CleanupOptions }): Promise<CleanupResult>;

  // --- Patches ------------------------------------------------------------------------
  /**
   * Patch as text. `unstaged` also contains untracked files; `commit` comes in the format of
   * `git format-patch` (with author and message). `paths: null` = everything. Binary files and
   * files whose diff is not UTF-8 are missing from the text and listed in `skipped`.
   */
  patchCreate(input: R & { source: DiffSource; paths: string[] | null }): Promise<PatchText>;
  /**
   * Applies the patch to the working directory (the index stays); `checkOnly` only checks.
   * All or nothing. Errors: `not_allowed` with a sentence naming the places.
   */
  patchApply(input: R & { text: string; checkOnly: boolean }): Promise<Status>;

  // --- Commit signing ---------------------------------------------------------------------
  /** `repoId: null` = global Git configuration; otherwise the values in effect in the repository. */
  signingStatus(input: { repoId: Id | null }): Promise<SigningStatus>;
  /**
   * Writes `commit.gpgSign`, `gpg.format`, `user.signingKey` into the configuration of the
   * repository (`repoId`) or globally (`repoId: null`). `enabled`/`format`/`key` null removes
   * the entry there (in the repository the global value then applies again – that is how "as global" works).
   * `commitCreate` then signs the way Git would in the terminal.
   *
   * `program` and `allowedSignersFile` are three-valued: omitted = leave alone, null =
   * remove the entry, text = set. `program` lands under the key of the format of THIS
   * call (`gpg.program` for openpgp/null, `gpg.ssh.program`, `gpg.x509.program`);
   * `allowedSignersFile` is `gpg.ssh.allowedSignersFile`. Paths are not checked.
   */
  signingSet(input: {
    repoId: Id | null;
    enabled: boolean | null;
    format: SigningFormat | null;
    key: string | null;
    program?: string | null;
    allowedSignersFile?: string | null;
  }): Promise<SigningStatus>;

  // --- Hosts: accounts (GitHub, GitLab – only their official APIs, with the user's token) ---
  // Error codes of all host commands: `host_unsupported` (no remote on GitHub/GitLab or
  // a connected instance), `host_not_connected` (no account for this host),
  // `host_auth_failed`, `host_rate_limited` (time in `message`), `host_not_found`,
  // `host_rejected`, plus `offline` and `timeout`. Every call is logged (without the token).
  /** The connected accounts of the active profile. No network call. */
  hostAccounts(): Promise<HosterAccount[]>;
  /**
   * Checks the token against the host's API and stores it in the keychain; an existing
   * account for the same address is replaced. `baseUrl: null` = github.com or gitlab.com; otherwise
   * the address of the self-hosted instance (`https://gitlab.company.example`). `http://` only to this
   * machine (tests against a local server, there with an explicit `baseUrl`).
   * Errors: `not_allowed` (token empty/with spaces, address invalid), `host_auth_failed`,
   * `host_not_found` (no API answers at the address), `io` (keychain not
   * reachable – then nothing is stored). Reports `app:changed` with `host_accounts`.
   * `username`: only Bitbucket (Atlassian account e-mail or user name), required there; ignored by
   * the other hosts. `not_allowed` if missing or with spaces/colons.
   */
  hostConnect(input: { kind: HostKind; baseUrl: string | null; token: string; username?: string | null }): Promise<HosterAccount>;
  /** GitHub with the login of the GitHub CLI (`gh auth token`); the token stays in the core. */
  hostConnectGh(input: { baseUrl: string | null }): Promise<HosterAccount>;
  /** Deletes account and token. Unknown ID: no error. Returns the remaining accounts. */
  hostDisconnect(input: { accountId: Id }): Promise<HosterAccount[]>;
  /**
   * Checks the stored token again and refreshes name, picture and permissions. If the
   * host refuses or is unreachable, the account comes back with `lastError` – not an error
   * (only `not_found` for an unknown ID).
   */
  hostCheck(input: { accountId: Id }): Promise<HosterAccount>;
  /**
   * The repository at the host, recognised by a remote's URL (https, ssh, scp form;
   * github.com, gitlab.com, self-hosted instances via a connected account). `remote`: name of the
   * remote; if omitted `origin`, otherwise the first one recognised. null = no remote belongs to a
   * supported host. Without an account `defaultBranch`, `canPush`, `forkParent` are missing; if
   * fetching them fails, the reason is in `error` – the command itself does not fail because of it.
   */
  hostRepoInfo(input: R & { remote?: string | null }): Promise<HostRepoInfo | null>;

  // --- Pull requests (GitLab: merge requests) -----------------------------------------------------
  // All optionally take `remote` like `hostRepoInfo`.
  /**
   * One page, most recently updated first. `page` from 1 (default 1), `perPage` 1 to 100 (default
   * 20). `nextPage: null` = end – do not infer it from the page length (GitHub does not filter "merged"
   * itself, pages can be shorter). `checks` and `reviewState` cost additional calls per
   * entry; unchanged responses are cached and do not count against the limit.
   */
  prList(input: R & { state: PrListState; page?: number | null; perPage?: number | null; remote?: string | null }): Promise<PrPage>;
  prGet(input: R & { number: number; remote?: string | null }): Promise<PrDetails>;
  /**
   * `reviewers`: user names; `labels`: names. Errors: `name_exists` (there is already an open one
   * for the source branch), `empty_message` (title empty), `not_allowed`, `host_rejected`.
   * Pull request from a fork: on GitHub `sourceBranch: "<owner>:<branch>"` and as
   * `remote` the one of the target repository.
   */
  prCreate(
    input: R & {
      title: string;
      body: string;
      sourceBranch: string;
      targetBranch: string;
      draft: boolean;
      reviewers?: string[] | null;
      labels?: string[] | null;
      remote?: string | null;
    },
  ): Promise<PrSummary>;
  /** General comment (Markdown). `empty_message` if empty. */
  prComment(input: R & { number: number; body: string; remote?: string | null }): Promise<HostComment>;
  /**
   * Merges at the host; nothing changes locally (then `fetch`). `deleteBranch` deletes the
   * source branch there (not for forks). Not mergeable: `host_rejected` with the host's reason.
   */
  prMerge(input: R & { number: number; method: PrMergeMethod; deleteBranch: boolean; remote?: string | null }): Promise<PrSummary>;
  prClose(input: R & { number: number; remote?: string | null }): Promise<PrSummary>;
  prReopen(input: R & { number: number; remote?: string | null }): Promise<PrSummary>;
  /**
   * Fetches the pull request's branch and checks it out. Same repository: the source branch
   * with upstream (an existing local one is fast-forwarded). Fork: local branch `pr-<number>`
   * (GitLab `mr-<number>`). Errors as for `branchCheckout` and `fetch`; `not_allowed` if the
   * local branch has its own commits that the pull request does not contain. May ask for
   * credentials (`credential:request`).
   */
  prCheckout(input: R & { number: number; remote?: string | null }): Promise<Status>;
  /**
   * Text of the pull request template from the working directory (`.github/`, `.gitlab/`,
   * root, `docs/`: `pull_request_template.md` or a folder with templates), otherwise null.
   * No network call, needs no account.
   */
  prTemplate(input: R): Promise<string | null>;
  /**
   * Review threads of a pull request (8.2): comments on lines with their answers, resolved and
   * outdated state, in the host's order (Gitea/Forgejo groups its review comments by file and line).
   * Errors as for `prGet`; `host_unsupported` where the host (an older self-hosted instance) has none.
   */
  prReviewThreads(input: R & { number: number; remote?: string | null }): Promise<ReviewThread[]>;
  /**
   * Posts `body` (Markdown) as an answer in a review thread – only on the user's click. Where the API has
   * no answers inside threads (`capabilities.reviewReplyQuotes`, Gitea/Forgejo) it becomes a new review
   * comment on the same line that quotes the thread (`quoted: true`). Errors: `empty_message`,
   * `not_allowed` (invalid thread ID), `host_not_found` (thread gone), host errors.
   */
  prReviewReply(input: R & { number: number; threadId: string; body: string; remote?: string | null }): Promise<ReviewReply>;
  /**
   * Drafts of the own review: the host's own ones first (GitHub pending review, GitLab draft notes;
   * `origin: "host"`, read only), then the local ones, oldest first. Needs no account; without one only
   * local drafts. `hostUnreadable` when the host's drafts could not be read. Errors: `host_unsupported`
   * (no remote on a supported host), `not_found` (remote missing), `not_allowed` (number 0).
   */
  prReviewDrafts(input: R & { number: number; remote?: string | null }): Promise<PrReviewDrafts>;
  /**
   * Stores a local review draft (`draftId` null) or replaces one, clearing its error; the body as typed.
   * Nothing is sent. Errors: `empty_message`, `not_allowed` (number 0, body over 65 536 bytes, path outside the repository, line 0,
   * `startLine` not before `line`, a range where the host takes single lines only, `commit` not a full
   * ID), `not_found` (draft gone or of another pull request), `host_unsupported`.
   */
  prReviewDraftSave(
    input: R & { number: number; comment: NewReviewComment; draftId?: string | null; remote?: string | null },
  ): Promise<ReviewDraft>;
  /**
   * Discards a local review draft. Errors: `not_found` (draft gone or of another pull request), `not_allowed`
   * (number 0), `host_unsupported`.
   */
  prReviewDraftDelete(input: R & { number: number; draftId: string; remote?: string | null }): Promise<void>;
  /**
   * Sends one comment on a line (or range) at once, without a draft. Errors: `host_unsupported` (no
   * `capabilities.reviewComment`), `empty_message`, `not_allowed` (as `prReviewDraftSave`), host errors.
   */
  prReviewCommentCreate(input: R & { number: number; comment: NewReviewComment; remote?: string | null }): Promise<void>;
  /**
   * Marks a review thread as resolved (`resolved: true`) or reopens it; `resolveId` as
   * `ReviewThread.resolveId`. Errors: `host_unsupported` (no `capabilities.reviewResolve`), `not_allowed`
   * (number 0, invalid ID), `host_not_found` (thread gone), host errors.
   */
  prReviewThreadResolve(input: R & { number: number; resolveId: string; resolved: boolean; remote?: string | null }): Promise<void>;
  /**
   * Submits the own review: vote, `body` (as typed) and every draft. Drafts that reached the host are
   * deleted locally (`sent`); failing ones stay with their error (`failed`), and then the vote is not sent
   * (`submitted: false`). Errors (nothing sent, drafts untouched – except a vote that failed after drafts
   * went out: those drafts are gone and the message says so): `host_unsupported` (vote not offered), `empty_message` (comment without text or drafts, request changes without text),
   * `not_allowed` (number 0, text over 65 536 bytes, `commit` not a full ID), host errors.
   */
  prReviewSubmit(
    input: R & { number: number; vote: ReviewVote; body: string; commit: Sha; remote?: string | null },
  ): Promise<ReviewSubmitResult>;
  /**
   * 8.2: commits a suggested fix as `fixup! <subject of target>` on the checked-out pull request branch
   * through the normal commit path (hooks, signing). Needs the branch checked out and containing the pull
   * request's newest commit, nothing staged, the file unchanged. Consecutive takeovers for one pull
   * request form one undo step (refused once the fixups are on a remote). Errors: `not_allowed` (other
   * branch, target or path not in the pull request, lines outside the file), `dirty_worktree`,
   * `stale_state` (branch behind), `conflict` (the lines changed), `operation_in_progress`,
   * `hook_failed`, `signing_failed`, `not_found` (commits not fetched), host errors.
   */
  reviewFixApply(input: R & { number: number; fix: ReviewFixInput; target: Sha }): Promise<ReviewFixApplied>;

  // --- Issues ----------------------------------------------------------------------------------
  /** Like `prList`. `query` searches title and body (GitHub: via the search API, own limit of 30/min). */
  issueList(
    input: R & { state: IssueState | "all"; query?: string | null; page?: number | null; perPage?: number | null; remote?: string | null },
  ): Promise<IssuePage>;
  issueGet(input: R & { number: number; remote?: string | null }): Promise<IssueDetails>;
  /**
   * Creates an issue – on Azure DevOps a work item (type "Issue", or "Bug" if the project's process
   * has none). Only where `HostRepoInfo.capabilities.issueCreate`; elsewhere `host_unsupported`.
   * Errors: `empty_message` (title empty), `not_allowed` (title with line breaks), host errors.
   */
  issueCreate(input: R & { title: string; body: string; remote?: string | null }): Promise<IssueSummary>;

  // --- Releases --------------------------------------------------------------------------------
  /**
   * Creates a release for the local tag `tag`; its commit is sent along, so a host that does not
   * know the tag yet never creates it on its default branch. Only where
   * `HostRepoInfo.capabilities.releases` (GitHub, GitLab, Gitea/Forgejo); elsewhere
   * `host_unsupported` before anything is sent. `name` empty = the tag. Errors: `name_exists`
   * (a release for the tag exists), `not_found` (no such local tag), `not_allowed`, host errors.
   */
  releaseCreate(input: R & { tag: string; name: string; body: string; prerelease: boolean; remote?: string | null }): Promise<HostRelease>;

  // --- Statistics -----------------------------------------------------------------------------
  /**
   * Statistics of the history of `range.ref` as a job: `job:progress` with the phases `history`
   * and `blame`, cancellable via `jobCancel`. Only reads. Cached per tip commit and period
   * (`cached: true`). `HEAD` without a commit, or nothing committed up to `to` → empty statistics
   * (`tip: null`); unknown ref → `not_found`; `from`/`to` not ISO-8601 or `from` after `to` → `not_allowed`.
   */
  statsCompute(input: R & { jobId: string; range: StatsRange }): Promise<RepoStats>;

  // --- AI (one provider for all profiles; settings are `Settings.ai*` via settingsSet) ----
  /** State (`unset`/`off`/`on`), chosen provider and model, whether it is connected, key hint, price, notice. */
  aiStatus(): Promise<AiStatus>;
  /** Stores the key in the keychain under `llm:<provider>`; success only after reading it back. `not_allowed` for local providers or a value that is no key. */
  aiKeySet(input: { provider: AiProviderKind; key: string }): Promise<AiStatus>;
  /** Removes the key; success only if it is really gone (`io` otherwise). */
  aiKeyRemove(input: { provider: AiProviderKind }): Promise<AiStatus>;
  /**
   * "Check": lists the models with the entered values (`key`/`baseUrl` null = the stored ones); stores
   * no key. For a compatible service with `model` it also probes and remembers the structured mode.
   * Job under `jobId` (cancellable). Errors: `ai_not_configured` (no key/address, key rejected),
   * `ai_provider_unavailable`, `not_allowed` (`http://` outside this computer), `cancelled`, `timeout`.
   */
  aiModels(input: {
    jobId: string;
    provider: AiProviderKind;
    baseUrl: string | null;
    key: string | null;
    model: string | null;
  }): Promise<AiModelList>;
  /** Clears the one-time notice after the update ("Set up …" or "Close"). */
  aiIntroDismiss(): Promise<AiStatus>;
  /**
   * "What is sent?": the exact text for `feature` from `input`, the files left out and the confirmations
   * that would be asked – sends nothing, works in every state. `locale` = `locale()` of the UI.
   * Errors: `repo_untrusted`, `not_found`.
   */
  aiPreview(input: R & { feature: AiFeature; input: AiInput; locale: string }): Promise<AiPreview>;
  /** "Send" in the preview: approves exactly this text (`fingerprint`) for the next request within 10 minutes; first use and repository are remembered, `large`/`cost` only with `dontAskAgain`, `limit` never. */
  aiPreviewConfirm(input: {
    repoId: Id | null;
    feature: AiFeature;
    fingerprint: string;
    triggers: AiAskTrigger[];
    dontAskAgain: boolean;
  }): Promise<void>;
  /** "Ask again everywhere": forgets every given confirmation. */
  aiPreviewReset(): Promise<void>;
  /**
   * Review before a push (6.2): asks the AI provider about debug output, commented-out code and
   * likely mistakes in what a `push` with these arguments would send (same target rules and errors:
   * `no_upstream`, `no_remote`, `not_found`). Hints only; keys come from the local scan. Nothing
   * outgoing → `commits: 0`, no request. Errors like every AI request (`ai_disabled`, `not_allowed`
   * before "What is sent?" with `{ kind: "outgoing_changes" }` was confirmed, `cancelled` via `jobCancel`).
   */
  aiPushReview(
    input: R & { jobId: string; branch: string | null; remote: string | null; remoteBranch: string | null; locale: string },
  ): Promise<AiPushReview>;
  /** This month's usage (numbers only). */
  aiUsage(): Promise<AiUsageSummary>;

  // --- Release notes ----------------------------------------------------------------------
  /**
   * The commits after `from` (null: the nearest earlier tag, tags on `to` itself left out) up to
   * `to` (null: HEAD), without merges – for "12 commits since v1.1.0". No AI, no network; works in
   * every AI state. `included` is at most 300 here. `not_found` for unknown refs or a leading "-".
   */
  releaseNotesRange(input: R & { from: string | null; to: string | null }): Promise<ReleaseNotesRange>;
  /**
   * Writes release notes with the AI provider as job `jobId` (`jobCancel` cancels). Errors as for
   * every AI request (`ai_disabled`, `ai_not_configured`, `not_allowed` before the confirmation of
   * "What is sent?", `ai_invalid_answer`, `timeout` …). Without commits: empty `markdown`, nothing sent.
   */
  aiReleaseNotes(input: R & { jobId: string; from: string | null; to: string | null; locale: string }): Promise<ReleaseNotes>;
  /**
   * Inserts a section "## [<version>] - <date>" (style of the file) with `notes` into CHANGELOG.md
   * of the working directory, created if missing – a normal, uncommitted change. `date`:
   * "YYYY-MM-DD". Errors: `name_exists` (the version has a section), `not_allowed` (version, date,
   * a symbolic link, not UTF-8), `empty_message`, `io`.
   */
  changelogInsert(input: R & { version: string; date: string; notes: string }): Promise<ChangelogInsertResult>;
  /**
   * “Explain intent” in the conflict tool: what both sides of every conflict block
   * wanted (block texts, commit messages of both sides, pull request texts if a host account is
   * connected) and a proposed text per block. `blocks`: the conflict blocks of the tool's model as
   * line ranges, in order; the core reads the text itself from the index. A job (`jobCancel`).
   * Errors: the AI codes, `not_found` (no open conflict), `not_allowed` (file excluded from AI,
   * binary or one-sided, ranges out of date), `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiConflictIntent(input: R & { jobId: string; path: string; blocks: ConflictBlockRange[]; locale: string }): Promise<ConflictIntent>;
  // --- Search by meaning ---
  /** The way of the search by meaning for this repository and the size of its index – sends nothing. */
  aiSemanticStatus(input: R): Promise<AiSemanticStatus>;
  /**
   * Search by meaning as job `jobId` (`job:progress` phase `index` while the index grows; `jobCancel`).
   * Confirm `aiPreview` with `{ kind: "semantic_search", query }` first when it asks. Errors: `ai_disabled`,
   * `ai_not_configured`, `ai_provider_unavailable`, `ai_invalid_answer`, `ai_refused`, `ai_limit_reached`,
   * `not_allowed` (not confirmed, empty question), `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiSemanticSearch(input: R & { jobId: string; query: string; locale: string }): Promise<AiSemanticResult>;
  /** Background growth after fetch/commit: nothing before the first search, never a question (`waiting`). */
  aiSemanticIndexUpdate(input: R & { jobId: string }): Promise<AiSemanticIndexUpdate>;
  /** "Delete index": every repository and model; returns the number of indexes removed. */
  aiSemanticIndexDelete(): Promise<number>;
  /**
   * Title and description of a pull request from the commits of `source` that `target`
   * does not have (full ref names: `refs/heads/…`, `refs/remotes/<remote>/…`). Fills the repository's
   * template (all its headings stay) and adds "Closes #n" for host issues of the commits. Job `jobId`
   * (cancellable). Show and confirm `aiPreview` with `{ kind: "pr_description", source, target }`
   * first. Errors: `ai_disabled`, `ai_not_configured`, `ai_provider_unavailable`, `ai_invalid_answer`,
   * `ai_refused`, `ai_limit_reached`, `ai_too_large`, `not_allowed` (not confirmed, or no commits to
   * describe), `not_found` (ref), `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiPrDescription(input: R & { jobId: string; source: string; target: string; locale: string }): Promise<AiPrDescription>;
  /**
   * 8.2: a fix for one review thread – the AI's replacement for the commented lines at the pull
   * request's newest commit, checked by the core (only the thread's file, only lines of the excerpt it
   * saw; the patch is built by the core) together with the commit it is a fixup for. Nothing is written.
   * Show and confirm `aiPreview` with `{ kind: "review_fix", number, threadId }` first. Job `jobId`
   * (cancellable). Errors: `ai_disabled`, `ai_not_configured`, `ai_provider_unavailable`,
   * `ai_invalid_answer`, `ai_refused`, `ai_limit_reached`, `ai_too_large`, `not_allowed` (not confirmed,
   * outdated thread, file excluded or not changed by the pull request), `not_found` (thread, or the pull
   * request's commits not fetched), host errors, `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiReviewFix(input: R & { jobId: string; number: number; threadId: string; locale: string }): Promise<AiReviewFix>;
  /**
   * "Write" in the commit form: a commit message for the staged changes – a draft, never
   * committed. Built exactly like `aiPreview` with `{ kind: "commit_message" }`, so a confirmation
   * given there holds. Job under `jobId` (`jobCancel` → `cancelled`). Errors: `nothing_to_commit`
   * (nothing staged), `ai_disabled`, `ai_not_configured`, `ai_provider_unavailable`, `ai_invalid_answer`,
   * `ai_refused`, `ai_limit_reached`, `ai_too_large`, `not_allowed` (not confirmed), `repo_untrusted`,
   * `timeout`, `cancelled`.
   */
  aiCommitMessage(input: R & { jobId: string; locale: string }): Promise<AiCommitMessage>;
  /**
   * Setup dialog: Claude Code, Codex and opencode with version, path and sign-in, Ollama /
   * LM Studio on this computer and the providers with a stored key – about two seconds at most, sends
   * nothing. Remembers the found programs.
   */
  aiDetect(): Promise<AiDetection>;
  /**
   * “Sign in in the terminal”: a terminal in this repository's tab runs the tool's own sign-in in an empty
   * folder of the app (never the repository); returns the terminal ID. Errors: `not_allowed` (not a
   * command-line tool, more than 16 terminals), `ai_not_configured` (tool not found), `unsupported` (batch shim).
   */
  aiCliLogin(input: R & { provider: AiProviderKind; cols: number; rows: number }): Promise<Id>;
  // --- Git in plain language -----------------------------------------------
  /**
   * A sentence → a checked plan of allowed steps. The AI request runs as job `jobId` (cancel with
   * `jobCancel`), the check as job `${jobId}:check`. Nothing in the repository changes. Errors as
   * for every AI request (`ai_*`); more than 10 steps: `ai_invalid_answer` with "plan too long".
   */
  aiPlan(input: R & { jobId: string; text: string; locale: string }): Promise<PlanPreview>;
  /** Checks (edited) steps again: arguments, conflicts, expected state. Sends nothing. */
  aiPlanCheck(input: R & { jobId: string; steps: PlanStep[] }): Promise<PlanPreview>;
  /**
   * Runs a checked plan step by step as job `jobId` (`job:progress` line "n/total"). `confirmed`:
   * indexes of the outward steps the user confirmed one by one. `stale_state` when `expect` no longer
   * holds; `not_allowed` for an unconfirmed outward step or a plan that cannot run.
   */
  aiPlanRun(input: R & { jobId: string; text: string; steps: PlanStep[]; expect: string; confirmed: number[] }): Promise<PlanRunResult>;

  // --- Stacked pull requests --------------------------------------
  /**
   * The commits of `branch` that `base` (full ref: `refs/heads/…`, `refs/remotes/…`) does not have,
   * oldest first, and the parts `cuts` makes of them (empty = one part), with branch names
   * `<branch>-<n>-<name>` and why a name can't be used. Creates nothing. Errors: `invalid_name`,
   * `not_found`, `not_allowed` (base, merge commits, no commits, more than 100, invalid cuts),
   * `repo_untrusted`.
   */
  stackPlan(input: R & { branch: string; base: string; cuts: StackCut[] }): Promise<StackPlan>;
  /**
   * Creates the branches of the plan for `cuts` without a checkout, in one ref transaction, and
   * links them in the config; one undo step removes them together. `expectedBase`/`expectedTip`: the
   * tips the plan showed (`stale_state` if they moved). Errors: everything of `stackPlan`,
   * `name_exists`, `invalid_name`, `stale_state`.
   */
  stackCreate(input: R & { branch: string; base: string; cuts: StackCut[]; expectedBase: Sha; expectedTip: Sha }): Promise<StackStatus>;
  /** The stack `branch` is a part of (from the parent links in the repository's config); null if it is no part. */
  stackStatus(input: R & { branch: string }): Promise<StackStatus | null>;
  /**
   * "Restack": rebases the lowest part that no longer contains the part below it – and everything
   * above it – onto that part with `--update-refs`, like `rebaseStart` (checks the top part out here).
   * Parts checked out in a worktree stay behind (`StackRestack.leftBehind`). `expectedTop`: the top
   * part's tip the view showed. Errors: `not_found` (no part), `not_allowed` (up to date, blocked),
   * `stale_state`, everything of `rebaseStart`.
   */
  stackRestack(input: R & { branch: string; expectedTop: Sha }): Promise<OpResult>;
  /**
   * Pushes every part in one atomic push (`--atomic`: all arrive or none) and records each part's
   * upstream. `force`: every ref only with `--force-with-lease` against `expected` (after a restack;
   * required then, one remote tip per part as shown, null = not on the remote). Result: one line
   * per part (`status: "multi"`; a single part: as `push`). Job `jobId` (cancellable). Errors:
   * `not_allowed`, `invalid_name`, everything of `push`. The secret scan runs as for `push`
   * (`secrets_found`); `acceptedSecrets` as there.
   */
  stackPush(
    input: R & {
      jobId: string;
      branches: string[];
      remote: string;
      force: boolean;
      expected?: (Sha | null)[] | null;
      acceptedSecrets?: string[] | null;
    },
  ): Promise<PushResult>;
  /**
   * Opens the pull requests of `parts[from..]` one after the other, each targeting the part below it
   * (the first one `target`, the base's branch name on the host). Titles and branches are checked
   * before anything is sent; the first failure stops the rest (`failed`, with its part number from 1).
   * Errors (nothing sent): `not_allowed`, `invalid_name`, `not_found`, `empty_message`.
   */
  stackPrsCreate(input: R & { target: string; parts: StackPrPart[]; from: number; remote?: string | null }): Promise<StackPrOutcome>;
  /**
   * "Check each part": runs the repository's test command (Settings › Project) on the tip of every
   * planned part, each in a temporary worktree `<repo>.agents/stack-check-<n>` that is removed
   * afterwards. Job `jobId` (cancellable, progress "Checking part n of m"). Errors: `not_allowed`
   * (no test command), `path_exists` (a foreign folder of that name), `cancelled`, everything of
   * `stackPlan`; a part that runs too long is `timed_out`.
   */
  stackCheck(input: R & { jobId: string; branch: string; base: string; cuts: StackCut[] }): Promise<StackCheckResult[]>;
  /**
   * Where to cut `branch` above `base` (full ref) into stacked pull requests – parts with
   * the number of their last commit, a name for the branch, a pull request title and a reason. A
   * suggestion only. Job `jobId` (cancellable). Show and confirm `aiPreview` with
   * `{ kind: "stack_split", branch, base }` first. Errors: `ai_disabled`, `ai_not_configured`,
   * `ai_provider_unavailable`, `ai_invalid_answer`, `ai_refused`, `ai_limit_reached`, `ai_too_large`,
   * `not_allowed` (not confirmed, merges, no commits), `not_found`, `repo_untrusted`, `cancelled`, `timeout`.
   */
  aiStackSplit(input: R & { jobId: string; branch: string; base: string; locale: string }): Promise<AiStackSplit>;
}

/** Unsubscribes an event subscription; `ready` resolves as soon as the subscription is in place at the core. */
export type Unsubscribe = (() => void) & { ready: Promise<void> };

/** Events the core sends to one window only (`emit_to`): they are heard through `onWindow`. */
export type WindowEventName = "credential:request" | "app:open_request" | "app:close_requested";

/** What does not go through a core command but through the window. */
export interface CoreSystem {
  /** The operating system's folder dialog. null on cancel. */
  pickFolder(input: { title: string; defaultPath?: string }): Promise<string | null>;
  pickFile(input: { title: string; defaultPath?: string }): Promise<string | null>;
  /**
   * Subscribe to an event; the return value unsubscribes. Whoever must not miss an event (e.g. before
   * `terminalOpen`) first waits for `ready`: `const stop = core.on(…); await stop.ready;`.
   */
  on<E extends Exclude<keyof CoreEvents, WindowEventName>>(event: E, handler: (payload: CoreEvents[E]) => void): Unsubscribe;
  /** Like `on`, for an event addressed to this window alone. */
  onWindow<E extends WindowEventName>(event: E, handler: (payload: CoreEvents[E]) => void): Unsubscribe;
  /** Files and folders dropped onto this window from outside the app. */
  onPathsDropped(handler: (paths: string[]) => void): Unsubscribe;
  /** This window's label (`"main"` outside Tauri); any window may be gone, `"main"` included. */
  windowLabel(): string;
  /**
   * Operating system notification. Asks for permission the first time. false if it
   * is denied or the system cannot show one – not an error. A click on the
   * notification cannot be intercepted.
   */
  notify(input: { title: string; body: string }): Promise<boolean>;
  /** Whether notifications are allowed; `default` = not asked yet. Does not ask. */
  notifyPermission(): Promise<"granted" | "denied" | "default">;
  /** Text from the clipboard, without the WebView's prompt; empty if there is no text there. */
  clipboardRead(): Promise<string>;
}

export type Core = CoreCommands & CoreSystem;

/** All command names – the Rust core registers exactly these (in snake_case). */
export type CommandName = keyof CoreCommands;

export type { Ref };
