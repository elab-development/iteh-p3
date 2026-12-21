import { useEffect, useMemo, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const PAIRS = [
  {
    key: "image",
    term: "Docker image",
    definition: "Šablon na osnovu kojeg se kreiraju kontejneri"
  },
  {
    key: "container",
    term: "Docker container",
    definition: "Pokrenuta instanca Docker image-a"
  },
  {
    key: "volume",
    term: "Docker volume",
    definition: "Mehanizam za trajno čuvanje podataka"
  },
  {
    key: "network",
    term: "Docker network",
    definition: "Omogućava komunikaciju između servisa"
  }
];

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

export default function App() {
  const terms = useMemo(() => shuffle(PAIRS), []);
  const definitions = useMemo(() => shuffle(PAIRS), []);

  const [selectedTerm, setSelectedTerm] = useState(null);
  const [matchedKeys, setMatchedKeys] = useState([]);
  const [attempts, setAttempts] = useState(0);
  const [errors, setErrors] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [saveStatusType, setSaveStatusType] = useState("");
  const [latestResults, setLatestResults] = useState([]);
  const timerRef = useRef(null);

  const completed = matchedKeys.length === PAIRS.length;

  useEffect(() => {
    loadResults();
  }, []);

  useEffect(() => {
    if (gameStarted && !completed) {
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((value) => value + 1);
      }, 1000);
    }

    return () => window.clearInterval(timerRef.current);
  }, [gameStarted, completed]);

  useEffect(() => {
    if (completed && gameStarted) {
      window.clearInterval(timerRef.current);
      saveResult();
    }
  }, [completed]);

  async function loadResults() {
    try {
      const response = await fetch(`${API_URL}/results`);
      const data = await response.json();

      if (response.ok && data.success) {
        setLatestResults(data.results.slice(0, 5));
      }
    } catch {
      setLatestResults([]);
    }
  }

  async function saveResult() {
    setSaveStatus("Čuvanje rezultata...");
    setSaveStatusType("saving");

    try {
      const response = await fetch(`${API_URL}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attempts,
          errors,
          durationSeconds: Math.max(elapsedSeconds, 1),
          completed: true
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Rezultat nije sačuvan.");
      }

      setSaveStatus("Rezultat je uspešno sačuvan u bazi.");
      setSaveStatusType("success");
      await loadResults();
    } catch {
      setSaveStatus("Problem u upisivanju u bazu");
      setSaveStatusType("error");
    }
  }

  function selectTerm(pair) {
    if (matchedKeys.includes(pair.key)) {
      return;
    }

    if (!gameStarted) {
      setGameStarted(true);
    }

    setSelectedTerm(pair);
  }

  function selectDefinition(pair) {
    if (!selectedTerm || matchedKeys.includes(pair.key)) {
      return;
    }

    setAttempts((value) => value + 1);

    if (selectedTerm.key === pair.key) {
      setMatchedKeys((value) => [...value, pair.key]);
      setSelectedTerm(null);
    } else {
      setErrors((value) => value + 1);
      setSelectedTerm(null);
    }
  }

  function restartGame() {
    window.location.reload();
  }

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Cloud infrastruktura i servisi</p>
          <h1>Cloud Concept Match</h1>
          <p>Povežite Docker pojmove sa odgovarajućim objašnjenjima.</p>
        </div>

        <button className="secondary" onClick={restartGame}>
          Nova igra
        </button>
      </section>

      <section className="stats">
        <div><strong>{attempts}</strong><span>Pokušaji</span></div>
        <div><strong>{errors}</strong><span>Greške</span></div>
        <div><strong>{elapsedSeconds}s</strong><span>Vreme</span></div>
        <div><strong>{matchedKeys.length}/4</strong><span>Parovi</span></div>
      </section>

      <section className="match-board">
        <div className="column">
          <h2>Pojmovi</h2>
          {terms.map((pair) => (
            <button
              key={pair.key}
              className={[
                "match-item",
                selectedTerm?.key === pair.key ? "selected" : "",
                matchedKeys.includes(pair.key) ? "matched" : ""
              ].join(" ")}
              onClick={() => selectTerm(pair)}
              disabled={matchedKeys.includes(pair.key)}
            >
              {pair.term}
            </button>
          ))}
        </div>

        <div className="column">
          <h2>Objašnjenja</h2>
          {definitions.map((pair) => (
            <button
              key={pair.key}
              className={[
                "match-item",
                matchedKeys.includes(pair.key) ? "matched" : ""
              ].join(" ")}
              onClick={() => selectDefinition(pair)}
              disabled={matchedKeys.includes(pair.key)}
            >
              {pair.definition}
            </button>
          ))}
        </div>
      </section>

      {completed && (
        <section className={`result-message ${saveStatusType}`}>
          <h2>Svi pojmovi su uspešno povezani!</h2>
          <p>{saveStatus}</p>
        </section>
      )}

      <section className="results-panel">
        <h2>Poslednji rezultati</h2>
        {latestResults.length === 0 ? (
          <p>Nema sačuvanih rezultata.</p>
        ) : (
          <ul>
            {latestResults.map((result) => (
              <li key={result.id}>
                <strong>{result.username}</strong>
                <span>{result.attempts} pokušaja</span>
                <span>{result.duration_seconds}s</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
