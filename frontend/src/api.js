import { parseSkills } from "../matching.js";

const roleColors = new Set(["violet", "blue", "green", "coral", "amber", "slate"]);
const roleTypes = new Map([["internship", "Internship"], ["placement", "Placement"]]);
const applicationStatuses = new Map([
  ["APPLIED", "Applied"],
  ["SKILL_GAP_PREP", "Skill gap preparation"],
  ["SHORTLISTED", "Shortlisted"],
  ["REJECTED", "Rejected"],
  ["OFFERED", "Offered"],
]);
const maximumResumeBytes = 5 * 1024 * 1024;
const requestTimeout = 12_000;
const uploadTimeout = 60_000;

function isText(value) {
  return typeof value === "string" && Boolean(value.trim());
}

function normalizeId(value) {
  if (Number.isSafeInteger(value)) return String(value);
  return isText(value) && !/[\u0000-\u001f\u007f]/.test(value) ? value : null;
}

function isSkillList(value) {
  return Array.isArray(value) && value.every(skill => typeof skill === "string");
}

function normalizeProfile(profile) {
  if (!isText(profile?.name) || typeof profile.program !== "string" || typeof profile.year !== "string" || !isSkillList(profile.skills)) {
    throw new Error("The API returned an invalid student profile.");
  }
  const { name, program, year, skills } = profile;
  const academicScore = profile.academicScore == null ? "" : String(profile.academicScore);
  const academicScoreType = profile.academicScoreType === "PERCENTAGE" ? "PERCENTAGE" : "CGPA";
  if (academicScore && (!Number.isFinite(Number(academicScore)) || !profile.academicScoreType
    || !["CGPA", "PERCENTAGE"].includes(profile.academicScoreType))) {
    throw new Error("The API returned an invalid academic score.");
  }
  return {
    name: name.trim(), program: program.trim(), year: year.trim(), skills,
    academicScore, academicScoreType,
    demo: profile.demo === true, authenticated: profile.authenticated === true,
    ...(isText(profile.resumeName) ? { resumeName: profile.resumeName } : {}),
  };
}

function normalizeOpportunities(records) {
  if (!Array.isArray(records)) throw new Error("The API returned an invalid opportunity list.");
  const transportIds = new Map();
  const opportunities = [];
  let invalidOpportunityCount = 0;
  for (const role of records) {
    const id = normalizeId(role?.id);
    const company = role?.company ?? role?.companyName;
    const csv = role?.requiredSkillsCsv;
    const skills = role?.skills ?? (csv == null ? [] : typeof csv === "string" ? parseSkills(csv) : null);
    if (id === null || transportIds.has(id) || !isText(role.title) || !isText(company) || !isSkillList(skills)) {
      invalidOpportunityCount++;
      continue;
    }
    transportIds.set(id, role.id);
    const initials = company.trim().split(/\s+/).slice(0, 2)
      .map(word => Array.from(word)[0]).join("").toUpperCase();
    const rawType = role.type ?? role.opportunityType;
    const type = isText(rawType) ? rawType.trim() : "Opportunity";
    opportunities.push({
      id,
      title: role.title.trim(),
      company: company.trim(),
      skills,
      color: roleColors.has(role.color) ? role.color : "slate",
      initials: isText(role.initials) ? role.initials : initials,
      location: isText(role.location) ? role.location : "",
      mode: isText(role.mode) ? role.mode : "",
      type: roleTypes.get(type.toLowerCase()) ?? type,
      description: isText(role.description) ? role.description : "",
      applyBy: isText(role.applyBy) ? role.applyBy : "",
      compensationText: isText(role.compensationText) ? role.compensationText : "",
    });
  }
  return { opportunities, transportIds, invalidOpportunityCount };
}

export function validateResume(file) {
  if (!(file instanceof File)) return "Choose a résumé before submitting.";
  if (!/\.(pdf|docx)$/i.test(file.name)) return "Choose a PDF or DOCX résumé.";
  if (file.size === 0) return "Choose a résumé file that is not empty.";
  if (file.size > maximumResumeBytes) return "Choose a résumé that is 5 MB or smaller.";
  return "";
}

function normalizeApplication(application) {
  const id = normalizeId(application?.id);
  const roleId = normalizeId(application?.opportunityId);
  if (id === null || roleId === null) throw new Error("The API returned an invalid application.");
  const status = isText(application.status) ? application.status : "Submitted";
  const submittedAt = application.submittedAt ?? application.appliedAt;
  return {
    id,
    roleId,
    status: applicationStatuses.get(status) ?? status,
    submittedAt: isText(submittedAt) ? submittedAt : "",
    ...(isText(application.resumeName) ? { resumeName: application.resumeName } : {}),
  };
}

function normalizeApplications(records) {
  if (!Array.isArray(records)) throw new Error("The API returned an invalid application list.");
  return records.map(normalizeApplication);
}

export function createApiClient(baseUrl = "", fetchImplementation = globalThis.fetch) {
  const base = baseUrl.trim().replace(/\/+$/, "");
  let authenticated = false;

  async function request(path, { method = "GET", body, form, multipart, signal, csrf } = {}) {
    const headers = { Accept: "application/json", ...csrf };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (form) headers["Content-Type"] = "application/x-www-form-urlencoded";

    if (signal?.aborted) throw signal.reason;
    const controller = new AbortController();
    const abortFromCaller = () => controller.abort(signal.reason);
    signal?.addEventListener("abort", abortFromCaller, { once: true });
    const timeoutMessage = multipart
      ? "The résumé upload timed out. Try again."
      : "The PlaceMate API did not respond in time.";
    const timeout = multipart ? uploadTimeout : requestTimeout;
    const timer = setTimeout(() => controller.abort(new DOMException(timeoutMessage, "TimeoutError")), timeout);

    let response;
    let result;
    try {
      response = await fetchImplementation(`${base}${path}`, {
        method,
        credentials: "same-origin",
        headers,
        body: multipart ?? form ?? JSON.stringify(body),
        signal: controller.signal,
      });
      result = await response.json().catch(() => null);
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (controller.signal.aborted || error?.name === "TimeoutError") throw new Error(timeoutMessage);
      throw new Error("Could not connect to the PlaceMate API.");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abortFromCaller);
    }
    if (signal?.aborted) throw signal.reason;
    if (controller.signal.aborted) throw new Error(timeoutMessage);
    if (response.ok) return result;

    const genericServerMessages = new Set([
      "internal server error",
      "500 internal server error",
      "the server encountered an error",
    ]);
    const message = [result?.error, result?.detail, result?.message, result?.title]
      .find(value => isText(value)
        && !genericServerMessages.has(value.trim().replace(/[.:]+$/, "").toLowerCase()));
    const fallback = multipart && response.status >= 500
      ? "PlaceMate could not save this résumé. Try again. If it continues, contact the workspace administrator."
      : `The API request failed (HTTP ${response.status}).`;
    const error = new Error(message || fallback);
    error.status = response.status;
    throw error;
  }

  async function csrfHeader() {
    const csrf = await request("/api/csrf");
    if (!/^X-(CSRF|XSRF)-TOKEN$/i.test(csrf?.headerName ?? "") || !isText(csrf?.token)) {
      throw new Error("Could not verify the PlaceMate session.");
    }
    return { [csrf.headerName]: csrf.token };
  }

  async function signIn(email, password) {
    const csrf = await csrfHeader();
    const form = new URLSearchParams({ username: email.trim().toLowerCase(), password });
    await request("/api/login", { method: "POST", form, csrf });
  }

  async function signUp(account) {
    const csrf = await csrfHeader();
    await request("/api/register", { method: "POST", body: account, csrf });
  }

  async function signOut() {
    const csrf = await csrfHeader();
    await request("/api/logout", { method: "POST", csrf });
    authenticated = false;
  }

  async function listApplications({ signal } = {}) {
    return normalizeApplications(await request("/api/applications", { signal }));
  }

  let transportIds = new Map();

  async function loadWorkspace({ signal } = {}) {
    const [catalog, profile, applications] = await Promise.all([
      request("/api/opportunities", { signal }).then(normalizeOpportunities),
      request("/api/me", { signal }).then(normalizeProfile),
      listApplications({ signal }),
    ]);
    authenticated = profile.authenticated;
    transportIds = catalog.transportIds;
    return { opportunities: catalog.opportunities, invalidOpportunityCount: catalog.invalidOpportunityCount, profile, applications };
  }

  async function saveProfile(profileFields) {
    const csrf = authenticated ? await csrfHeader() : undefined;
    return normalizeProfile(await request("/api/me", { method: "PATCH", body: profileFields, csrf }));
  }

  async function saveProfileResume(resume) {
    const problem = validateResume(resume);
    if (problem) throw new Error(problem);
    const multipart = new FormData();
    multipart.set("resume", resume);
    const csrf = authenticated ? await csrfHeader() : undefined;
    const profile = normalizeProfile(await request("/api/me/resume", { method: "PUT", multipart, csrf }));
    if (!profile.resumeName) throw new Error("The API did not confirm the saved résumé.");
    return profile.resumeName;
  }

  async function removeProfileResume() {
    const csrf = authenticated ? await csrfHeader() : undefined;
    await request("/api/me/resume", { method: "DELETE", csrf });
  }

  async function submitApplication(opportunityId, resume, { useProfileResume = false } = {}) {
    const id = normalizeId(opportunityId);
    if (id === null) throw new Error("A valid opportunity is required to submit an application.");
    if (useProfileResume && resume) throw new Error("Choose one résumé for the application.");
    const multipart = new FormData();
    multipart.set("opportunityId", String(transportIds.get(id) ?? opportunityId));
    if (useProfileResume) {
      multipart.set("useProfileResume", "true");
    } else {
      const problem = validateResume(resume);
      if (problem) throw new Error(problem);
      multipart.set("resume", resume);
    }
    const csrf = authenticated ? await csrfHeader() : undefined;
    const application = normalizeApplication(await request("/api/applications", {
      method: "POST", multipart, csrf,
    }));
    if (application.roleId !== id) throw new Error("The API returned an application for a different role.");
    return application;
  }

  return { loadWorkspace, saveProfile, saveProfileResume, removeProfileResume, submitApplication, listApplications, signIn, signUp, signOut };
}
