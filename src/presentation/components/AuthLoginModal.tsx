import { useState, type FormEvent } from 'react'
import { interpolate } from '../../i18n/interpolate'
import type { UserProfile } from '../../state/hooks/useAuth'
import { useLocale } from '../../state/hooks/useLocale'

export type AuthModalMode = 'signin' | 'signup'

const MIN_PASSWORD_LENGTH = 6

function validateAuthPassword(password: string, messages: ReturnType<typeof useLocale>['t']['modals']['auth']): string | null {
  if (!password) return messages.errors.passwordRequired
  if (password.length < MIN_PASSWORD_LENGTH) {
    return interpolate(messages.errors.passwordMin, { min: MIN_PASSWORD_LENGTH })
  }
  return null
}

function validateSignupPasswords(
  password: string,
  repeat: string,
  messages: ReturnType<typeof useLocale>['t']['modals']['auth'],
): string | null {
  const passwordError = validateAuthPassword(password, messages)
  if (passwordError) return passwordError
  if (password !== repeat) return messages.errors.passwordsMismatch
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
  const { t } = useLocale()
  const m = t.modals.auth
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
    const passwordError = validateAuthPassword(password, m)
    if (!trimmedEmail) {
      setError(m.errors.emailRequired)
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
      setError(err instanceof Error ? err.message : m.errors.signInFailed)
    } finally {
      setBusy(false)
    }
  }

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmedEmail = email.trim()
    const matchError = validateSignupPasswords(password, repeatPassword, m)
    if (!trimmedEmail) {
      setError(m.errors.emailRequired)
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
      setError(err instanceof Error ? err.message : m.errors.signUpFailed)
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signin' ? m.signIn : m.createAccount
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
        <header className="timeline-modal-header">
          <h2 id="auth-modal-title" className="timeline-modal-title">
            {profile ? m.account : title}
          </h2>
        </header>
        <div className="timeline-modal-content">
        {profile ? (
          <div className="timeline-auth-signed-in">
            <p>
              {m.signedInAs} <strong>{profile.displayName ?? profile.email}</strong>
            </p>
            <p className="timeline-auth-role">
              {m.role}: <span className={`timeline-auth-role-badge is-${profile.role}`}>{profile.role}</span>
            </p>
            <ul className="timeline-auth-role-hint">
              {profile.role === 'viewer' ? (
                <>
                  <li>{m.viewerHintPersonal}</li>
                  <li>{m.viewerHintSuggest}</li>
                </>
              ) : (
                <>
                  <li>{m.editorHintGlobal}</li>
                  <li>{m.editorHintReview}</li>
                </>
              )}
            </ul>
            <button
              type="button"
              className="timeline-btn timeline-btn-secondary"
              onClick={() => void onSignOut().then(onClose)}
            >
              {m.signOut}
            </button>
          </div>
        ) : signupSent ? (
          <p className="timeline-auth-sent">{m.signupSent}</p>
        ) : mode === 'signin' ? (
          <form className="timeline-auth-form" onSubmit={(e) => void handleSignIn(e)}>
            <label className="timeline-auth-label">
              {m.email}
              <input
                type="email"
                className="timeline-auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={m.emailPlaceholder}
                required
                autoComplete="email"
              />
            </label>
            <label className="timeline-auth-label">
              {m.password}
              <input
                type="password"
                className="timeline-auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={m.passwordPlaceholder}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="current-password"
              />
            </label>
            {error ? <p className="timeline-auth-error">{error}</p> : null}
            <button type="submit" className="timeline-btn" disabled={busy || !canSubmitSignIn}>
              {busy ? m.signingIn : m.signIn}
            </button>
            <p className="timeline-auth-switch">
              {m.noAccount}{' '}
              <button type="button" className="timeline-auth-link" onClick={() => switchMode('signup')}>
                {m.signUp}
              </button>
            </p>
          </form>
        ) : (
          <form className="timeline-auth-form" onSubmit={(e) => void handleSignUp(e)}>
            <label className="timeline-auth-label">
              {m.email}
              <input
                type="email"
                className="timeline-auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={m.emailPlaceholder}
                required
                autoComplete="email"
              />
            </label>
            <label className="timeline-auth-label">
              {m.password}
              <input
                type="password"
                className="timeline-auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={interpolate(m.passwordMinPlaceholder, { min: MIN_PASSWORD_LENGTH })}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
              />
            </label>
            <label className="timeline-auth-label">
              {m.repeatPassword}
              <input
                type="password"
                className="timeline-auth-input"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                placeholder={m.repeatPasswordPlaceholder}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
              />
            </label>
            {error ? <p className="timeline-auth-error">{error}</p> : null}
            <button type="submit" className="timeline-btn" disabled={busy || !canSubmitSignUp}>
              {busy ? m.creatingAccount : m.signUp}
            </button>
            <p className="timeline-auth-switch">
              {m.hasAccount}{' '}
              <button type="button" className="timeline-auth-link" onClick={() => switchMode('signin')}>
                {m.signIn}
              </button>
            </p>
          </form>
        )}
        </div>
      </div>
    </div>
  )
}
