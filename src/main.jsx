import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { translate } from './i18n.mjs';
import { clearSession, hasSession, readLanguage, readRecords, startSession, writeLanguage } from './storage.mjs';
import { CaseDetail } from './components/CaseDetail.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { SignIn, Workspace } from './components/Layout.jsx';
import { Locale } from './components/locale.jsx';
import './style.css';

function App() {
  const [language, setLanguage] = useState(readLanguage);
  const [signedIn, setSignedIn] = useState(hasSession);
  const [records, setRecords] = useState(readRecords);
  const [page, setPage] = useState('overview');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [openId, openRecord] = useState(null);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);
  const record = records.find((entry) => entry.id === openId);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translate(language, 'ನಾಡಕಾರ್ಯ') + ' · ' + translate(language, 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ');
  }, [language]);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  function selectLanguage(value) {
    writeLanguage(value);
    setLanguage(value);
  }

  function navigate(nextPage, nextFilter = 'all') {
    setPage(nextPage);
    setFilter(nextFilter);
    setQuery('');
    openRecord(null);
    window.scrollTo(0, 0);
  }

  function signIn() {
    setRecords(startSession());
    setSignedIn(true);
  }

  function signOut() {
    clearSession();
    setSignedIn(false);
    navigate('overview');
    setNotice('');
  }

  function announce(message) {
    clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(''), 4500);
  }

  return (
    <Locale.Provider value={{ language, selectLanguage }}>
      {signedIn ? (
        <Workspace page={page} navigate={navigate} onSignOut={signOut}>
          {record ? (
            <CaseDetail key={`${record.id}:${record.history.length}:${record.history.at(-1).at}`}
              record={record} onBack={() => openRecord(null)} onRecordsChange={setRecords} announce={announce} />
          ) : (
            <Dashboard records={records} page={page} filter={filter} setFilter={setFilter}
              query={query} setQuery={setQuery} openRecord={openRecord} navigate={navigate} />
          )}
        </Workspace>
      ) : (
        <SignIn onSignIn={signIn} />
      )}
      <div id="announcement" role="status" aria-live="polite">{notice && translate(language, notice)}</div>
    </Locale.Provider>
  );
}

createRoot(document.getElementById('app')).render(<App />);
