import { useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { LanguagePicker, useLocale } from './locale.jsx';

const credentials = { user: 'officer', password: 'Demo@2026' };
const navigation = [
  ['overview', 'grid', 'ಕಾರ್ಯಫಲಕ'],
  ['queue', 'inbox', 'ಅರ್ಜಿಗಳ ಪಟ್ಟಿ'],
  ['closed', 'history', 'ಇತಿಹಾಸ'],
];

function Brand() {
  const { t } = useLocale();
  return (
    <div className="brand">
      <img src={import.meta.env.BASE_URL + 'mark.svg'} width="42" height="42" alt="" />
      <div><strong>{t('ನಾಡಕಾರ್ಯ')}</strong><span>{t('ಕಂದಾಯ ಸೇವಾ ಕಾರ್ಯಕ್ಷೇತ್ರ')}</span></div>
    </div>
  );
}

export function SignIn({ onSignIn }) {
  const { t } = useLocale();
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState(false);
  const submitButton = useRef(null);

  function fillDemo() {
    setUser(credentials.user);
    setPassword(credentials.password);
    submitButton.current.focus();
  }

  function submit(event) {
    event.preventDefault();
    if (user.trim() !== credentials.user || password !== credentials.password) {
      setInvalid(true);
      return;
    }
    onSignIn();
  }

  return (
    <main className="login-shell">
      <section className="login-intro">
        <Brand />
        <div className="login-copy">
          <span className="eyebrow"><Icon name="pin" size={17} /> {t('ತುಮಕೂರು, ಕರ್ನಾಟಕ')}</span>
          <h1>{t('ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ')}</h1>
          <p>{t('ಅರ್ಜಿಗಳ ಪರಿಶೀಲನೆ, ಕ್ಷೇತ್ರ ವರದಿ ಮತ್ತು ಅಂತಿಮ ನಿರ್ಧಾರ ಒಂದೇ ಕಡೆ.')}</p>
        </div>
        <div className="login-foot"><Icon name="info" size={17} /> {t('ಪ್ರಾತ್ಯಕ್ಷಿಕೆ · ಕಲ್ಪಿತ ಅರ್ಜಿಗಳು')}</div>
      </section>
      <section className="login-pane">
        <LanguagePicker />
        <form id="login" className="login-form" onSubmit={submit}>
          <span className="login-icon"><Icon name="user" size={25} /></span>
          <h2>{t('ಅಧಿಕಾರಿ ಪ್ರವೇಶ')}</h2>
          <p>{t('ಕಾರ್ಯಫಲಕ ತೆರೆಯಲು ಮಾದರಿ ಖಾತೆ ಬಳಸಿ.')}</p>
          <label htmlFor="username">{t('ಬಳಕೆದಾರ ಹೆಸರು')}</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none"
            value={user} onChange={(event) => setUser(event.target.value)} required />
          <label htmlFor="password">{t('ಗುಪ್ತಪದ')}</label>
          <input id="password" name="password" type="password" autoComplete="current-password"
            value={password} onChange={(event) => setPassword(event.target.value)} required />
          <p className="error" id="login-error" role="alert">
            {invalid && t('ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಗುಪ್ತಪದ ಸರಿಯಾಗಿಲ್ಲ.')}
          </p>
          <button className="button primary" type="submit" ref={submitButton}>{t('ಪ್ರವೇಶಿಸಿ')}</button>
          <button className="button demo-fill" type="button" id="fill-demo" onClick={fillDemo}>
            {t('ಮಾದರಿ ವಿವರಗಳನ್ನು ತುಂಬಿಸಿ')} <code>{credentials.user} / {credentials.password}</code>
          </button>
        </form>
      </section>
    </main>
  );
}

export function Workspace({ page, navigate, onSignOut, children }) {
  const { t } = useLocale();
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav aria-label={t('ಮುಖ್ಯ ಸಂಚರಣೆ')}>
          {navigation.map(([id, icon, name]) => (
            <button key={id} data-page={id} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon name={icon} size={19} /> <span>{t(name)}</span>
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="office">
            <span><Icon name="pin" size={18} /></span>
            <div>{t('ತುಮಕೂರು ಜಿಲ್ಲೆ')}<small>{t('ಮಾದರಿ ಕಚೇರಿ')}</small></div>
          </div>
          <button id="logout" className="logout" onClick={onSignOut}>
            <Icon name="exit" size={18} /> <span>{t('ನಿರ್ಗಮಿಸಿ')}</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="top-context"><Icon name="file" size={19} /> {t('ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ')}</div>
          <div className="top-user">
            <span className="demo-badge">{t('ಮಾದರಿ')}</span>
            <span className="avatar"><Icon name="user" /></span>
            <span className="user-name">{t('ಮಾದರಿ ಅಧಿಕಾರಿ')}</span>
            <LanguagePicker />
          </div>
        </header>
        <main id="main" className="content">{children}</main>
      </div>
    </div>
  );
}
