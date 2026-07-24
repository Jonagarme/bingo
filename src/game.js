const API_URL = '/api';

export class BingoGame {
    constructor() {
        this.drawnNumbers = new Set();
        this.history = [];
        this.totalBalls = 75;
        this.gameId = null;
    }

    async startNewGame() {
        try {
            const response = await fetch(`${API_URL}/games`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();
            this.gameId = data.gameId;
            this.drawnNumbers.clear();
            this.history = [];
            return this.gameId;
        } catch (error) {
            console.error('Error al crear juego:', error);
            return null;
        }
    }

    async drawBall() {
        if (this.drawnNumbers.size >= this.totalBalls) {
            return null;
        }

        let ball;
        do {
            ball = Math.floor(Math.random() * this.totalBalls) + 1;
        } while (this.drawnNumbers.has(ball));

        this.drawnNumbers.add(ball);
        this.history.unshift(ball);

        // Guardar en backend
        if (this.gameId) {
            try {
                await fetch(`${API_URL}/games/${this.gameId}/balls`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ballNumber: ball })
                });
            } catch (error) {
                console.error('Error al guardar bola:', error);
            }
        }

        return ball;
    }

    async loadGame(gameId) {
        try {
            const response = await fetch(`${API_URL}/games/${gameId}/balls`);
            const balls = await response.json();

            this.gameId = gameId;
            this.drawnNumbers.clear();
            this.history = [];

            balls.forEach(ball => {
                this.drawnNumbers.add(ball.ball_number);
                this.history.unshift(ball.ball_number);
            });


            return true;
        } catch (error) {
            console.error('Error al cargar juego:', error);
            return false;
        }
    }

    async completeGame() {
        if (this.gameId) {
            try {
                await fetch(`${API_URL}/games/${this.gameId}/complete`, {
                    method: 'PUT'
                });
            } catch (error) {
                console.error('Error al completar juego:', error);
            }
        }
    }

    reset() {
        this.drawnNumbers.clear();
        this.history = [];
        this.gameId = null;
    }

    getLetter(number) {
        if (number <= 15) return 'B';
        if (number <= 30) return 'I';
        if (number <= 45) return 'N';
        if (number <= 60) return 'G';
        return 'O';
    }

    generateCard() {
        const card = {
            B: this.getRandomSet(1, 15, 5),
            I: this.getRandomSet(16, 30, 5),
            N: this.getRandomSet(31, 45, 4), // 4 numbers + free space
            G: this.getRandomSet(46, 60, 5),
            O: this.getRandomSet(61, 75, 5)
        };
        return card;
    }

    getRandomSet(min, max, count) {
        const set = new Set();
        while (set.size < count) {
            set.add(Math.floor(Math.random() * (max - min + 1)) + min);
        }
        return Array.from(set);
    }
}
