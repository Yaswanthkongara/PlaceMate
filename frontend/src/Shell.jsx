import { useLayoutEffect, useRef } from "react";
import brandMark from "../assets/favicon.png";
import { Icon } from "./views.jsx";

export const pageLabels = {
  overview: "Overview",
  opportunities: "Opportunities",
  "skill-gap": "Skill Gap",
  applications: "Applications",
  profile: "My Profile",
};

const workspaceLinks = [
  ["overview", "grid"],
  ["opportunities", "briefcase"],
  ["skill-gap", "target"],
  ["applications", "documents"],
];

function Sidebar({ page, name, initials, onNavigate, open, onClose }) {
  const nav = useRef(null);
  const highlight = useRef(null);

  useLayoutEffect(() => {
    const container = nav.current;
    const marker = highlight.current;
    const links = container.querySelectorAll(".nav-link");
    const active = container.querySelector('[aria-current="page"]');

    function positionHighlight() {
      if (!active?.offsetHeight) {
        marker.hidden = true;
        return;
      }
      marker.style.setProperty("--nav-selection-offset", `${active.offsetTop}px`);
      marker.style.blockSize = `${active.offsetHeight}px`;
      marker.hidden = false;
    }

    positionHighlight();
    if (!window.ResizeObserver) {
      window.addEventListener("resize", positionHighlight);
      return () => window.removeEventListener("resize", positionHighlight);
    }
    const observer = new ResizeObserver(positionHighlight);
    observer.observe(container);
    links.forEach(link => observer.observe(link));
    return () => observer.disconnect();
  }, [page]);

  useLayoutEffect(() => {
    if (open) nav.current.querySelector('[aria-current="page"]')?.focus();
  }, [open]);

  function navLink(route, icon) {
    return (
      <a key={route} className="nav-link" href={`#${route}`}
        aria-current={page === route ? "page" : undefined}
        onClick={event => onNavigate(event, route)}>
        <Icon name={icon} />{pageLabels[route]}
      </a>
    );
  }

  function trapTab(event) {
    if (!open || event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll("a[href], button:not([disabled])");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <aside className="sidebar" id="sidebar" role={open ? "dialog" : undefined}
      aria-modal={open || undefined} aria-label={open ? "Navigation" : undefined} onKeyDown={trapTab}>
      <a className="brand" href="#overview" aria-label="PlaceMate overview"
        onClick={event => onNavigate(event, "overview")}>
        <img className="brand-mark" src={brandMark} alt="" width="40" height="40" />
        <span className="brand-text">PlaceMate</span>
      </a>
      {open && <button className="icon-button drawer-close" type="button" aria-label="Close navigation" onClick={onClose}>
        <Icon name="close" />
      </button>}
      <nav className="sidebar-nav" aria-label="Student navigation" ref={nav}>
        <span className="nav-selection" aria-hidden="true" ref={highlight} hidden />
        <div className="nav-group">
          <p className="nav-label">Workspace</p>
          {workspaceLinks.map(([route, icon]) => navLink(route, icon))}
        </div>
        <div className="nav-group">
          <p className="nav-label">Account</p>
          {navLink("profile", "user")}
        </div>
      </nav>
      <div className="sidebar-footer">
        <div className="demo-note">
          <span className="avatar sidebar-avatar" aria-hidden="true">{initials}</span>
          <div><strong id="sidebar-name">{name}</strong><small>Student workspace</small></div>
        </div>
      </div>
    </aside>
  );
}

function ThemeSwitch({ theme, onToggle }) {
  const isDark = theme === "dark";
  return (
    <button className="theme-toggle" type="button" role="switch" aria-label="Dark mode"
      aria-checked={isDark} title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={onToggle}>
      <span className="theme-toggle-track" aria-hidden="true">
        <span className="theme-toggle-label" data-mode="light">Light</span>
        <span className="theme-toggle-label" data-mode="dark">Dark</span>
        <span className="theme-toggle-thumb">
          <span className="theme-toggle-icon" data-icon="sun"><Icon name="sun" /></span>
          <span className="theme-toggle-icon" data-icon="moon"><Icon name="moon" /></span>
        </span>
      </span>
    </button>
  );
}

export function Shell({
  page, profile, theme, toggleTheme, menuOpen, toggleMenu, closeMenu,
  onNavigate, mainRef, menuRef, onSignOut, sessionBusy, children,
}) {
  const name = profile?.name ?? "Student";
  const initials = profile
    ? name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase()
    : "–";

  return (
    <>
      <a className="skip-link" href="#main" inert={menuOpen} onClick={event => {
        event.preventDefault();
        mainRef.current.focus();
      }}>Skip to content</a>
      <div className={`shell${menuOpen ? " menu-open" : ""}`}>
        <Sidebar page={page} name={name} initials={initials} onNavigate={onNavigate} open={menuOpen} onClose={closeMenu} />
        <button className="menu-backdrop" type="button" aria-label="Close navigation"
          tabIndex={-1} onClick={closeMenu} />
        <div className="workspace" inert={menuOpen}>
          <header className="topbar">
            <button className="menu-toggle icon-button" type="button" aria-expanded={menuOpen}
              aria-controls="sidebar" aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              ref={menuRef} onClick={toggleMenu}>
              <Icon name="menu" />
            </button>
            <div className="breadcrumb">
              <span>Workspace</span><Icon name="chevron" /><strong id="page-label">{pageLabels[page]}</strong>
            </div>
            <div className="topbar-actions">
              <ThemeSwitch theme={theme} onToggle={toggleTheme} />
              <span className="header-demo" hidden={!profile?.demo}>Demo mode</span>
              <a className="avatar header-avatar" href="#profile" aria-label="My profile">{initials}</a>
              {profile?.authenticated && (
                <button className="button button-secondary sign-out-button" type="button"
                  disabled={sessionBusy} onClick={onSignOut}>Sign out</button>
              )}
            </div>
          </header>
          <main className="content" id="main" tabIndex={-1} ref={mainRef}>{children}</main>
        </div>
      </div>
    </>
  );
}
