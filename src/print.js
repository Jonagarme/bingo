// src/print.js - Genera cartones de bingo para impresión
// Lee el parámetro 'count' de la URL (default 1) y genera esa cantidad de cartones

function getLetterRanges() {
    return {
        B: [1, 15],
        I: [16, 30],
        N: [31, 45],
        G: [46, 60],
        O: [61, 75]
    };
}

function getRandomSet(min, max, count) {
    const set = new Set();
    while (set.size < count) {
        const num = Math.floor(Math.random() * (max - min + 1)) + min;
        set.add(num);
    }
    return Array.from(set).sort((a, b) => a - b);
}

function generateCard() {
    const ranges = getLetterRanges();
    const card = {};
    for (const [letter, [min, max]] of Object.entries(ranges)) {
        const count = letter === 'N' ? 4 : 5;
        card[letter] = getRandomSet(min, max, count);
    }
    return card;
}

function createCardElement(card, globalCardIndex, colType, gameId, comboInfo = null) {
    const container = document.createElement('div');
    container.className = 'bingo-card-print';

    // Corner badge ribbon for Tabla X
    const badge = document.createElement('div');
    badge.className = `card-corner-badge ${colType}`;
    badge.innerHTML = `<span>Tabla ${globalCardIndex}</span>`;
    container.appendChild(badge);

    const table = document.createElement('table');
    const letters = ['B', 'I', 'N', 'G', 'O'];

    // Header row with BINGO letters
    const headerRow = document.createElement('tr');
    headerRow.className = 'card-header-row';
    letters.forEach(l => {
        const th = document.createElement('th');
        th.textContent = l;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);

    // 5 rows of numbers
    for (let r = 0; r < 5; r++) {
        const row = document.createElement('tr');
        letters.forEach(l => {
            const td = document.createElement('td');
            if (l === 'N' && r === 2) {
                td.className = 'free-space';
                td.innerHTML = `
                    <div class="free-space-content">
                        <span class="free-space-title">GRAN BINGO</span>
                        <span class="free-space-code">${gameId}-${globalCardIndex}</span>
                    </div>
                `;
            } else {
                const numbers = card[l];
                const index = l === 'N' && r > 2 ? r - 1 : r;
                td.textContent = numbers[index];
            }
            row.appendChild(td);
        });
        table.appendChild(row);
    }

    container.appendChild(table);

    // Si es un combo, inyectamos la barra de metadatos del combo
    if (comboInfo) {
        const comboTag = document.createElement('div');
        comboTag.className = 'card-combo-tag';
        const sheetStr = (comboInfo.totalSheets && comboInfo.totalSheets > 1) 
            ? ` | Hoja: <span>${comboInfo.sheetIndex} de ${comboInfo.totalSheets}</span>` 
            : '';
        comboTag.innerHTML = `Combo: <span>${comboInfo.name}</span> | Serie: <span>#${comboInfo.serial}</span>${sheetStr} | Cartón: <span>${comboInfo.cardIndex} de ${comboInfo.totalCards}</span>`;
        container.appendChild(comboTag);
    }

    // Under-card disclaimer footer
    const cardFooter = document.createElement('div');
    cardFooter.className = 'card-print-footer';

    // Generate valid date (1 month in the future)
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    const dayNames = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
    const monthNames = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    const dayName = dayNames[date.getDay()];
    const day = String(date.getDate()).padStart(2, '0');
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    const validUntilStr = `VÁLIDO HASTA ${dayName} ${day}/${month}/${year}`;

    cardFooter.innerHTML = `${validUntilStr} | PROHIBIDA SU COPIA TOTAL O PARCIAL`;
    container.appendChild(cardFooter);

    return container;
}

function renderCards(count, gameId, comboParams = null) {
    const container = document.getElementById('print-container');
    container.innerHTML = ''; // clear any existing content

    const cardsPerPage = (comboParams && comboParams.cardsPerSheet) ? comboParams.cardsPerSheet : 6;
    const pageCount = Math.ceil(count / cardsPerPage);

    for (let p = 0; p < pageCount; p++) {
        const pageEl = document.createElement('div');
        pageEl.className = 'print-page';

        // Cards grid
        const gridEl = document.createElement('div');
        gridEl.className = `cards-grid grid-${cardsPerPage}`;

        const startIdx = p * cardsPerPage;

        for (let i = startIdx; i < startIdx + cardsPerPage; i++) {
            if (i < count) {
                const card = generateCard();
                const globalIndex = i + 1;
                // Column is left for odd indices (0, 2, 4 in 0-indexed page) and right for even (1, 3, 5)
                const colType = (i % 2 === 0) ? 'left' : 'right';
                
                // Calcular información de combo si existe
                let comboInfo = null;
                if (comboParams) {
                    const comboInstanceIndex = Math.floor(i / comboParams.comboSize);
                    const serial = comboParams.startSerial + comboInstanceIndex;
                    const cardIndexInCombo = (i % comboParams.comboSize);
                    const cardIndex = cardIndexInCombo + 1;
                    const sheetIndex = Math.floor(cardIndexInCombo / cardsPerPage) + 1;
                    const totalSheets = comboParams.sheets || Math.ceil(comboParams.comboSize / cardsPerPage);

                    comboInfo = {
                        name: comboParams.comboName,
                        serial: serial,
                        cardIndex: cardIndex,
                        totalCards: comboParams.comboSize,
                        sheetIndex: sheetIndex,
                        totalSheets: totalSheets
                    };
                }

                const cardEl = createCardElement(card, globalIndex, colType, gameId, comboInfo);
                gridEl.appendChild(cardEl);
            } else {
                // If count is not multiple of cardsPerPage, append an empty/invisible placeholder div to maintain the grid layout
                const placeholder = document.createElement('div');
                placeholder.className = 'bingo-card-placeholder';
                gridEl.appendChild(placeholder);
            }
        }
        pageEl.appendChild(gridEl);

        // Add vertical divider line
        const dividerEl = document.createElement('div');
        dividerEl.className = 'vertical-divider';
        pageEl.appendChild(dividerEl);

        // Add gutter text (Top: Juego #XXXXX)
        const gutterTop = document.createElement('div');
        gutterTop.className = 'gutter-text-top';
        gutterTop.textContent = `Juego #${gameId}`;
        pageEl.appendChild(gutterTop);

        // Add gutter text (Middle: URL running vertically)
        const gutterMiddle = document.createElement('div');
        gutterMiddle.className = 'gutter-text-middle';
        gutterMiddle.textContent = 'WWW.TABLASDEBINGO.COM | WWW.TABLASDEBINGO.COM | WWW.TABLASDEBINGO.COM';
        pageEl.appendChild(gutterMiddle);

        // Add page horizontal footer
        const pageFooter = document.createElement('div');
        pageFooter.className = 'page-horizontal-footer';
        pageFooter.textContent = 'WWW.TABLASDEBINGO.COM | WWW.TABLASDEBINGO.COM | WWW.TABLASDEBINGO.COM | WWW.TABLASDEBINGO.COM';
        pageEl.appendChild(pageFooter);

        container.appendChild(pageEl);
    }
}

function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

document.addEventListener('DOMContentLoaded', () => {
    const isCombo = getQueryParam('isCombo') === 'true';
    let count = 1;
    let comboParams = null;

    if (isCombo) {
        const comboName = getQueryParam('comboName') || 'Combo';
        const comboSize = parseInt(getQueryParam('comboSize'), 10) || 1;
        const sheets = parseInt(getQueryParam('sheets'), 10) || 1;
        const cardsPerSheet = parseInt(getQueryParam('cardsPerSheet'), 10) || Math.min(comboSize, 6);
        const quantity = parseInt(getQueryParam('quantity'), 10) || 1;
        const startSerial = parseInt(getQueryParam('startSerial'), 10) || 1001;

        count = comboSize * quantity;
        comboParams = { comboName, comboSize, sheets, cardsPerSheet, quantity, startSerial };
    } else {
        const countParam = parseInt(getQueryParam('count'), 10);
        count = Number.isNaN(countParam) || countParam < 1 ? 1 : countParam;
    }

    let gameId = getQueryParam('gameId') || '1';
    if (!isNaN(gameId)) {
        gameId = gameId.toString().padStart(5, '0');
    }

    renderCards(count, gameId, comboParams);

    // Agregar botón flotante de imprimir (oculto en impresión física)
    const btnContainer = document.createElement('div');
    btnContainer.className = 'reprint-btn-container no-print';
    const printBtn = document.createElement('button');
    printBtn.className = 'reprint-btn';
    printBtn.innerHTML = '🖨️ Imprimir Cartones';
    printBtn.onclick = () => window.print();
    btnContainer.appendChild(printBtn);
    document.body.appendChild(btnContainer);

    // Lanzar diálogo de impresión automáticamente
    setTimeout(() => {
        window.print();
    }, 500);
});
