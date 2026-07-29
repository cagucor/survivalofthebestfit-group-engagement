require('dotenv').config();
const crypto = require('crypto');
const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const ROOM_CODE_LENGTH = 5;
const HEARTBEAT_INTERVAL_MS = 30000;

const wss = new WebSocket.Server({ port: PORT });

// room code -> { teacher: ws, voters: Map(voterId -> ws) }
const rooms = new Map();

function send(ws, msg) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function generateRoomCode() {
  let code;
  do {
    code = Array.from({ length: ROOM_CODE_LENGTH }, () =>
      ROOM_CODE_CHARS[crypto.randomInt(ROOM_CODE_CHARS.length)]
    ).join('');
  } while (rooms.has(code));
  return code;
}

function generateVoterId() {
  return crypto.randomBytes(4).toString('hex');
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  let role = null; // 'teacher' | 'voter'
  let room = null;
  let voterId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (err) {
      return;
    }

    if (msg.type === 'create') {
      room = generateRoomCode();
      role = 'teacher';
      rooms.set(room, { teacher: ws, voters: new Map() });
      send(ws, { type: 'created', room });
      return;
    }

    if (msg.type === 'join') {
      const r = rooms.get(msg.room);
      if (!r) {
        send(ws, { type: 'error', reason: 'room-not-found' });
        return;
      }
      room = msg.room;
      role = 'voter';
      voterId = generateVoterId();
      r.voters.set(voterId, ws);
      send(ws, { type: 'joined', voterId });
      send(r.teacher, { type: 'voter-joined', voterId });
      return;
    }

    if (msg.type === 'vote' && role === 'voter') {
      const r = rooms.get(room);
      if (!r) return;
      send(r.teacher, { type: 'vote', voterId, value: msg.value });
      return;
    }
  });

  ws.on('close', () => {
    if (role === 'teacher' && room) {
      const r = rooms.get(room);
      if (r) {
        for (const voterWs of r.voters.values()) {
          send(voterWs, { type: 'error', reason: 'teacher-disconnected' });
        }
        rooms.delete(room);
      }
    } else if (role === 'voter' && room) {
      const r = rooms.get(room);
      if (r) {
        r.voters.delete(voterId);
        send(r.teacher, { type: 'voter-left', voterId });
      }
    }
  });
});

const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      ws.terminate();
      return;
    }
    ws.isAlive = false;
    ws.ping();
  });
}, HEARTBEAT_INTERVAL_MS);

wss.on('close', () => clearInterval(heartbeat));

console.log(`WebSocket relay server listening on port ${PORT}`);
