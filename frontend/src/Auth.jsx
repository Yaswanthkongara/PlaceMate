import { useState } from "react";
import brandMark from "../assets/favicon.png";
import { Icon } from "./views.jsx";

function PasswordField({ id, name, label, autoComplete, minLength, maxLength, hint }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="form-field">
      <span>{label}</span>
      <span className="password-control">
        <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete}
          minLength={minLength} maxLength={maxLength} required />
        <button className="password-toggle" type="button" aria-controls={id} aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          title={visible ? "Hide password" : "Show password"} onClick={() => setVisible(value => !value)}>
          <Icon name={visible ? "eye-off" : "eye"} />
        </button>
      </span>
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

function AuthThemeButton({ theme, onToggle }) {
  const dark = theme === "dark";
  return (
    <button className="auth-theme-toggle" type="button" onClick={onToggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      <Icon name={dark ? "sun" : "moon"} />
      <span>{dark ? "Light" : "Dark"}</span>
    </button>
  );
}

function CareerPathPreview() {
  return (
    <div className="auth-preview" aria-label="How PlaceMate helps you plan your next role">
      <div className="auth-preview-heading">
        <span className="auth-preview-mark"><Icon name="target" /></span>
        <div><strong>Build toward a role</strong><span>One clear step at a time</span></div>
      </div>
      <div className="auth-route">
        <div className="auth-route-step is-complete">
          <span className="auth-route-dot"><Icon name="check" /></span>
          <div><strong>Your skills</strong><span>See what you already know</span></div>
        </div>
        <div className="auth-route-step">
          <span className="auth-route-dot"><Icon name="target" /></span>
          <div><strong>Role requirements</strong><span>Find the skills to build next</span></div>
        </div>
        <div className="auth-route-step">
          <span className="auth-route-dot"><Icon name="documents" /></span>
          <div><strong>Your applications</strong><span>Keep each opportunity in view</span></div>
        </div>
      </div>
      <p className="auth-preview-note">A practical workspace for the move from study to work.</p>
    </div>
  );
}

export function AuthScreen({ mode, theme, onToggleTheme, error, success, busy, onSignIn, onSignUp }) {
  const signingUp = mode === "signup";

  return (
    <div className="auth-screen">
      <header className="auth-header">
        <a className="auth-brand" href="#signin" aria-label="PlaceMate sign in">
          <img src={brandMark} alt="" width="36" height="36" />
          <span>PlaceMate</span>
        </a>
        <AuthThemeButton theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="auth-layout">
        <section className="auth-intro" aria-labelledby="auth-intro-title">
          <p className="auth-kicker">Your student career workspace</p>
          <h1 id="auth-intro-title" tabIndex={-1}>Make your next career step clearer.</h1>
          <p className="auth-intro-copy">
            Compare your skills with placement roles, build a focused learning plan, and keep your applications together.
          </p>
          <CareerPathPreview />
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-heading">
            <p className="auth-kicker">{signingUp ? "Get started" : "Welcome to PlaceMate"}</p>
            <h2 id="auth-title">{signingUp ? "Create your account" : "Sign in"}</h2>
            <p>{signingUp ? "Set up your student workspace in a few steps." : "Use your student account to continue."}</p>
          </div>

          {signingUp ? (
            <form className="auth-form" aria-busy={busy} onSubmit={onSignUp}>
              <label className="form-field">
                <span>Full name</span>
                <input name="name" type="text" autoComplete="name" maxLength={80} required />
              </label>
              <label className="form-field">
                <span>Email address</span>
                <input name="email" type="email" autoComplete="email" maxLength={255} required />
              </label>
              <PasswordField id="signup-password" name="password" label="Password" autoComplete="new-password"
                minLength={12} maxLength={72} hint="Use at least 12 characters." />
              <PasswordField id="signup-confirm-password" name="confirmPassword" label="Confirm password"
                autoComplete="new-password" minLength={12} maxLength={72} />
              {error && <p className="notice notice-error" role="alert">{error}</p>}
              <button className="button button-primary auth-submit" type="submit" disabled={busy}>
                {busy ? "Creating account…" : "Create account"}
              </button>
            </form>
          ) : (
            <form className="auth-form" aria-busy={busy} onSubmit={onSignIn}>
              <label className="form-field">
                <span>Email address</span>
                <input name="email" type="email" autoComplete="username" maxLength={255} required />
              </label>
              <PasswordField id="signin-password" name="password" label="Password" autoComplete="current-password" />
              {success && <p className="notice notice-success" role="status">{success}</p>}
              {error && <p className="notice notice-error" role="alert">{error}</p>}
              <button className="button button-primary auth-submit" type="submit" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}

          <p className="auth-switch">
            {signingUp ? "Already have an account?" : "New to PlaceMate?"}{" "}
            <a href={signingUp ? "#signin" : "#signup"}>
              {signingUp ? "Sign in" : "Create an account"}
            </a>
          </p>
          <p className="auth-security"><Icon name="check" /> Your résumé stays in your private student workspace.</p>
        </section>
      </main>
      <footer className="auth-footer">PlaceMate · Student placement workspace</footer>
    </div>
  );
}
