import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'bingo.db'));

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    completed INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS balls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    ball_number INTEGER NOT NULL,
    drawn_at TEXT NOT NULL,
    FOREIGN KEY (game_id) REFERENCES games(id)
  );
`);

// Funciones auxiliares
export const createGame = () => {
    const stmt = db.prepare('INSERT INTO games (started_at) VALUES (?)');
    const result = stmt.run(new Date().toISOString());
    return result.lastInsertRowid;
};

export const saveBall = (gameId, ballNumber) => {
    const stmt = db.prepare('INSERT INTO balls (game_id, ball_number, drawn_at) VALUES (?, ?, ?)');
    stmt.run(gameId, ballNumber, new Date().toISOString());
};

export const completeGame = (gameId) => {
    const stmt = db.prepare('UPDATE games SET completed = 1 WHERE id = ?');
    stmt.run(gameId);
};

export const getIncompleteGames = () => {
    const stmt = db.prepare(`
    SELECT g.id, g.started_at, COUNT(b.id) as balls_drawn
    FROM games g
    LEFT JOIN balls b ON g.id = b.game_id
    WHERE g.completed = 0
    GROUP BY g.id
    ORDER BY g.started_at DESC
  `);
    return stmt.all();
};

export const getGameBalls = (gameId) => {
    const stmt = db.prepare('SELECT ball_number, drawn_at FROM balls WHERE game_id = ? ORDER BY drawn_at ASC');
    return stmt.all(gameId);
};

export default db;
