import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createGame, saveBall, completeGame, getIncompleteGames, getGameBalls } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Endpoints API

// Crear nuevo juego
app.post('/api/games', (req, res) => {
    try {
        const gameId = createGame();
        res.json({ gameId, started_at: new Date().toISOString() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Guardar bola sacada
app.post('/api/games/:gameId/balls', (req, res) => {
    try {
        const { gameId } = req.params;
        const { ballNumber } = req.body;
        saveBall(gameId, ballNumber);
        res.json({ success: true, drawn_at: new Date().toISOString() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Marcar juego como completado
app.put('/api/games/:gameId/complete', (req, res) => {
    try {
        const { gameId } = req.params;
        completeGame(gameId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Obtener juegos incompletos
app.get('/api/games/incomplete', (req, res) => {
    try {
        const games = getIncompleteGames();
        res.json(games);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Obtener bolas de un juego específico
app.get('/api/games/:gameId/balls', (req, res) => {
    try {
        const { gameId } = req.params;
        const balls = getGameBalls(gameId);
        res.json(balls);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Servir archivos estáticos del frontend (carpeta dist)
app.use(express.static(join(__dirname, 'dist')));

// Fallback para SPA / Rutas no API
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
        return next();
    }
    if (req.path === '/print.html') {
        return res.sendFile(join(__dirname, 'dist', 'print.html'));
    }
    if (req.path === '/validar.html') {
        return res.sendFile(join(__dirname, 'dist', 'validar.html'));
    }
    res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});
