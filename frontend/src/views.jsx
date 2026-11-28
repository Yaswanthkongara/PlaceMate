import { useRef, useState } from "react";
import { getLearningResource } from "./learning-resources.js";
import { validateResume } from "./api.js";
import { matchSkills } from "../matching.js";
import heroArt from "../assets/hero.png";

const roleTypes = ["All roles", "Internship", "Placement"];
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric",
});

const iconPaths = {
  grid: <>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </>,
  briefcase: <>
    <rect x="3" y="7" width="18" height="14" rx="2" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-11 0v2h4v-2" />
  </>,
  target: <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </>,
  documents: <>
    <rect x="6" y="3" width="13" height="18" rx="2" />
    <path d="M10 8h5m-5 4h5m-5 4h3M3 7v11" />
  </>,
  user: <>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
  </>,
  chevron: <path d="m9 6 6 6-6 6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  moon: <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z" />,
  sun: <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
  </>,
  spark: <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" />,
  location: <>
    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
    <circle cx="12" cy="10" r="2.5" />
  </>,
  check: <path d="m5 12 4 4L19 6" />,
  eye: <>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>,
  "eye-off": <>
    <path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
    <path d="M9.9 5.2A11 11 0 0 1 12 5c6.4 0 10 7 10 7a14 14 0 0 1-3.1 3.9M6.2 6.2C3.5 8.1 2 12 2 12s3.6 7 10 7a10 10 0 0 0 3.1-.5" />
  </>,
  plus: <path d="M5 12h14M12 5v14" />,
  search: <>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m16 16 4 4" />
  </>,
  book: <path d="M12 5a6 6 0 0 0-4-1H3v15h5a6 6 0 0 1 4 1 6 6 0 0 1 4-1h5V4h-5a6 6 0 0 0-4 1Zm0 0v15" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  calendar: <>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M7 3v4m10-4v4M3 11h18" />
  </>,
};

export function Icon({ name }) {
  return (
    <span className="icon" aria-hidden="true">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {iconPaths[name]}
      </svg>
    </span>
  );
}

export function Heading({ title, description }) {
  return (
    <div className="page-heading">
      <h1 className="page-title" tabIndex={-1}>{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, description, children }) {
  return (
    <div className="empty-state panel">
      <span className="stat-icon tone-violet"><Icon name={icon} /></span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}

function StatCard({ icon, tone, label, value, note }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon tone-${tone}`}><Icon name={icon} /></span>
      <div className="stat-body">
        <div className="stat-label">{label}</div>
        <strong className="stat-value">{value}</strong>
        <div className="stat-meta">{note}</div>
      </div>
    </div>
  );
}

function CompanyMark({ role }) {
  return (
    <span className={`company-mark tone-${role?.color ?? "slate"}`} aria-hidden="true">
      {role?.initials ?? "–"}
    </span>
  );
}

function RoleMeta({ role }) {
  const place = [role.location, role.mode].filter(Boolean).join(" · ");
  return (
    <p className="job-meta">
      {place && <><Icon name="location" /><span>{place}</span></>}
      <span className="tag">{role.type}</span>
      {role.compensationText && <span>{role.compensationText}</span>}
    </p>
  );
}

function DateMeta({ value, label }) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  if (!Number.isFinite(date.getTime())) return null;
  return (
    <p className="job-meta">
      <Icon name="calendar" />
      <span>{label} {dateFormat.format(date)}</span>
    </p>
  );
}

function MatchBadge({ score }) {
  return <span className="match-badge">{score === null ? "No skill requirements" : `${score}% match`}</span>;
}

function JobCard({ role, score, compact = false, onOpenRole }) {
  const openRole = () => onOpenRole(role);
  return (
    <article className={compact ? "job-card job-compact" : "job-card"}>
      <div className="job-main">
        <CompanyMark role={role} />
        <div className="job-copy">
          <h3 className="job-title">
            <button type="button" className="button-quiet" data-role={role.id} onClick={openRole}>{role.title}</button>
          </h3>
          <p className="job-company">{role.company}</p>
          <RoleMeta role={role} />
        </div>
      </div>
      <div className="job-actions">
        <MatchBadge score={score} />
        {!compact && (
          <button type="button" className="button button-secondary button-small" data-role={role.id} onClick={openRole}>
            View details
          </button>
        )}
      </div>
    </article>
  );
}

function SkillRow({ skill, matched }) {
  return (
    <li className="skill-row">
      <span className={matched ? "skill-icon" : "skill-icon skill-icon-missing"}>
        <Icon name={matched ? "check" : "plus"} />
      </span>
      <span>{skill}</span>
      <span className="skill-state">{matched ? "In profile" : "To learn"}</span>
    </li>
  );
}

function SkillChips({ skills }) {
  return (
    <ul className="skill-chips">
      {skills.map((skill, index) => <li className="tag" key={`${index}:${skill}`}>{skill}</li>)}
    </ul>
  );
}

function Progress({ match: { matched, missing, score }, showValue = false }) {
  if (score === null) return <p className="section-note">This role lists no required skills.</p>;
  const track = (
    <div className="progress-track" role="progressbar" aria-label="Required skills in profile" aria-valuenow={score}>
      <div className="progress-fill" style={{ width: `${score}%` }} />
    </div>
  );
  return (
    <>
      {showValue ? (
        <div className="progress-row">
          {track}
          <span className="progress-value" aria-hidden="true">{score}%</span>
        </div>
      ) : track}
      <p className="section-note progress-caption">
        {matched.length} of {matched.length + missing.length} required skills in your profile
      </p>
    </>
  );
}

function Overview({ profile, opportunities, targetRole: role, applications, onOpenRole }) {
  const match = role ? matchSkills(profile.skills, role.skills) : null;
  const recommended = opportunities.map(item => ({ item, score: matchSkills(profile.skills, item.skills).score }))
    .sort((first, second) => (second.score ?? -1) - (first.score ?? -1))
    .slice(0, 3);
  const firstName = profile.name.split(/\s+/)[0];
  return (
    <>
      <section className="hero" aria-labelledby="overview-title">
        <div className="hero-copy">
          <p className="hero-kicker"><Icon name="spark" /> YOUR CAREER WORKSPACE</p>
          <h1 className="hero-title" id="overview-title" tabIndex={-1}>Welcome back, {firstName}.</h1>
          <p className="hero-description">
            Find your next placement or internship and see which skills to build for the roles you want.
          </p>
          <div className="hero-actions">
            <a className="button button-light" href="#opportunities">Browse opportunities</a>
            <a className="button button-outline-light" href="#skill-gap">View skill gap</a>
          </div>
        </div>
        <img className="hero-art" src={heroArt} alt="" width="780" height="520" />
      </section>
      <section className="stats-grid" aria-label="Career activity">
        <StatCard icon="briefcase" tone="violet" label="Opportunities" value={opportunities.length} note="Placements and internships" />
        <StatCard
          icon="target"
          tone="blue"
          label="Target role match"
          value={match?.score == null ? "—" : `${match.score}%`}
          note="Based on your profile skills"
        />
        <StatCard
          icon="documents"
          tone="green"
          label="Applications"
          value={applications.length}
          note={profile.demo ? "Practice applications" : "Submitted applications"}
        />
      </section>
      <div className="dashboard-grid">
        <section className="dashboard-section dashboard-recommended" aria-labelledby="recommended-title">
          <div className="section-heading">
            <div>
              <h2 className="section-title" id="recommended-title">Recommended roles</h2>
              <p className="section-note">Ranked by your current skills.</p>
            </div>
            <a className="text-link" href="#opportunities">View all</a>
          </div>
          <div className="job-list">
            {recommended.length ? recommended.map(({ item, score }) => (
              <JobCard key={item.id} role={item} score={score} compact onOpenRole={onOpenRole} />
            )) : <p className="section-note">There are no opportunities available yet.</p>}
          </div>
        </section>
        <section className="dashboard-section dashboard-gap" aria-labelledby="gap-title">
          <div className="section-heading">
            <div>
              <h2 className="section-title" id="gap-title">Skill gap tracker</h2>
              <p className="section-note">Your current target role.</p>
            </div>
          </div>
          <div className="panel gap-preview">
            {match ? (
              <>
                <div className="gap-summary">
                  <div>
                    <span className="gap-label">TARGET ROLE</span>
                    <h3 className="gap-role">{role.title}</h3>
                  </div>
                  <MatchBadge score={match.score} />
                </div>
                <Progress match={match} showValue />
                <ul className="skill-list">
                  {(match.missing.length ? match.missing : match.matched).slice(0, 2).map(skill => (
                    <SkillRow key={skill} skill={skill} matched={match.missing.length === 0} />
                  ))}
                </ul>
                <a className="text-link" href="#skill-gap">Open skill tracker</a>
              </>
            ) : <p className="section-note">When an opportunity is available, you can compare its required skills here.</p>}
          </div>
        </section>
      </div>
    </>
  );
}

function Opportunities({ profile, opportunities, selectedType, searchQuery, onFilterChange, onSearchChange, onOpenRole }) {
  const searchInput = useRef(null);
  const heading = <Heading title="Opportunities" description="Find placements and internships by role, company, location, or skill." />;
  if (!opportunities.length) {
    return (
      <>
        {heading}
        <EmptyState icon="briefcase" title="No opportunities available" description="Check back when new roles are listed." />
      </>
    );
  }
  const query = searchQuery.trim().toLowerCase();
  const roles = opportunities.filter(role => (selectedType === roleTypes[0] || role.type === selectedType)
    && [role.title, role.company, role.location, role.mode, ...role.skills].join(" ").toLowerCase().includes(query));
  function clearFilters() {
    onFilterChange(roleTypes[0]);
    onSearchChange("");
    searchInput.current.focus();
  }
  return (
    <>
      {heading}
      <div className="toolbar">
        <label className="search-field">
          <Icon name="search" />
          <span className="sr-only">Search opportunities</span>
          <input
            ref={searchInput}
            type="search"
            id="opportunity-search"
            value={searchQuery}
            onChange={event => onSearchChange(event.target.value)}
            placeholder="Search roles, companies, or skills…"
          />
        </label>
        <div className="segmented" role="group" aria-label="Opportunity type">
          {roleTypes.map(type => (
            <button
              key={type}
              type="button"
              data-filter={type}
              aria-pressed={selectedType === type}
              onClick={() => onFilterChange(type)}
            >
              {type === roleTypes[0] ? type : `${type}s`}
            </button>
          ))}
        </div>
      </div>
      <div id="opportunity-results">
        <p className="section-note result-count" role="status">{roles.length} {roles.length === 1 ? "role" : "roles"}</p>
        {roles.length ? (
          <div className="opportunity-grid">
            {roles.map(role => (
              <JobCard key={role.id} role={role} score={matchSkills(profile.skills, role.skills).score} onOpenRole={onOpenRole} />
            ))}
          </div>
        ) : (
          <EmptyState icon="search" title="No matching roles" description="Try a different keyword or clear your filters.">
            <button type="button" className="button button-secondary" data-action="clear-search" onClick={clearFilters}>
              Clear filters
            </button>
          </EmptyState>
        )}
      </div>
    </>
  );
}

function SkillGroup({ title, skills, matched }) {
  return (
    <div>
      <h3 className="section-title">{title} <span className="tag">{skills.length}</span></h3>
      {skills.length ? (
        <ul className="skill-list">{skills.map(skill => <SkillRow key={skill} skill={skill} matched={matched} />)}</ul>
      ) : (
        <p className="section-note">{matched ? "No matching skills in your profile yet." : "No missing skills for this role."}</p>
      )}
    </div>
  );
}

function SkillGap({ profile, opportunities, targetRole: role, onSelectRole, onOpenRole, onEditSkills }) {
  const heading = <Heading title="Skill gap tracker" description="Compare your profile skills with the requirements for a role." />;
  if (!role) {
    return (
      <>
        {heading}
        <EmptyState icon="target" title="No target role yet" description="Roles will appear here when opportunities are available.">
          <a className="button button-secondary" href="#profile">Edit skills</a>
        </EmptyState>
      </>
    );
  }
  const match = matchSkills(profile.skills, role.skills);
  return (
    <>
      {heading}
      <div className="gap-grid">
        <section className="panel gap-preview" aria-label="Target role match">
          <div className="form-field">
            <label htmlFor="target-role">Target role</label>
            <select id="target-role" value={role.id} onChange={event => onSelectRole(event.target.value)}>
              {opportunities.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </div>
          <div className="gap-summary">
            <div>
              <h2 className="section-title">Skill match</h2>
              <p className="section-note">{role.company}</p>
            </div>
            <strong className="gap-score">{match.score === null ? "—" : `${match.score}%`}</strong>
          </div>
          <Progress match={match} />
          <div className="gap-columns">
            <SkillGroup title="Matched skills" skills={match.matched} matched />
            <SkillGroup title="Missing skills" skills={match.missing} matched={false} />
          </div>
          <div className="form-actions">
            <a className="button button-primary" href="#profile" data-action="edit-skills" onClick={onEditSkills}>Edit skills</a>
            <button className="button button-secondary" type="button" data-role={role.id} onClick={() => onOpenRole(role)}>
              View role
            </button>
          </div>
        </section>
        <section className="panel gap-preview" aria-labelledby="learning-title">
          <h2 className="section-title" id="learning-title">Learning resources</h2>
          {match.missing.length ? (
            <ul className="resource-list">
              {match.missing.map(skill => {
                const resource = getLearningResource(skill);
                return (
                  <li key={skill}>
                    <a className="resource-item" href={resource.url} target="_blank" rel="noopener noreferrer">
                      <span className="stat-icon tone-violet"><Icon name="book" /></span>
                      <span>
                        <strong>{skill}</strong>
                        <small>{resource.title}</small>
                        <span className="sr-only"> (opens in a new tab)</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : <p className="section-note">No missing skills for this role.</p>}
        </section>
      </div>
    </>
  );
}

function Applications({ opportunities, applications, onOpenRole, onBrowse }) {
  return (
    <>
      <Heading title="Applications" description="Track the applications you’ve submitted in PlaceMate." />
      {applications.length ? (
        <div className="application-list">
          {applications.map(application => {
            const role = opportunities.find(item => item.id === application.roleId);
            return (
              <article key={application.id} className="panel application-card">
                <div className="job-main">
                  <CompanyMark role={role} />
                  <div className="job-copy">
                    <h2 className="job-title">
                      {role ? (
                        <button className="button-quiet" type="button" data-role={role.id} onClick={() => onOpenRole(role)}>
                          {role.title}
                        </button>
                      ) : "Opportunity no longer listed"}
                    </h2>
                    <p className="job-company">{role ? `${role.company} · ${role.type}` : `Role reference: ${application.roleId}`}</p>
                    <DateMeta value={application.submittedAt} label="Applied" />
                    {application.resumeName && (
                      <a
                        className="text-link resume-download"
                        href={`/api/applications/${encodeURIComponent(application.id)}/resume`}
                        download
                      >
                        <Icon name="documents" />
                        <span>Résumé: {application.resumeName}</span>
                      </a>
                    )}
                  </div>
                </div>
                <span className="match-badge"><Icon name="check" /> {application.status}</span>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon="documents" title="No applications yet" description="Open a role and submit an application to track it here.">
          <a href="#opportunities" className="button button-primary" onClick={onBrowse}>Browse opportunities</a>
        </EmptyState>
      )}
    </>
  );
}

const resumeAccept = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function useResumeField() {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const input = useRef(null);

  function choose(event) {
    const selected = event.currentTarget.files[0] ?? null;
    const problem = selected ? validateResume(selected) : "";
    if (problem) event.currentTarget.value = "";
    setFile(problem ? null : selected);
    setError(problem);
  }

  function requireFile() {
    const problem = validateResume(file);
    setError(problem);
    if (problem) input.current?.focus();
    return problem ? null : file;
  }

  function clear() {
    setFile(null);
    setError("");
    if (input.current) input.current.value = "";
  }

  return { input, file, error, choose, requireFile, clear };
}

function ResumeFileInput({ id, label, field, errorId, disabled, onClearError }) {
  const hintId = `${id}-hint`;
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        ref={field.input}
        id={id}
        name="resume"
        type="file"
        accept={resumeAccept}
        required
        disabled={disabled}
        aria-invalid={field.error ? true : undefined}
        aria-describedby={field.error ? `${hintId} ${errorId}` : hintId}
        onChange={event => {
          field.choose(event);
          onClearError();
        }}
      />
      {field.file && <p className="field-hint resume-selected">Selected: {field.file.name}</p>}
      <p className="field-hint" id={hintId}>PDF or DOCX, up to 5 MB.</p>
    </div>
  );
}

function ProfileResume({ resumeName, action, error, onUpload, onRemove, onClearError }) {
  const field = useResumeField();
  const busy = Boolean(action);
  const message = field.error || error;

  async function upload(event) {
    event.preventDefault();
    if (busy) return;
    const file = field.requireFile();
    if (file && await onUpload(file)) field.clear();
  }

  async function remove() {
    if (await onRemove()) field.clear();
  }

  return (
    <section className="panel profile-aside" aria-labelledby="profile-resume-title">
      <h2 className="section-title" id="profile-resume-title">Saved résumé</h2>
      <p className="section-note">Reuse your saved file when applying for roles.</p>
      {resumeName ? (
        <a className="text-link resume-download" href="/api/me/resume" download>
          <Icon name="documents" />
          <span>Download {resumeName}</span>
        </a>
      ) : <p className="section-note">No résumé saved yet.</p>}
      <form className="profile-form" id="profile-resume-form" noValidate aria-busy={busy} onSubmit={upload}>
        <ResumeFileInput
          id="profile-resume"
          label={resumeName ? "Choose a replacement file" : "Choose a résumé"}
          field={field}
          errorId="profile-resume-error"
          disabled={busy}
          onClearError={onClearError}
        />
        <p className="notice notice-error" role="alert" id="profile-resume-error" hidden={!message}>{message}</p>
        <div className="form-actions">
          <button className="button button-primary" type="submit" disabled={busy}>
            {action === "upload" ? "Uploading…" : error && field.file ? "Retry upload" : resumeName ? "Replace résumé" : "Upload résumé"}
          </button>
          {resumeName && (
            <button className="button button-secondary" type="button" data-action="delete-profile-resume" disabled={busy} onClick={remove}>
              {action === "remove" ? "Deleting…" : "Delete résumé"}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

function Profile({
  profile, draft, onDraftChange, savingProfile, profileError, onSaveProfile,
  profileResumeAction, profileResumeError, onUploadProfileResume, onRemoveProfileResume, onClearProfileResumeError,
}) {
  const { name, program, year } = draft ?? profile;
  const academicScore = draft?.academicScore ?? profile.academicScore;
  const academicScoreType = draft?.academicScoreType ?? profile.academicScoreType;
  const skillsText = draft?.skills ?? profile.skills.join(", ");
  function changeField(event) {
    onDraftChange(event.target.name, event.target.value);
  }
  return (
    <>
      <Heading title="My profile" description="Manage the details and skills used for your role comparisons." />
      <div className="profile-grid">
        <form className="profile-form panel" id="profile-form" aria-busy={savingProfile} onSubmit={onSaveProfile}>
          <h2 className="section-title">Student details</h2>
          <label className="form-field">
            <span>Full name</span>
            <input name="name" value={name} onChange={changeField} required maxLength={80} readOnly={savingProfile} />
          </label>
          <label className="form-field">
            <span>Degree or program</span>
            <input name="program" value={program} onChange={changeField} required={Boolean(profile.program)} maxLength={100} readOnly={savingProfile} />
          </label>
          <label className="form-field">
            <span>Year of study</span>
            <input name="year" value={year} onChange={changeField} required={Boolean(profile.year)} maxLength={50} readOnly={savingProfile} />
          </label>
          <label className="form-field">
            <span>Academic score type</span>
            <select name="academicScoreType" value={academicScoreType} onChange={changeField} disabled={savingProfile}>
              <option value="CGPA">CGPA</option>
              <option value="PERCENTAGE">Percentage</option>
            </select>
          </label>
          <label className="form-field">
            <span>{academicScoreType === "PERCENTAGE" ? "Percentage (0–100)" : "CGPA (out of 10)"}</span>
            <input
              name="academicScore"
              type="number"
              min="0"
              max={academicScoreType === "PERCENTAGE" ? "100" : "10"}
              step="0.01"
              inputMode="decimal"
              aria-describedby="academic-score-hint"
              value={academicScore}
              onChange={changeField}
              readOnly={savingProfile}
              placeholder="Optional"
            />
          </label>
          <p className="field-hint" id="academic-score-hint">Enter your CGPA or percentage, up to two decimal places.</p>
          <label className="form-field">
            <span>Your skills</span>
            <textarea
              name="skills"
              id="profile-skills"
              rows={4}
              maxLength={1000}
              aria-describedby="skills-hint"
              readOnly={savingProfile}
              value={skillsText}
              onChange={changeField}
            />
          </label>
          <p className="field-hint" id="skills-hint">Separate skills with commas or put one skill per line.</p>
          <p className="notice" role="alert" id="profile-error" hidden={!profileError}>{profileError}</p>
          <div className="form-actions">
            <button className="button button-primary" type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
            <a className="button button-secondary" href="#skill-gap">View skill gap</a>
          </div>
        </form>
        <div className="profile-side">
          <section className="panel profile-aside" aria-labelledby="profile-skills-title">
            <h2 className="section-title" id="profile-skills-title">Skills in your profile</h2>
            <p className="section-note">Saved skills are used to calculate each match.</p>
            {profile.skills.length ? <SkillChips skills={profile.skills} /> : <p className="section-note">No skills added yet.</p>}
          </section>
          <ProfileResume
            resumeName={profile.resumeName}
            action={profileResumeAction}
            error={profileResumeError}
            onUpload={onUploadProfileResume}
            onRemove={onRemoveProfileResume}
            onClearError={onClearProfileResumeError}
          />
        </div>
      </div>
    </>
  );
}

const pages = {
  overview: Overview,
  opportunities: Opportunities,
  "skill-gap": SkillGap,
  applications: Applications,
  profile: Profile,
};

export function WorkspacePage({ page, ...props }) {
  const Page = pages[page];
  return <Page {...props} />;
}

export function RoleDetails({
  role, profile, applied, submitting, savedResumeChanging, error, onClose, onCompare, onApply, onClearApplyError,
}) {
  const [useSaved, setUseSaved] = useState(() => Boolean(profile.resumeName));
  const field = useResumeField();
  const usingSaved = useSaved && Boolean(profile.resumeName);
  const blocked = applied || submitting || (usingSaved && savedResumeChanging);
  const { score, missing } = matchSkills(profile.skills, role.skills);
  const eligible = score !== null && score >= 60;
  const applyLabel = profile.demo ? "Apply (demo)" : "Submit application";
  const message = field.error || error;

  function setResumeSource(isSaved) {
    field.clear();
    setUseSaved(isSaved);
    onClearApplyError();
  }

  function submit(event) {
    event.preventDefault();
    if (blocked || !eligible) return;
    if (usingSaved) onApply(null, { useProfileResume: true });
    else {
      const file = field.requireFile();
      if (file) onApply(file);
    }
  }

  return (
    <>
      <div className="modal-header">
        <div className="job-main">
          <CompanyMark role={role} />
          <div>
            <h2 className="section-title" id="dialog-title">{role.title}</h2>
            <p className="job-company">{role.company}</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-button"
          data-action="close-role"
          aria-label="Close role details"
          autoFocus
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <form onSubmit={submit} noValidate aria-busy={submitting}>
        <div className="modal-body">
          <RoleMeta role={role} />
          {role.description && <p>{role.description}</p>}
          <DateMeta value={role.applyBy} label="Apply by" />
          <h3 className="section-title">Required skills</h3>
          <SkillChips skills={role.skills} />
          <p className="job-meta">
            <MatchBadge score={score} />
            {missing.length > 0 && <span>{missing.length} {missing.length === 1 ? "skill" : "skills"} to build</span>}
          </p>
          {!eligible && <p className="field-hint" role="status">A match of 60% or more is required to apply. Add relevant skills to your profile to reach the threshold.</p>}
          {profile.demo && <p className="notice">Practice applications are saved by the PlaceMate server.</p>}
          {!applied && (
            <>
              {profile.resumeName && (
                <fieldset className="resume-options" disabled={submitting}>
                  <legend>Résumé</legend>
                  <label>
                    <input
                      type="radio"
                      name="resume-source"
                      value="saved"
                      checked={usingSaved}
                      onChange={() => setResumeSource(true)}
                    />
                    <span>Use saved résumé <small>{profile.resumeName}</small></span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="resume-source"
                      value="upload"
                      checked={!usingSaved}
                      onChange={() => setResumeSource(false)}
                    />
                    <span>Attach a different file</span>
                  </label>
                </fieldset>
              )}
              {!usingSaved && (
                <ResumeFileInput
                  id="application-resume"
                  label={profile.resumeName ? "Choose a different résumé" : "Résumé"}
                  field={field}
                  errorId="application-message"
                  disabled={submitting}
                  onClearError={onClearApplyError}
                />
              )}
            </>
          )}
          <p className="notice" role="alert" id="application-message" data-application-message hidden={!message}>
            {message}
          </p>
        </div>
        <div className="modal-actions">
          <button className="button button-secondary" type="button" data-action="compare-role" onClick={onCompare}>Compare skills</button>
          <button className="button button-primary" type="submit" data-action="apply" disabled={blocked || !eligible} aria-disabled={blocked || !eligible}>
            {applied ? "Already applied" : submitting ? "Submitting…" : applyLabel}
          </button>
        </div>
      </form>
    </>
  );
}
