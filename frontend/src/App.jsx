import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { parseSkills } from "../matching.js";
import { createApiClient } from "./api.js";
import { AuthScreen } from "./Auth.jsx";
import { pageLabels, Shell } from "./Shell.jsx";
import { EmptyState, Heading, RoleDetails, WorkspacePage } from "./views.jsx";

const api = createApiClient();
const textFields = ["name", "program", "year"];
const profileFields = [...textFields, "skills", "academicScore", "academicScoreType"];
const targetKey = "placemate-target-role";
const themeKey = "placemate-theme";

function currentPage() {
  const route = window.location.hash.slice(1);
  return Object.hasOwn(pageLabels, route) ? route : "overview";
}

function currentAuthMode() {
  return window.location.hash === "#signup" ? "signup" : "signin";
}

function readTarget() {
  try {
    return localStorage.getItem(targetKey)
      || JSON.parse(localStorage.getItem("placemate-demo-v1"))?.targetId;
  } catch {
    return undefined;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Preferences still work for the current page when storage is unavailable.
  }
}

export function App() {
  const [page, setPage] = useState(currentPage);
  const [workspace, setWorkspace] = useState({ status: "loading" });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  const [targetId, setTargetId] = useState(readTarget);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("All roles");
  const [draft, setDraft] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileResumeAction, setProfileResumeAction] = useState("");
  const [profileResumeError, setProfileResumeError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [applicationError, setApplicationError] = useState("");
  const [submittingApplication, setSubmittingApplication] = useState(false);
  const [toast, setToast] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [sessionSuccess, setSessionSuccess] = useState("");
  const [authMode, setAuthMode] = useState(currentAuthMode);
  const [sessionBusy, setSessionBusy] = useState(false);

  const mainRef = useRef(null);
  const menuRef = useRef(null);
  const restoreMenuFocus = useRef(false);
  const dialogRef = useRef(null);
  const dialogSession = useRef(null);
  const lastPage = useRef(page);
  const pendingFocus = useRef(null);
  const focusAfterLoad = useRef(false);
  const pageAnimation = useRef(null);
  const saving = useRef(false);
  const editingResume = useRef(false);
  const changingSession = useRef(false);
  const submitting = useRef(false);
  const toastTimer = useRef(null);
  const motionPreference = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api.loadWorkspace({ signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return;
      focusAfterLoad.current = mainRef.current.contains(document.activeElement);
      setWorkspace({ status: "ready", ...data });
    }, error => {
      if (controller.signal.aborted) return;
      focusAfterLoad.current = mainRef.current.contains(document.activeElement);
      if (error.status === 401 || error.status === 403) {
        setSessionError(error.status === 403 ? "Sign in with a student account to open this workspace." : "");
        setWorkspace({ status: "signin" });
      } else {
        setWorkspace({ status: "error", error: error.message });
      }
    });
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionPreference.current = motion;
    const handleMotion = () => {
      if (motion.matches) pageAnimation.current?.cancel();
    };
    const handleHash = () => {
      setMenuOpen(false);
      closeRole();
      if (window.location.hash === "#signup" || window.location.hash === "#signin") {
        setAuthMode(currentAuthMode());
        setSessionError("");
        setSessionSuccess("");
      }
      setPage(currentPage());
    };
    const handleEscape = event => {
      if (event.key === "Escape" && menuRef.current?.getAttribute("aria-expanded") === "true") closeMenu();
    };
    const mobile = window.matchMedia("(max-width: 55rem)");
    const handleResize = () => { if (!mobile.matches) setMenuOpen(false); };
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("keydown", handleEscape);
    motion.addEventListener("change", handleMotion);
    mobile.addEventListener("change", handleResize);
    return () => {
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("keydown", handleEscape);
      motion.removeEventListener("change", handleMotion);
      mobile.removeEventListener("change", handleResize);
      pageAnimation.current?.cancel();
      clearTimeout(toastTimer.current);
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue("--canvas").trim();
  }, [theme]);

  useLayoutEffect(() => {
    const modal = dialogRef.current;
    if (dialog && !modal.open) modal.showModal();
    if (!dialog && modal.open) modal.close();
  }, [dialog]);

  useLayoutEffect(() => {
    document.title = workspace.status === "signin"
      ? `${authMode === "signup" ? "Create account" : "Sign in"} | PlaceMate`
      : `${pageLabels[page]} | PlaceMate`;
    if (page === lastPage.current) return;
    lastPage.current = page;
    const selector = pendingFocus.current?.page === page ? pendingFocus.current.selector : "h1";
    pendingFocus.current = null;
    window.scrollTo(0, 0);
    const content = mainRef.current;
    (content.querySelector(selector) ?? content.querySelector("h1"))?.focus();
    pageAnimation.current?.cancel();
    if (motionPreference.current?.matches) return;
    pageAnimation.current = content.animate?.([
      { opacity: 0.65, transform: "translateY(8px)" },
      { opacity: 1, transform: "translateY(0)" },
    ], { duration: 230, easing: "cubic-bezier(0.22, 0.68, 0.36, 1)" });
  }, [page, authMode, workspace.status]);

  useLayoutEffect(() => {
    if (!focusAfterLoad.current) return;
    focusAfterLoad.current = false;
    (mainRef.current?.querySelector("h1") ?? document.querySelector(".auth-intro h1"))?.focus();
  }, [workspace.status, authMode]);

  function announce(message) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 4800);
  }

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    savePreference(themeKey, nextTheme);
  }

  function closeMenu() {
    restoreMenuFocus.current = true;
    setMenuOpen(false);
  }

  useLayoutEffect(() => {
    if (!menuOpen && restoreMenuFocus.current) {
      restoreMenuFocus.current = false;
      menuRef.current?.focus();
    }
  }, [menuOpen]);

  function navigate(route, selector = "h1") {
    if (currentPage() === route && window.location.hash === `#${route}`) {
      if (menuOpen) closeMenu();
      window.scrollTo(0, 0);
      mainRef.current.querySelector(selector)?.focus();
      return;
    }
    pendingFocus.current = { page: route, selector };
    window.location.hash = route;
  }

  function navigateSidebar(event, route) {
    if (route === page && menuOpen && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      closeMenu();
      window.scrollTo(0, 0);
    }
  }

  function browseOpportunities(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setSearchQuery("");
    setSelectedType("All roles");
    navigate("opportunities");
  }

  function selectRole(id) {
    setTargetId(id);
    savePreference(targetKey, id);
  }

  function openRole(role) {
    const session = { role };
    dialogSession.current = session;
    setApplicationError("");
    setDialog(session);
  }

  function closeRole() {
    dialogSession.current = null;
    setDialog(null);
  }

  function reloadWorkspace() {
    closeRole();
    setMenuOpen(false);
    setDraft(null);
    setProfileError("");
    setProfileResumeError("");
    focusAfterLoad.current = true;
    setWorkspace({ status: "loading" });
    setLoadAttempt(attempt => attempt + 1);
  }

  function enterWorkspace() {
    if (window.location.hash === "#signup" || window.location.hash === "#signin") {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#overview`);
      setPage("overview");
    }
    setAuthMode("signin");
    setSessionSuccess("");
    reloadWorkspace();
  }

  async function signIn(event) {
    event.preventDefault();
    if (changingSession.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    form.elements.namedItem("password").value = "";
    changingSession.current = true;
    setSessionBusy(true);
    setSessionError("");
    setSessionSuccess("");
    try {
      await api.signIn(String(data.get("email") ?? "").trim(), String(data.get("password") ?? ""));
      enterWorkspace();
    } catch (error) {
      setSessionError(error.status === 401 ? "Check your email and password and try again." : error.message);
    } finally {
      changingSession.current = false;
      setSessionBusy(false);
    }
  }

  async function signUp(event) {
    event.preventDefault();
    if (changingSession.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const confirmation = String(data.get("confirmPassword") ?? "");
    form.elements.namedItem("password").value = "";
    form.elements.namedItem("confirmPassword").value = "";
    setSessionError("");
    setSessionSuccess("");

    if (password !== confirmation) {
      setSessionError("Those passwords do not match.");
      form.elements.namedItem("confirmPassword").focus();
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setSessionError("Use a password of up to 72 UTF-8 bytes.");
      return;
    }

    changingSession.current = true;
    setSessionBusy(true);
    let accountCreated = false;
    try {
      await api.signUp({ name, email, password });
      accountCreated = true;
      setAuthMode("signin");
      await api.signIn(email, password);
      enterWorkspace();
    } catch (error) {
      if (accountCreated) {
        setSessionSuccess("Your account is ready. Sign in with your new email and password.");
        setSessionError("");
      } else {
        setSessionError(error.status === 409
          ? "An account with this email already exists. Sign in instead."
          : error.message);
      }
      setAuthMode("signin");
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#signin`);
    } finally {
      changingSession.current = false;
      setSessionBusy(false);
    }
  }

  async function signOut() {
    if (changingSession.current || saving.current || submitting.current || editingResume.current) return;
    changingSession.current = true;
    setSessionBusy(true);
    try {
      await api.signOut();
      setAuthMode("signin");
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#signin`);
      setPage("overview");
      reloadWorkspace();
    } catch (error) {
      announce(error.message);
    } finally {
      changingSession.current = false;
      setSessionBusy(false);
    }
  }

  async function applyToRole(resume, { useProfileResume = false } = {}) {
    const session = dialogSession.current;
    if (!session || submitting.current || (useProfileResume && editingResume.current)
      || workspace.applications.some(item => item.roleId === session.role.id)) return;
    const { role } = session;
    submitting.current = true;
    setSubmittingApplication(true);
    setApplicationError("");
    try {
      const application = await api.submitApplication(role.id, resume, { useProfileResume });
      setWorkspace(current => current.status === "ready" ? {
        ...current,
        applications: [application, ...current.applications.filter(item => item.roleId !== role.id)],
      } : current);
      announce(workspace.profile.demo ? "Practice application submitted." : "Application submitted.");
      if (dialogSession.current === session) {
        closeRole();
        navigate("applications");
      }
    } catch (error) {
      if (error.status === 401) {
        reloadWorkspace();
        return;
      }
      let message = error.message;
      if (error.status === 409) {
        try {
          const applications = await api.listApplications();
          setWorkspace(current => current.status === "ready" ? { ...current, applications } : current);
          if (applications.some(item => item.roleId === role.id)) {
            message = "An application for this role is already on file.";
          }
        } catch {
          message += " The application list could not be refreshed.";
        }
      }
      if (dialogSession.current === session) setApplicationError(message);
      else announce(message);
    } finally {
      submitting.current = false;
      setSubmittingApplication(false);
    }
  }

  async function updateProfileResume(file) {
    if (editingResume.current || changingSession.current) return false;
    const action = file ? "upload" : "remove";
    editingResume.current = true;
    setProfileResumeAction(action);
    setProfileResumeError("");
    try {
      let resumeName;
      if (file) resumeName = await api.saveProfileResume(file);
      else await api.removeProfileResume();
      setWorkspace(current => current.status === "ready" ? {
        ...current, profile: { ...current.profile, resumeName },
      } : current);
      announce(file ? "Résumé saved to your profile." : "Résumé removed from your profile.");
      return true;
    } catch (error) {
      if (error.status === 401) reloadWorkspace();
      else {
        setProfileResumeError(error.message);
        if (currentPage() !== "profile") announce(error.message);
      }
      return false;
    } finally {
      editingResume.current = false;
      setProfileResumeAction("");
    }
  }

  function changeDraft(field, value) {
    setDraft(current => ({
      ...(current ?? { ...workspace.profile, skills: workspace.profile.skills.join(", ") }),
      [field]: value,
    }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saving.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(profileFields.map(field => [field, String(data.get(field) ?? "")]));
    const changed = {};
    const { profile: saved } = workspace;
    for (const field of textFields) {
      if (values[field].trim() !== saved[field]) changed[field] = values[field].trim();
    }
    const parsedSkills = parseSkills(values.skills);
    if (JSON.stringify(parsedSkills) !== JSON.stringify(saved.skills)) changed.skills = parsedSkills;
    const rawScore = values.academicScore.trim();
    const scoreLimit = values.academicScoreType === "PERCENTAGE" ? 100 : 10;
    const numericScore = rawScore === "" ? null : Number(rawScore);
    if (rawScore && (!/^\d+(?:\.\d{1,2})?$/.test(rawScore)
      || !Number.isFinite(numericScore) || numericScore < 0 || numericScore > scoreLimit)) {
      setProfileError(values.academicScoreType === "PERCENTAGE"
        ? "Enter a percentage from 0 to 100, with up to two decimal places."
        : "Enter a CGPA from 0 to 10, with up to two decimal places.");
      form.elements.namedItem("academicScore").focus();
      return;
    }
    const savedScore = saved.academicScore === "" ? null : Number(saved.academicScore);
    if (numericScore !== savedScore
      || (numericScore !== null && values.academicScoreType !== saved.academicScoreType)) {
      changed.academicScore = numericScore;
      changed.academicScoreType = rawScore === "" ? null : values.academicScoreType;
    }
    const invalidField = textFields.find(field => changed[field] === "");
    if (invalidField) {
      setProfileError("Enter a value for the field you changed.");
      form.elements.namedItem(invalidField).focus();
      return;
    }
    if (Object.keys(changed).length === 0) {
      setDraft(null);
      setProfileError("");
      announce("Your profile is up to date.");
      return;
    }
    setDraft(values);
    saving.current = true;
    setSavingProfile(true);
    setProfileError("");
    try {
      const profile = await api.saveProfile(changed);
      setWorkspace(current => current.status === "ready" ? {
        ...current, profile: { ...profile, resumeName: current.profile.resumeName },
      } : current);
      setDraft(null);
      announce("Profile saved. Your skill matches are updated.");
    } catch (error) {
      if (error.status === 401) {
        reloadWorkspace();
        return;
      }
      setProfileError(error.message);
      if (currentPage() !== "profile") announce(error.message);
    } finally {
      saving.current = false;
      setSavingProfile(false);
    }
  }

  let content;
  if (workspace.status === "ready") {
    const { profile, opportunities, applications } = workspace;
    const targetRole = opportunities.find(role => role.id === targetId) ?? opportunities[0];
    content = (
      <>
        {workspace.invalidOpportunityCount > 0 && page !== "profile" && (
          <p className="notice" role="status">Some opportunities are unavailable because their details are incomplete.</p>
        )}
        <WorkspacePage
          page={page} profile={profile} opportunities={opportunities} targetRole={targetRole}
          applications={applications} selectedType={selectedType} searchQuery={searchQuery}
          onFilterChange={setSelectedType} onSearchChange={setSearchQuery} onOpenRole={openRole} onBrowse={browseOpportunities}
          onSelectRole={selectRole} onEditSkills={event => {
            event.preventDefault();
            navigate("profile", "#profile-skills");
          }} draft={draft} onDraftChange={changeDraft} savingProfile={savingProfile}
          profileError={profileError} onSaveProfile={saveProfile}
          profileResumeAction={profileResumeAction} profileResumeError={profileResumeError}
          onUploadProfileResume={updateProfileResume} onRemoveProfileResume={() => updateProfileResume(null)}
          onClearProfileResumeError={() => setProfileResumeError("")}
        />
      </>
    );
  } else {
    content = (
      <>
        <Heading title={pageLabels[page]} />
        {workspace.status === "error" ? (
          <EmptyState icon="documents" title="Could not load PlaceMate" description={workspace.error}>
            <button type="button" className="button button-primary" data-action="retry-workspace" onClick={() => {
              reloadWorkspace();
            }}>Try again</button>
          </EmptyState>
        ) : <p className="section-note" role="status">Loading PlaceMate…</p>}
      </>
    );
  }

  if (workspace.status === "signin") {
    return <AuthScreen mode={authMode} theme={theme} onToggleTheme={toggleTheme}
      error={sessionError} success={sessionSuccess} busy={sessionBusy}
      onSignIn={signIn} onSignUp={signUp} />;
  }

  return (
    <>
      <Shell page={page} profile={workspace.profile} theme={theme} toggleTheme={toggleTheme}
        menuOpen={menuOpen} toggleMenu={() => setMenuOpen(open => !open)} closeMenu={closeMenu}
        onNavigate={navigateSidebar} mainRef={mainRef} menuRef={menuRef}
        onSignOut={signOut} sessionBusy={sessionBusy || savingProfile || submittingApplication || Boolean(profileResumeAction)}>
        {content}
      </Shell>
      <dialog className="modal" id="role-dialog" aria-labelledby="dialog-title" ref={dialogRef}
        onCancel={event => { event.preventDefault(); closeRole(); }}
        onClose={event => { if (!event.currentTarget.open) closeRole(); }}>
        {dialog && (
          <RoleDetails key={dialog.role.id} role={dialog.role} profile={workspace.profile}
            applied={workspace.applications.some(item => item.roleId === dialog.role.id)}
            submitting={submittingApplication} savedResumeChanging={Boolean(profileResumeAction)}
            error={applicationError} onClose={closeRole}
            onClearApplyError={() => setApplicationError("")}
            onCompare={() => {
              selectRole(dialog.role.id);
              closeRole();
              navigate("skill-gap");
            }} onApply={applyToRole} />
        )}
      </dialog>
      <div className="toast" role="status" aria-atomic="true" id="toast" hidden={!toast}>{toast}</div>
    </>
  );
}
