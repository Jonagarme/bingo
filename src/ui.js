import { BingoGame } from './game.js';

export class BingoUI {
    constructor(game) {
        this.game = game;
        this.boardElement = document.getElementById('bingo-board');
        this.currentBallElement = document.getElementById('current-ball');
        this.historyElement = document.getElementById('history-row');
        this.playerCardElement = document.getElementById('player-card');

        this.initBoard();
        this.renderCard(this.game.generateCard());
    }

    initBoard() {
        this.boardElement.innerHTML = '';
        const letters = ['B', 'I', 'N', 'G', 'O'];

        // Creamos un diseño de 16 columnas (1 cabecera de letra + 15 números por fila)
        letters.forEach((letter, index) => {
            // Celda de cabecera de la letra
            const headerCell = document.createElement('div');
            headerCell.className = `board-header-cell text-${letter.toLowerCase()}`;
            headerCell.textContent = letter;
            this.boardElement.appendChild(headerCell);

            // Celdas de números de esta fila
            const start = index * 15 + 1;
            const end = start + 14;
            for (let i = start; i <= end; i++) {
                const cell = document.createElement('div');
                cell.className = `board-cell cell-${i}`;
                cell.textContent = i;
                cell.dataset.number = i;
                this.boardElement.appendChild(cell);
            }
        });
    }

    updateBoard(number) {
        const cell = this.boardElement.querySelector(`.cell-${number}`);
        if (cell) {
            cell.classList.add('active');
            // Add color class based on letter
            const letter = this.game.getLetter(number);
            cell.classList.add(`ball-${letter.toLowerCase()}`);
        }
    }

    updateCurrentBall(number) {
        if (!number) return;

        const letter = this.game.getLetter(number);
        this.currentBallElement.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center;">
                <span style="font-size: 2rem; margin-bottom: -10px;">${letter}</span>
                <span>${number}</span>
            </div>
        `;
        this.currentBallElement.className = `ball-display ball-${letter.toLowerCase()}`;
        this.currentBallElement.classList.remove('empty');
    }

    updateHistory() {
        this.historyElement.innerHTML = '';
        // Show last 5
        const last5 = this.game.history.slice(0, 5);

        last5.forEach(num => {
            const letter = this.game.getLetter(num);
            const ball = document.createElement('div');
            ball.className = `mini-ball ball-${letter.toLowerCase()}`;
            ball.textContent = num;
            this.historyElement.appendChild(ball);
        });
    }

    renderCard(cardData) {
        this.playerCardElement.innerHTML = '';

        // Headers
        ['B', 'I', 'N', 'G', 'O'].forEach(l => {
            const header = document.createElement('div');
            header.className = `card-header text-${l.toLowerCase()}`;
            header.textContent = l;
            this.playerCardElement.appendChild(header);
        });

        // Grid is 5x5. Data is by column. We need to iterate rows.
        for (let row = 0; row < 5; row++) {
            // Columns B, I, N, G, O
            const cols = ['B', 'I', 'N', 'G', 'O'];
            cols.forEach(colKey => {
                const cell = document.createElement('div');

                if (colKey === 'N' && row === 2) {
                    // Free space
                    cell.className = 'card-cell free';
                    cell.textContent = 'FREE';
                } else {
                    // Adjust index for N column because it has only 4 items
                    let index = row;
                    if (colKey === 'N' && row > 2) index = row - 1;

                    const num = cardData[colKey][index];
                    cell.className = 'card-cell';
                    cell.textContent = num;
                    cell.dataset.number = num;

                    cell.onclick = () => {
                        cell.classList.toggle('marked');
                    };
                }
                this.playerCardElement.appendChild(cell);
            });
        }
    }

    resetUI() {
        this.initBoard();
        this.currentBallElement.innerHTML = '<span>--</span>';
        this.currentBallElement.className = 'ball-display empty';
        this.historyElement.innerHTML = '';
        // Generate new card on reset? Maybe optional.
        this.renderCard(this.game.generateCard());
        this.updateStats(0);
    }

    updateBoardFromGame(game) {
        // Actualizar tablero con números ya sacados
        game.drawnNumbers.forEach(num => {
            this.updateBoard(num);
        });
        this.updateStats(game.drawnNumbers.size);
    }

    updateStats(drawnCount) {
        const countEl = document.getElementById('drawn-count');
        if (countEl) {
            countEl.textContent = drawnCount;
        }
    }
}
