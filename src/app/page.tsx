"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type TileColor = "correct" | "present" | "absent";
type GuessRow = { word: string; colors: TileColor[] };
type GameStart = { game_id: string; max_guesses: number; word_length: number };
type GameReply = { guess: GuessRow; attempts_used: number; won: boolean; lost: boolean; answer?: string; error?: string };

const API = "http://127.0.0.1:8000/api";
const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const iconPaths: Record<string, string> = {
  help: "M12 18h.01M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  stats: "M4 19V9h4v10H4Zm6 0V5h4v14h-4Zm6 0v-7h4v7h-4Z",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3m10-10h-3M5 12H2m17.07-7.07-2.12 2.12M7.05 16.95l-2.12 2.12m14.14 0-2.12-2.12M7.05 7.05 4.93 4.93",
  hint: "M9 18h6m-5 4h4m-2-20a7 7 0 0 0-4 12.75c.55.38 1 1.04 1 1.75h6c0-.71.45-1.37 1-1.75A7 7 0 0 0 12 2Z",
};

function IconButton({ label, onClick, kind }: { label: string; onClick: () => void; kind: string }) {
  return <button className="icon-button" aria-label={label} title={label} onClick={onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconPaths[kind]} /></svg></button>;
}

export default function Home() {
  const [gameId, setGameId] = useState("");
  const [rows, setRows] = useState<GuessRow[]>([]);
  const [current, setCurrent] = useState("");
  const [message, setMessage] = useState("Connecting to your Python game…");
  const [finished, setFinished] = useState(false);
  const [dialog, setDialog] = useState("");
  const [keyColors, setKeyColors] = useState<Record<string, TileColor>>({});
  const [wins, setWins] = useState(0);
  const [played, setPlayed] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const newGame = useCallback(async () => {
    try {
      const response = await fetch(`${API}/new`, { method: "POST" });
      if (!response.ok) throw new Error("Could not reach the Python server");
      const data: GameStart = await response.json();
      setGameId(data.game_id);
      setRows([]);
      setCurrent("");
      setKeyColors({});
      setFinished(false);
      setMessage("Guess the five-letter word");
      inputRef.current?.focus();
    } catch {
      setMessage("Start the Python server in the terminal: python main.py");
    }
  }, []);

  useEffect(() => { void newGame(); }, [newGame]);

  const addLetter = (letter: string) => {
    if (!finished && current.length < 5) setCurrent((value) => value + letter.toLowerCase());
  };

  const removeLetter = () => setCurrent((value) => value.slice(0, -1));

  const submitGuess = async () => {
    if (finished || !gameId) return;
    if (current.length !== 5) { setMessage("Your guess needs five letters"); return; }
    try {
      const response = await fetch(`${API}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game_id: gameId, guess: current }),
      });
      const data: GameReply = await response.json();
      if (!response.ok) { setMessage(data.error ?? "Something went wrong"); return; }
      setRows((previous) => [...previous, data.guess]);
      setCurrent("");
      setKeyColors((previous) => {
        const next = { ...previous };
        data.guess.word.split("").forEach((letter, index) => {
          const color = data.guess.colors[index];
          if (color === "correct" || (color === "present" && next[letter] !== "correct") || !next[letter]) next[letter] = color;
        });
        return next;
      });
      if (data.won) { setMessage("Brilliant! You found the word."); setFinished(true); setWins((value) => value + 1); setPlayed((value) => value + 1); }
      else if (data.lost) { setMessage(`The word was ${data.answer?.toUpperCase()}. Try another game!`); setFinished(true); setPlayed((value) => value + 1); }
      else setMessage("Keep going!");
    } catch {
      setMessage("Python server disconnected. Run python main.py in the project terminal.");
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") { event.preventDefault(); void submitGuess(); }
      else if (event.key === "Backspace") removeLetter();
      else if (/^[a-zA-Z]$/.test(event.key)) addLetter(event.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const tileFor = (rowIndex: number, columnIndex: number) => {
    const row = rows[rowIndex];
    const letter = row?.word[columnIndex] ?? (rowIndex === rows.length ? current[columnIndex] : "");
    const color = row?.colors[columnIndex];
    return <div key={`${rowIndex}-${columnIndex}`} className={`tile ${letter ? "filled" : ""} ${color ? `tile-${color}` : ""}`} aria-label={letter ? `Letter ${letter}` : "Empty letter"}>{letter}</div>;
  };

  return (
    <main className="game-shell">
      <header className="topbar">
        <button className="menu-button" aria-label="Menu" onClick={() => setDialog("How to play")}>☰</button>
        <div className="brand">WORD<span>GRID</span></div>
        <nav className="top-actions" aria-label="Game menu">
          <IconButton kind="hint" label="Hint" onClick={() => setDialog("Hints")} />
          <IconButton kind="stats" label="Statistics" onClick={() => setDialog("Statistics")} />
          <IconButton kind="help" label="How to play" onClick={() => setDialog("How to play")} />
          <IconButton kind="settings" label="Settings" onClick={() => setDialog("Settings")} />
          <button className="subscribe-button" onClick={() => setDialog("A new word is ready whenever you are.")}>NEW GAME</button>
        </nav>
      </header>

      <section className="game-area" aria-label="Word guessing game">
        <p className="status-message" aria-live="polite">{message}</p>
        <div className="board" role="grid" aria-label="Six guesses, five letters each">
          {Array.from({ length: 6 }, (_, row) => <div className="board-row" role="row" key={row}>{Array.from({ length: 5 }, (_, column) => tileFor(row, column))}</div>)}
        </div>
        <input ref={inputRef} className="screen-reader-input" aria-label="Type your five-letter guess" value={current} maxLength={5} onChange={(event) => setCurrent(event.target.value.toLowerCase().replace(/[^a-z]/g, "").slice(0, 5))} autoComplete="off" />
        {finished ? <button className="play-again" onClick={() => void newGame()}>PLAY AGAIN</button> : null}
        <div className="keyboard" aria-label="On-screen keyboard">
          {KEY_ROWS.map((row, rowIndex) => <div className="keyboard-row" key={row}>{rowIndex === 2 ? <button className="key key-wide" onClick={() => void submitGuess()}>ENTER</button> : null}{row.split("").map((letter) => <button key={letter} className={`key ${keyColors[letter.toLowerCase()] ? `key-${keyColors[letter.toLowerCase()]}` : ""}`} onClick={() => addLetter(letter)}>{letter}</button>)}{rowIndex === 2 ? <button className="key key-wide backspace" aria-label="Delete last letter" onClick={removeLetter}>⌫</button> : null}</div>)}
        </div>
        <p className="python-note"><span className="connection-dot" /> Game logic powered by Python</p>
      </section>

      {dialog ? <div className="modal-backdrop" role="presentation" onClick={() => setDialog("")}><section className="modal" role="dialog" aria-modal="true" aria-label={dialog} onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setDialog("")}>×</button><h2>{dialog}</h2>{dialog === "How to play" ? <p>Guess the hidden five-letter word in six tries. Green means the letter is correct and in the right place. Yellow means it is in the word but in another place. Gray means it is not in the word.</p> : dialog === "Statistics" ? <p>Games played: {played}<br />Games won: {wins}</p> : dialog === "Settings" ? <p>Use your keyboard or the on-screen keys. Press Enter to submit and Backspace to delete.</p> : <p>{dialog === "Hints" ? "Try a word with five different letters to learn more about the hidden word." : dialog}</p>}<button className="modal-action" onClick={() => setDialog("")}>GOT IT</button></section></div> : null}
    </main>
  );
}
