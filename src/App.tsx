import { useEffect, useState } from 'react'
import type { Role } from './data/types'
import { useApp } from './lib/useApp'
import { TopBar } from './components/TopBar'
import { Welcome, RolePicker } from './components/Welcome'
import { Feed } from './components/Feed'
import { DiagnosisPage } from './components/DiagnosisPage'
import { MePage } from './components/MePage'
import { ProfileDialog } from './components/ProfileDialog'
import { SettingsDialog } from './components/SettingsDialog'
import { Modal } from './components/Modal'

type Route = 'feed' | 'diagnosis' | 'me'

function routeFromHash(hash: string): Route {
  if (hash.startsWith('#/diagnosis')) return 'diagnosis'
  if (hash.startsWith('#/me')) return 'me'
  return 'feed'
}

export default function App() {
  const app = useApp()
  const [route, setRoute] = useState<Route>(() => routeFromHash(window.location.hash))
  const [profileOpen, setProfileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [picker, setPicker] = useState<{ open: boolean; name: string }>({ open: false, name: '' })
  const hasProfile = Boolean(app.state.profile)

  const navigate = (hash: string) => {
    if (window.location.hash === hash) {
      setRoute(routeFromHash(hash))
      return
    }
    window.location.hash = hash
  }

  useEffect(() => {
    const onChange = () => setRoute(routeFromHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    if (!hasProfile && window.location.hash === '#/me') navigate('#/')
  }, [hasProfile])

  const startWithRole = (role: Role) => {
    app.start(picker.name, role)
    setPicker({ open: false, name: '' })
    navigate('#/')
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {app.t('nav.feed')}
      </a>
      <TopBar
        app={app}
        showAccount={hasProfile}
        navigate={navigate}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div id="main" tabIndex={-1}>
        {!hasProfile && route !== 'diagnosis' ? (
          <Welcome
            app={app}
            onDiagnosis={() => navigate('#/diagnosis')}
            onChooseRole={(name) => setPicker({ open: true, name })}
          />
        ) : null}

        {route === 'diagnosis' ? (
          <DiagnosisPage app={app} navigate={navigate} />
        ) : null}

        {hasProfile && route === 'feed' ? <Feed app={app} navigate={navigate} /> : null}

        {hasProfile && route === 'me' ? (
          <MePage app={app} navigate={navigate} onOpenSettings={() => setSettingsOpen(true)} />
        ) : null}
      </div>

      <Modal
        open={profileOpen && hasProfile}
        onClose={() => setProfileOpen(false)}
        labelledBy="profile-dialog-title"
        className="dialog-sheet"
      >
        <ProfileDialog
          app={app}
          onClose={() => setProfileOpen(false)}
          navigate={navigate}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      </Modal>

      <Modal
        open={picker.open}
        onClose={() => setPicker({ open: false, name: '' })}
        labelledBy="role-picker-title"
        className="dialog-wide"
      >
        <RolePicker
          app={app}
          open={picker.open}
          name={picker.name}
          onClose={() => setPicker({ open: false, name: '' })}
          onStart={startWithRole}
        />
      </Modal>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        labelledBy="settings-title"
        className="dialog-settings"
      >
        <SettingsDialog app={app} onClose={() => setSettingsOpen(false)} />
      </Modal>

      {app.toast ? (
        <p className={app.toast.tone === 'error' ? 'toast toast-error' : 'toast'} role="status" aria-live="polite">
          {app.toast.text}
        </p>
      ) : null}
    </>
  )
}
