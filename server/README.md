# Group Engagement relay server

A minimal WebSocket relay that replaces the old PeerJS/WebRTC peer-to-peer
connection. The teacher's page and every student's phone open a plain
`wss://` connection to this server, which relays votes between them. No
STUN/TURN/ICE negotiation involved, so it isn't affected by NAT/client
isolation on school WiFi.

## Protocol

- Teacher sends `{"type":"create"}` -> server replies `{"type":"created","room":"AB12C"}`.
- Student sends `{"type":"join","room":"AB12C"}` -> server replies
  `{"type":"joined","voterId":"..."}` or `{"type":"error","reason":"room-not-found"}`.
  Teacher is notified `{"type":"voter-joined","voterId":"..."}`.
- Student sends `{"type":"vote","value":"yes"|"no"}` -> teacher receives
  `{"type":"vote","voterId":"...","value":"yes"|"no"}`.
- On a student disconnecting, teacher receives `{"type":"voter-left","voterId":"..."}`.
- If the teacher disconnects, all students in that room receive
  `{"type":"error","reason":"teacher-disconnected"}` and the room is closed.

## Deploy (VPS running Caddy)

1. Copy this `server/` directory to the VPS, e.g. `/opt/sotbf-group-engagement/server`.
2. `cp .env.example .env` and adjust `PORT` if needed.
3. `npm install --production`
4. Install as a systemd service:
   ```
   sudo cp sotbf-group-engagement.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now sotbf-group-engagement
   ```
5. Point a subdomain at the VPS (e.g. `vote.yourdomain.com`) and add to your
   Caddyfile:
   ```
   vote.yourdomain.com {
       reverse_proxy localhost:8080
   }
   ```
   Caddy handles TLS (Let's Encrypt) and the WebSocket upgrade automatically
   — no extra config needed. Reload with `sudo systemctl reload caddy`.
6. Update `WS_URL` in `game-source/public/game/assets/text/groupEngagement.js`
   and `game-source/public/game/assets/vote.html` to
   `wss://vote.yourdomain.com`, then rebuild the game (`npm run build` in
   `game-source/`).
