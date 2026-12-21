import { useEffect, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SYMBOLS = [
  { key: "docker", label: "Docker", icon: "🐳" },
  { key: "linux", label: "Linux", icon: "🐧" },
  { key: "kubernetes", label: "Kubernetes", icon: "☸️" },
  { key: "cloud", label: "Cloud", icon: "☁️" }
];

function createDeck() {
  return SYMBOLS
    .flatMap((symbol) => [
      { ...symbol, id: `${symbol.key}-1` },
      { ...symbol, id: `${symbol.key}-2` }
    ])
    .sort(() => Math.random() - 0.5);
}

export default function App() {
  const [cards, setCards] = useState(createDeck);
  const [openedIds, setOpenedIds] = useState([]);
  const [matchedKeys, setMatchedKeys] = useState([]);
  const [attempts, setAttempts] = useState(0);
  const [errors, setErrors] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [saveStatusType, setSaveStatusType] = useState("");
  const [latestResults, setLatestResults] = useState([]);
  const timerRef = useRef(null);

  const completed = matchedKeys.length === SYMBOLS.length;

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
    setSaveStatusType("");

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
    } catch (error) {
      const message =
        error.message.trim() === "Result could not be saved."
          ? "Problem u upisivanju u bazu"
          : error.message;

      setSaveStatus(message);
      setSaveStatusType("error");
    }
  }

  function openCard(card) {
    if (
      completed ||
      openedIds.includes(card.id) ||
      matchedKeys.includes(card.key) ||
      openedIds.length === 2
    ) {
      return;
    }

    if (!gameStarted) {
      setGameStarted(true);
    }

    const nextOpenedIds = [...openedIds, card.id];
    setOpenedIds(nextOpenedIds);

    if (nextOpenedIds.length === 2) {
      setAttempts((value) => value + 1);

      const firstCard = cards.find((item) => item.id === nextOpenedIds[0]);
      const secondCard = cards.find((item) => item.id === nextOpenedIds[1]);

      if (firstCard.key === secondCard.key) {
        window.setTimeout(() => {
          setMatchedKeys((value) => [...value, firstCard.key]);
          setOpenedIds([]);
        }, 450);
      } else {
        setErrors((value) => value + 1);
        window.setTimeout(() => setOpenedIds([]), 850);
      }
    }
  }

  function restartGame() {
    window.clearInterval(timerRef.current);
    setCards(createDeck());
    setOpenedIds([]);
    setMatchedKeys([]);
    setAttempts(0);
    setErrors(0);
    setElapsedSeconds(0);
    setGameStarted(false);
    setSaveStatus("");
    setSaveStatusType("");
  }

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Cloud infrastruktura i servisi</p>
          <h1>Cloud Memory Game</h1>
          <p>Pronađite četiri para cloud pojmova.</p>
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

      <section className="game-grid">
        {cards.map((card) => {
          const visible =
            openedIds.includes(card.id) || matchedKeys.includes(card.key);

          return (
            <button
              key={card.id}
              className={`memory-card ${visible ? "visible" : ""}`}
              onClick={() => openCard(card)}
            >
              <span className="card-back">?</span>
              <span className="card-front">
                <span className="icon">{card.icon}</span>
                <span>{card.label}</span>
              </span>
            </button>
          );
        })}
      </section>

      {completed && (
        <section className={`result-message ${saveStatusType}`}>
          <h2>Igra je završena!</h2>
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
