import os
import sys
import json
import uuid
import random
import subprocess
from urllib.parse import urlparse, parse_qs
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

# Port to bind
PORT = 8000

# In-memory database of game lobbies
# Structure:
# {
#   "LOBBY_CODE": {
#     "code": "LOBBY_CODE",
#     "state": { ... game state ... },
#     "players": {
#       "south": "TOKEN_1",
#       "north": "TOKEN_2" or None
#     },
#     "spectators": ["TOKEN_3", ...]
#   }
# }
LOBBIES = {}

# Helper to run the JS engine
def run_node_engine(state, move):
    node_path = "/home/sentajomichizaki/.cache/ms-playwright-go/1.57.0/node"
    if not os.path.exists(node_path):
        node_path = "node"
    
    script_path = os.path.join(os.path.dirname(__file__), "node_wrapper.js")
    
    result = subprocess.run(
        [node_path, script_path, json.dumps(state), json.dumps(move)],
        capture_output=True,
        text=True,
        check=True
    )
    return json.loads(result.stdout)

# Helper to load initial state by calling JS createGame()
def get_initial_state(starting_player="south"):
    node_path = "/home/sentajomichizaki/.cache/ms-playwright-go/1.57.0/node"
    if not os.path.exists(node_path):
        node_path = "node"
    
    # We can evaluate createGame in node
    js_code = f"const {{ createGame }} = require('./public/js/core/state.js'); console.log(JSON.stringify(createGame('{starting_player}')));"
    result = subprocess.run(
        [node_path, "-e", js_code],
        cwd=os.path.dirname(__file__),
        capture_output=True,
        text=True,
        check=True
    )
    return json.loads(result.stdout)

class GameRequestHandler(BaseHTTPRequestHandler):
    
    def log_message(self, format, *args):
        # Silence normal request logging to keep console clean
        pass

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

    def send_error_json(self, message, status=400):
        self.send_json({"error": message}, status)

    def do_GET(self):
        parsed_path = urlparse(self.path)
        path = parsed_path.path
        query = parse_qs(parsed_path.query)

        # API: Get game state
        if path == '/api/state':
            code = query.get('code', [None])[0]
            token = query.get('token', [None])[0]
            
            if not code or code not in LOBBIES:
                return self.send_error_json("Partie introuvable.", 404)
            
            lobby = LOBBIES[code]
            
            # Determine role of the requesting client
            role = "spectator"
            if lobby["players"]["south"] == token:
                role = "south"
            elif lobby["players"]["north"] == token:
                role = "north"
            
            opponent_joined = lobby["players"]["north"] is not None
            
            self.send_json({
                "lobbyCode": code,
                "role": role,
                "opponentJoined": opponent_joined,
                "state": lobby["state"]
            })
            return

        # Serve static files
        if path == '/':
            path = '/index.html'

        # Build absolute path to file in public directory
        public_dir = os.path.join(os.path.dirname(__file__), 'public')
        file_path = os.path.abspath(os.path.join(public_dir, path.lstrip('/')))
        
        # Security check: ensure path is inside the public folder
        if not file_path.startswith(public_dir):
            self.send_error("Forbidden", 403)
            return

        if os.path.exists(file_path) and os.path.isfile(file_path):
            # Guess content type
            content_type = 'text/html'
            if file_path.endswith('.css'):
                content_type = 'text/css'
            elif file_path.endswith('.js'):
                content_type = 'application/javascript'
            elif file_path.endswith('.png'):
                content_type = 'image/png'
            elif file_path.endswith('.svg'):
                content_type = 'image/svg+xml'
                
            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.end_headers()
            
            with open(file_path, 'rb') as f:
                self.wfile.write(f.read())
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"File not found")

    def do_POST(self):
        parsed_path = urlparse(self.path)
        path = parsed_path.path
        
        # Read request body
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else ""
        
        data = {}
        if body:
            try:
                data = json.loads(body)
            except json.JSONDecodeError:
                pass

        # API: Create game
        if path == '/api/create':
            # Generate a 4-digit code
            code = str(random.randint(1000, 9999))
            while code in LOBBIES:
                code = str(random.randint(1000, 9999))
                
            player_token = str(uuid.uuid4())
            initial_state = get_initial_state("south")
            
            LOBBIES[code] = {
                "code": code,
                "state": initial_state,
                "players": {
                    "south": player_token,
                    "north": None
                },
                "spectators": []
            }
            
            self.send_json({
                "lobbyCode": code,
                "playerToken": player_token,
                "role": "south"
            })
            return

        # API: Join game
        elif path == '/api/join':
            code = data.get('code')
            if not code or code not in LOBBIES:
                return self.send_error_json("Code de partie invalide ou partie inexistante.", 404)
                
            lobby = LOBBIES[code]
            player_token = str(uuid.uuid4())
            
            # If player 2 (north) is free, join as north
            if lobby["players"]["north"] is None:
                lobby["players"]["north"] = player_token
                role = "north"
            else:
                # Join as spectator
                lobby["spectators"].append(player_token)
                role = "spectator"
                
            self.send_json({
                "lobbyCode": code,
                "playerToken": player_token,
                "role": role
            })
            return

        # API: Make move
        elif path == '/api/move':
            code = data.get('code')
            token = data.get('token')
            pit_index = data.get('pitIndex')
            
            if not code or code not in LOBBIES:
                return self.send_error_json("Partie introuvable.", 404)
                
            lobby = LOBBIES[code]
            
            # Resolve role
            role = None
            if lobby["players"]["south"] == token:
                role = "south"
            elif lobby["players"]["north"] == token:
                role = "north"
                
            if not role:
                return self.send_error_json("Action non autorisée (spectateur ou token invalide).", 403)
                
            if lobby["state"]["currentPlayer"] != role:
                return self.send_error_json("Ce n'est pas votre tour de jouer.", 400)
                
            # Call JS engine to apply move
            try:
                move = {"player": role, "pitIndex": int(pit_index)}
                result = run_node_engine(lobby["state"], move)
                
                if result.get("ok"):
                    lobby["state"] = result.get("state")
                    self.send_json({
                        "ok": True,
                        "state": lobby["state"],
                        "action": result.get("action")
                    })
                else:
                    self.send_error_json(result.get("error", "Coup non valide."))
            except Exception as e:
                self.send_error_json(f"Erreur interne lors de la résolution du coup: {str(e)}", 500)
            return

        # API: Reset game
        elif path == '/api/reset':
            code = data.get('code')
            token = data.get('token')
            
            if not code or code not in LOBBIES:
                return self.send_error_json("Partie introuvable.", 404)
                
            lobby = LOBBIES[code]
            
            # Only players can reset
            if token != lobby["players"]["south"] and token != lobby["players"]["north"]:
                return self.send_error_json("Action non autorisée.", 403)
                
            lobby["state"] = get_initial_state("south")
            self.send_json({
                "ok": True,
                "state": lobby["state"]
            })
            return

        else:
            self.send_response(404)
            self.end_headers()

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    """Handle requests in a separate thread."""
    pass

def run():
    server_address = ('', PORT)
    httpd = ThreadedHTTPServer(server_address, GameRequestHandler)
    print(f"Serveur de jeu Songho démarré sur http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêt du serveur.")
        httpd.server_close()
        sys.exit(0)

if __name__ == '__main__':
    run()
