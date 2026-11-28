const { randomUUID } = require("node:crypto");
const { mkdir, open, readFile, rename, rm, writeFile } = require("node:fs/promises");
const { homedir } = require("node:os");
const { dirname, join, resolve } = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const { resumeLimit, prepareResume, isSavedResume, attachment } = require("./resume.cjs");

const studentId = "student-1";
const profileFieldLimits = { name: 80, program: 100, year: 50 };
const skillTextLimit = 1000;
const bodyLimit = 16 * 1024;
const resumeBodyLimit = resumeLimit + 64 * 1024;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function profileChanges(body, normalizeSkills) {
  if (!isObject(body)) throw new ApiError(400, "Send profile fields as a JSON object.");

  const changes = {};
  for (const [field, value] of Object.entries(body)) {
    if (field === "skills") {
      if (!Array.isArray(value) || !value.every(skill => typeof skill === "string")) {
        throw new ApiError(400, "Skills must be an array of strings.");
      }
      if (value.join(",").length > skillTextLimit) {
        throw new ApiError(400, `Skills must fit within ${skillTextLimit} characters.`);
      }
      changes.skills = normalizeSkills(value);
    } else if (Object.hasOwn(profileFieldLimits, field)) {
      const limit = profileFieldLimits[field];
      const text = typeof value === "string" ? value.trim() : "";
      if (!text || text.length > limit) {
        throw new ApiError(400, `${field} must be between 1 and ${limit} characters.`);
      }
      changes[field] = text;
    } else {
      throw new ApiError(400, `Unknown profile field: ${field}.`);
    }
  }
  return changes;
}

function isSavedApplication(application) {
  return isObject(application)
    && typeof application.id === "string" && Boolean(application.id)
    && typeof application.opportunityId === "string" && Boolean(application.opportunityId)
    && application.status === "submitted"
    && typeof application.submittedAt === "string" && Number.isFinite(Date.parse(application.submittedAt))
    && (!Object.hasOwn(application, "resume") || isSavedResume(application.resume));
}

async function loadState(file, initialProfile, normalizeSkills) {
  try {
    const saved = JSON.parse(await readFile(file, "utf8"));
    const { profile, applications } = saved ?? {};
    if (!isObject(profile) || profile.id !== studentId
      || ![...Object.keys(profileFieldLimits), "skills"].every(field => Object.hasOwn(profile, field))
      || (Object.hasOwn(profile, "resume") && !isSavedResume(profile.resume))
      || !Array.isArray(applications) || !applications.every(isSavedApplication)
      || new Set(applications.map(item => item.opportunityId)).size !== applications.length) {
      throw new Error("Unexpected state format.");
    }

    const { id, resume, ...fields } = profile;
    return { profile: { id, ...profileChanges(fields, normalizeSkills), ...(resume ? { resume } : {}) }, applications };
  } catch (error) {
    if (error.code === "ENOENT") return { profile: { id: studentId, ...initialProfile }, applications: [] };
    throw new Error(`Could not read PlaceMate data at ${file}: ${error.message}`, { cause: error });
  }
}

async function writeState(file, state) {
  await mkdir(dirname(file), { recursive: true });
  const temporaryFile = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryFile, `${JSON.stringify(state, null, 2)}\n`, { flag: "wx", mode: 0o600 });
    await rename(temporaryFile, file);
  } catch (error) {
    await rm(temporaryFile, { force: true }).catch(() => {});
    throw error;
  }
}

async function lockState(file) {
  const lockFile = `${file}.lock`;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const lock = await open(lockFile, "wx", 0o600);
      return async () => {
        await lock.close();
        await rm(lockFile, { force: true });
      };
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      await delay(50);
    }
  }
  throw new ApiError(503, "Demo data is busy. Try again in a moment.");
}

function localOrigin(request) {
  const host = request.headers.host?.toLowerCase();
  const port = request.socket.localPort;
  const localHosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (port === 80) localHosts.push("127.0.0.1", "localhost");
  if (!localHosts.includes(host)) throw new ApiError(403, "Use the local PlaceMate address.");
  return new URL(`http://${host}`).origin;
}

function requireLocalPage(request, origin) {
  if ((request.headers.origin && request.headers.origin !== origin)
    || ["cross-site", "same-site"].includes(request.headers["sec-fetch-site"])) {
    throw new ApiError(403, "Use the local PlaceMate page for this request.");
  }
}

async function readBody(request, maximumSize) {
  if (Number(request.headers["content-length"]) > maximumSize) {
    throw new ApiError(413, "Request body is too large.");
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maximumSize) throw new ApiError(413, "Request body is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function readJson(request, origin) {
  requireLocalPage(request, origin);
  const contentType = request.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") throw new ApiError(415, "Send an application/json request.");
  const body = await readBody(request, bodyLimit);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new ApiError(400, "Request body is not valid JSON.");
  }
}

async function readResumeForm(request) {
  const contentType = request.headers["content-type"];
  if (contentType?.split(";")[0].trim().toLowerCase() !== "multipart/form-data") {
    throw new ApiError(415, "Send the request as multipart/form-data.");
  }
  const body = await readBody(request, resumeBodyLimit);
  try {
    return await new Response(body, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    throw new ApiError(400, "The résumé form could not be read.");
  }
}

async function requireResume(file) {
  if (!(file instanceof File) || !file.size) throw new ApiError(400, "Attach a PDF or DOCX résumé.");
  if (file.size > resumeLimit) throw new ApiError(413, "The résumé must be 5 MiB or smaller.");
  const resume = await prepareResume(file);
  if (!resume) throw new ApiError(400, "Attach a valid PDF or DOCX résumé.");
  return resume;
}

async function readApplication(request, origin) {
  requireLocalPage(request, origin);
  const form = await readResumeForm(request);
  const opportunityId = form.get("opportunityId");
  const files = form.getAll("resume");
  const profileSelections = form.getAll("useProfileResume");
  const useProfileResume = profileSelections.length === 1 && profileSelections[0] === "true";
  const uploadResume = files.length === 1 && profileSelections.length === 0;
  if (typeof opportunityId !== "string" || !opportunityId.trim() || [...form.keys()].length !== 2
    || (!uploadResume && !(useProfileResume && files.length === 0))) {
    throw new ApiError(400, "Send one opportunityId and either one résumé file or useProfileResume=true.");
  }
  const resume = uploadResume ? await requireResume(files[0]) : undefined;
  return { opportunityId, resume, useProfileResume };
}

function publicProfile({ id, name, program, year, skills, resume }) {
  return { id, name, program, year, skills, demo: true, ...(resume ? { resumeName: resume.name } : {}) };
}

function publicApplication({ id, opportunityId, status, submittedAt, resume }) {
  return { id, opportunityId, status, submittedAt, ...(resume ? { resumeName: resume.name } : {}) };
}

function json(response, status, body, headers = {}) {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  }).end(text);
}

function methodNotAllowed(response, allow) {
  return json(response, 405, { error: "Method unavailable for this endpoint." }, { Allow: allow });
}

async function createApi() {
  const [{ initialProfile, opportunities }, { normalizeSkills }] = await Promise.all([
    import("./data.mjs"),
    import("../../../frontend/matching.js"),
  ]);
  const file = resolve(process.env.PLACEMATE_STATE_FILE
    || join(process.env.LOCALAPPDATA || homedir(), "PlaceMate", "demo-state.json"));
  const readState = () => loadState(file, initialProfile, normalizeSkills);
  await readState();
  await mkdir(dirname(file), { recursive: true });

  async function updateState(update) {
    const unlock = await lockState(file);
    try {
      const current = await readState();
      const nextState = update(current);
      if (nextState !== current) await writeState(file, nextState);
      return nextState;
    } finally {
      await unlock();
    }
  }

  return async function handleApi(request, response) {
    try {
      const origin = localOrigin(request);
      const { pathname, searchParams } = new URL(`http://127.0.0.1${request.url}`);
      const { method } = request;

      if (pathname === "/api/me") {
        if (method === "GET") return json(response, 200, publicProfile((await readState()).profile));
        if (method !== "PATCH") return methodNotAllowed(response, "GET, PATCH");
        const changes = profileChanges(await readJson(request, origin), normalizeSkills);
        const saved = await updateState(current => ({ ...current, profile: { ...current.profile, ...changes } }));
        return json(response, 200, publicProfile(saved.profile));
      }

      if (pathname === "/api/me/resume") {
        requireLocalPage(request, origin);
        if (method === "GET") {
          const { resume } = (await readState()).profile;
          if (!resume) throw new ApiError(404, "Résumé not found.");
          return attachment(response, resume);
        }
        if (method === "DELETE") {
          await updateState(current => {
            if (!current.profile.resume) return current;
            const { resume, ...profile } = current.profile;
            return { ...current, profile };
          });
          return response.writeHead(204, { "Cache-Control": "no-store" }).end();
        }
        if (method !== "PUT") return methodNotAllowed(response, "GET, PUT, DELETE");
        const form = await readResumeForm(request);
        if ([...form.keys()].length !== 1) throw new ApiError(400, "Send one résumé file.");
        const resume = await requireResume(form.get("resume"));
        const saved = await updateState(current => ({ ...current, profile: { ...current.profile, resume } }));
        return json(response, 200, publicProfile(saved.profile));
      }

      if (pathname === "/api/opportunities") {
        if (method !== "GET") return methodNotAllowed(response, "GET");
        const query = (searchParams.get("q") || "").trim().toLowerCase();
        const type = (searchParams.get("type") || "").trim().toLowerCase();
        const results = opportunities.filter(role => (!type || role.type.toLowerCase() === type)
          && [role.title, role.company, role.location, role.mode, ...role.skills].join(" ").toLowerCase().includes(query));
        return json(response, 200, results);
      }

      const opportunityPath = pathname.match(/^\/api\/opportunities\/([^/]+)$/);
      if (opportunityPath) {
        if (method !== "GET") return methodNotAllowed(response, "GET");
        let id;
        try {
          id = decodeURIComponent(opportunityPath[1]);
        } catch {
          throw new ApiError(400, "Invalid opportunity ID.");
        }
        const role = opportunities.find(item => item.id === id);
        if (!role) throw new ApiError(404, "Opportunity not found.");
        return json(response, 200, role);
      }

      const resumePath = pathname.match(/^\/api\/applications\/([^/]+)\/resume$/);
      if (resumePath) {
        if (method !== "GET") return methodNotAllowed(response, "GET");
        requireLocalPage(request, origin);
        let id;
        try {
          id = decodeURIComponent(resumePath[1]);
        } catch {
          throw new ApiError(400, "Invalid application ID.");
        }
        const application = (await readState()).applications.find(item => item.id === id);
        if (!application?.resume) throw new ApiError(404, "Résumé not found.");
        return attachment(response, application.resume);
      }

      if (pathname === "/api/applications") {
        if (method === "GET") return json(response, 200, (await readState()).applications.map(publicApplication));
        if (method !== "POST") return methodNotAllowed(response, "GET, POST");
        const { opportunityId, resume, useProfileResume } = await readApplication(request, origin);
        if (!opportunities.some(role => role.id === opportunityId)) throw new ApiError(404, "Opportunity not found.");

        const saved = await updateState(current => {
          if (current.applications.some(application => application.opportunityId === opportunityId)) {
            throw new ApiError(409, "You have already applied for this opportunity.");
          }
          const submittedResume = useProfileResume ? current.profile.resume : resume;
          if (!submittedResume) throw new ApiError(400, "Add a résumé to your profile or attach a file.");
          const application = { id: randomUUID(), opportunityId, status: "submitted", submittedAt: new Date().toISOString(), resume: submittedResume };
          return { ...current, applications: [application, ...current.applications] };
        });
        return json(response, 201, publicApplication(saved.applications[0]));
      }

      throw new ApiError(404, "Endpoint not found.");
    } catch (error) {
      if (response.destroyed) return;
      request.resume();
      if (error instanceof ApiError) return json(response, error.status, { error: error.message });
      console.error("PlaceMate API request failed:", error);
      return json(response, 500, { error: "PlaceMate could not complete the request. Try again." });
    }
  };
}

module.exports = { createApi };
