import { useState, type FormEvent } from 'react'
import type { UserProfile } from '../../state/hooks/useAuth'

export type AuthModalMode = 'signin' | 'signup'

const MIN_PASSWORD_LENGTH = 6

function validateAuthPassword(password: string): string | null {
  if (!password) return 'Password is required'
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  }
  return null
}

function validateSignupPasswords(password: string, repeat: string): string | null {
  const passwordError = validateAuthPassword(password)
  if (passwordError) return passwordError
  if (password !== repeat) return 'Passwords do not match'
  return null
}

export interface AuthLoginModalProps {
  open: boolean
  profile: UserProfile | null
  onClose: () => void
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  onSignOut: () => Promise<void>
}

export function AuthLoginModal({
  open,
  profile,
  onClose,
  onSignIn,
  onSignUp,
  onSignOut,
}: AuthLoginModalProps) {
  const [mode, setMode] = useState<AuthModalMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [signupSent, setSignupSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (!open) {
      setMode('signin')
      setEmail('')
      setPassword('')
      setRepeatPassword('')
      setSignupSent(false)
      setError(null)
      setBusy(false)
    }
  }

  if (!open) return null

  const switchMode = (next: AuthModalMode) => {
    setMode(next)
    setError(null)
    setSignupSent(false)
    setPassword('')
    setRepeatPassword('')
  }

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmedEmail = email.trim()
    const passwordError = validateAuthPassword(password)
    if (!trimmedEmail) {
      setError('Email is required')
      return
    }
    if (passwordError) {
      setError(passwordError)
      return
    }
    setBusy(true)
    try {
      await onSignIn(trimmedEmail, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmedEmail = email.trim()
    const matchError = validateSignupPasswords(password, repeatPassword)
    if (!trimmedEmail) {
      setError('Email is required')
      return
    }
    if (matchError) {
      setError(matchError)
      return
    }
    setBusy(true)
    try {
      const { needsConfirmation } = await onSignUp(trimmedEmail, password)
      if (needsConfirmation) {
        setSignupSent(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-up failed')
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signin' ? 'Sign in' : 'Create account'
  const canSubmitSignIn = email.trim() && password.length >= MIN_PASSWORD_LENGTH
  const canSubmitSignUp =
    email.trim() &&
    password.length >= MIN_PASSWORD_LENGTH &&
    repeatPassword.length >= MIN_PASSWORD_LENGTH

  return (
    <div className="timeline-modal-root" role="presentation" onClick={onClose}>
      <div
        className="timeline-glass-panel timeline-auth-modal"
        role="dialog"
        aria-labelledby="auth-modal-title"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="timeline-glass-panel-header">
          <h2 id="auth-modal-title" className="timeline-nav-title">
            {profile ? 'Account' : title}
          </h2>
        </div>
        {profile ? (
          <div className="timeline-auth-signed-in">
            <p>
              Signed in as <strong>{profile.displayName ?? profile.email}</strong>
            </p>
            <p className="timeline-auth-role">
              Role: <span className={`timeline-auth-role-badge is-${profile.role}`}>{profile.role}</span>
            </p>
            <ul className="timeline-auth-role-hint">
              {profile.role === 'viewer' ? (
                <>
                  <li>Create personal time segments on your account</li>
                  <li>Suggest segments and expansion details to editors</li>
                </>
              ) : (
                <>
                  <li>Create and edit commonly visible global segments</li>
                  <li>Review viewer suggestions and publish expansion details</li>
                </>
              )}
            </ul>
            <button
              type="button"
              className="timeline-btn timeline-btn-secondary"
              onClick={() => void onSignOut().then(onClose)}
            >
              Sign out
            </button>
          </div>
        ) : signupSent ? (
          <p className="timeline-auth-sent">
            Account created. Check your email to confirm your address, then sign in.
          </p>
        ) : mode === 'signin' ? (
          <form className="timeline-auth-form" onSubmit={(e) => void handleSignIn(e)}>
            <label className="timeline-auth-label">
              Email
              <input
                type="email"
                className="timeline-auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </label>
            <label className="timeline-auth-label">
              Password
              <input
                type="password"
                className="timeline-auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="current-password"
              />
            </label>
            {error ? <p className="timeline-auth-error">{error}</p> : null}
            <button type="submit" className="timeline-btn" disabled={busy || !canSubmitSignIn}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <p className="timeline-auth-switch">
              No account?{' '}
              <button type="button" className="timeline-auth-link" onClick={() => switchMode('signup')}>
                Sign up
              </button>
            </p>
          </form>
        ) : (
          <form className="timeline-auth-form" onSubmit={(e) => void handleSignUp(e)}>
            <label className="timeline-auth-label">
              Email
              <input
                type="email"
                className="timeline-auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </label>
            <label className="timeline-auth-label">
              Password
              <input
                type="password"
                className="timeline-auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
              />
            </label>
            <label className="timeline-auth-label">
              Repeat password
              <input
                type="password"
                className="timeline-auth-input"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                placeholder="Repeat your password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
              />
            </label>
            {error ? <p className="timeline-auth-error">{error}</p> : null}
            <button type="submit" className="timeline-btn" disabled={busy || !canSubmitSignUp}>
              {busy ? 'Creating account…' : 'Sign up'}
            </button>
            <p className="timeline-auth-switch">
              Already have an account?{' '}
              <button type="button" className="timeline-auth-link" onClick={() => switchMode('signin')}>
                Sign in
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
