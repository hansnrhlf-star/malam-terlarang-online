# Malam Terlarang Online

Struktur: server.js (room, pemain, match, AI hantu), public/index.html (game), public/net.js (multiplayer + voice), test.js.

## Jalankan
    npm install
    npm test
    npm start        # buka http://localhost:3000

## Lewat internet
1. Unggah folder ini ke repository GitHub.
2. Di hosting Node.js yang mendukung WebSocket (mis. Render, Railway, VPS): build `npm install`, start `npm start`.
3. Buka URL HTTPS-nya di kedua perangkat. Mikrofon hanya berjalan di HTTPS (atau localhost).

Voice memakai WebRTC. Di sebagian jaringan seluler perlu TURN: set TURN_URL, TURN_USER, TURN_PASS.
Jalankan satu instance saja; room disimpan di memori. Tidak ada akun atau password.
