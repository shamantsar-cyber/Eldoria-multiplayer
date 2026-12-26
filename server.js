const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));
app.get("/health", (_, res) => res.json({ ok: true, players: io.engine.clientsCount }));

const players = new Map();
const cleanName = value => String(value || "Путник").replace(/[<>]/g, "").trim().slice(0, 16) || "Путник";
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || 0));

io.on("connection", socket => {
  socket.on("join", data => {
    const name = cleanName(data?.name);
    const hue = Math.floor(Math.random() * 360);
    players.set(socket.id, {
      id: socket.id, name, x: clamp(data?.x, -550, 550),
      z: clamp(data?.z, -550, 550), rot: 0, hue
    });
    socket.emit("welcome", { id: socket.id, players: [...players.values()] });
    socket.broadcast.emit("player-joined", players.get(socket.id));
    io.emit("system-message", `${name} вошёл в Элдорию.`);
  });

  socket.on("move", data => {
    const p = players.get(socket.id);
    if (!p) return;
    p.x = clamp(data?.x, -550, 550);
    p.z = clamp(data?.z, -550, 550);
    p.rot = clamp(data?.rot, -Math.PI * 2, Math.PI * 2);
    socket.broadcast.emit("player-moved", p);
  });

  socket.on("chat", message => {
    const p = players.get(socket.id);
    if (!p) return;
    const text = String(message || "").replace(/[<>]/g, "").trim().slice(0, 180);
    if (text) io.emit("chat-message", { name: p.name, text, hue: p.hue });
  });

  socket.on("disconnect", () => {
    const p = players.get(socket.id);
    if (!p) return;
    players.delete(socket.id);
    io.emit("player-left", socket.id);
    io.emit("system-message", `${p.name} покинул Элдорию.`);
  });
});

server.listen(PORT, () => console.log(`Eldoria multiplayer server listening on ${PORT}`));
