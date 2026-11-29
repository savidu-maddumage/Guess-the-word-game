import json
import random
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from uuid import uuid4

WORDS = ["apple", "chair", "grape", "plant", "smile", "crane", "brick", "cloud","clear", "flame", "globe", "house", "jelly", "knife", "lemon", "mango", "night", "ocean", "piano", "queen", "river", "stone", "table", "uncle", "vivid", "water", "xenon", "yacht", "zebra"]
MAX_GUESSES = 6
GAMES = {}


def score_guess(guess, answer):
    """Return Wordle-style colors, accounting for repeated letters."""
    colors = ["absent"] * len(answer)
    remaining = {}

    for index, letter in enumerate(answer):
        if guess[index] == letter:
            colors[index] = "correct"
        else:
            remaining[letter] = remaining.get(letter, 0) + 1

    for index, letter in enumerate(guess):
        if colors[index] == "correct":
            continue
        if remaining.get(letter, 0) > 0:
            colors[index] = "present"
            remaining[letter] -= 1

    return colors


class GameHandler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "http://localhost:3000")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "http://localhost:3000")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/health":
            self.send_json(200, {"ok": True, "message": "Python game server is running"})
        else:
            self.send_json(404, {"error": "Endpoint not found"})

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "Please send valid JSON"})
            return

        if self.path == "/api/new":
            game_id = str(uuid4())
            GAMES[game_id] = {"answer": random.choice(WORDS), "guesses": []}
            self.send_json(200, {"game_id": game_id, "max_guesses": MAX_GUESSES, "word_length": 5})
            return

        if self.path == "/api/guess":
            game = GAMES.get(data.get("game_id"))
            guess = str(data.get("guess", "")).lower().strip()
            if not game:
                self.send_json(404, {"error": "Start a new game first"})
                return
            if len(guess) != 5 or not guess.isalpha():
                self.send_json(400, {"error": "Enter exactly five letters"})
                return
            if len(game["guesses"]) >= MAX_GUESSES:
                self.send_json(400, {"error": "No guesses left. Start a new game!"})
                return

            colors = score_guess(guess, game["answer"])
            game["guesses"].append({"word": guess, "colors": colors})
            won = guess == game["answer"]
            lost = not won and len(game["guesses"]) == MAX_GUESSES
            response = {
                "guess": game["guesses"][-1],
                "attempts_used": len(game["guesses"]),
                "won": won,
                "lost": lost,
            }
            if lost:
                response["answer"] = game["answer"]
            self.send_json(200, response)
            return

        self.send_json(404, {"error": "Endpoint not found"})

    def log_message(self, format_string, *args):
        print(f"Python game server: {args[0]}")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), GameHandler)
    print("Python game server ready at http://127.0.0.1:8000")
    print("Leave this window open while you play in Next.js.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nPython game server stopped.")
        server.server_close()
