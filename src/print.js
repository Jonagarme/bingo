// src/print.js - Genera cartones de bingo con firma antifraude y Código QR a nivel de HOJA
import QRCode from 'qrcode';
import html2pdf from 'html2pdf.js';
import { encodeSheetSecurity } from './security.js';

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
    container.className = `bingo-card-print badge-${colType}`;

    // Marca de agua con la imagen bingo.png
    const watermark = document.createElement('div');
    watermark.className = 'card-watermark';
    container.appendChild(watermark);

    // Corner badge ribbon para Tabla X
    const badge = document.createElement('div');
    badge.className = `card-corner-badge ${colType}`;
    badge.innerHTML = `<span>Tabla ${globalCardIndex}</span>`;
    container.appendChild(badge);

    // Encabezado superior con marca y número de tabla destacado
    const cardHeader = document.createElement('div');
    cardHeader.className = 'card-top-number-header';
    const formattedNum = String(globalCardIndex).padStart(3, '0');
    cardHeader.innerHTML = `
        <span class="card-brand-title">BINGO PREMIUM</span>
        <span class="card-number-tag">TABLA Nº ${formattedNum}</span>
    `;
    container.appendChild(cardHeader);

    const table = document.createElement('table');
    const letters = ['B', 'I', 'N', 'G', 'O'];

    // Header row con letras BINGO
    const headerRow = document.createElement('tr');
    headerRow.className = 'card-header-row';
    letters.forEach(l => {
        const th = document.createElement('th');
        th.textContent = l;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);

    // 5 filas de números
    for (let r = 0; r < 5; r++) {
        const row = document.createElement('tr');
        letters.forEach(l => {
            const td = document.createElement('td');
            if (l === 'N' && r === 2) {
                td.className = 'free-space';
                td.innerHTML = `
                    <div class="free-space-content">
                        <span class="free-space-title">GRAN BINGO</span>
                        <span class="free-space-num">TABLA Nº ${globalCardIndex}</span>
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

    // Pie de cartón con aviso
    const cardFooter = document.createElement('div');
    cardFooter.className = 'card-print-footer';

    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    const dayNames = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
    const monthNames = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    const dayName = dayNames[date.getDay()];
    const day = String(date.getDate()).padStart(2, '0');
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    const validUntilStr = `VÁLIDO HASTA ${dayName} ${day}/${month}/${year}`;

    cardFooter.innerHTML = `${validUntilStr} | TABLA Nº ${globalCardIndex} | PROHIBIDA SU COPIA`;
    container.appendChild(cardFooter);

    return container;
}

async function renderCards(count, gameId, comboParams = null) {
    const container = document.getElementById('print-container');
    container.innerHTML = '';

    const cardsPerPage = (comboParams && comboParams.cardsPerSheet) ? comboParams.cardsPerSheet : 6;
    const pageCount = Math.ceil(count / cardsPerPage);

    for (let p = 0; p < pageCount; p++) {
        const pageEl = document.createElement('div');
        pageEl.className = 'print-page';

        // Marca de agua gigante en el fondo de toda la hoja A4
        const pageWatermark = document.createElement('div');
        pageWatermark.className = 'page-watermark';
        pageEl.appendChild(pageWatermark);

        const gridEl = document.createElement('div');
        gridEl.className = `cards-grid grid-${cardsPerPage}`;

        const startIdx = p * cardsPerPage;
        const pageCardsList = [];

        // Generar primero todas las tablas de esta página
        for (let i = startIdx; i < startIdx + cardsPerPage; i++) {
            if (i < count) {
                const card = generateCard();
                const globalIndex = i + 1;
                const colType = (i % 2 === 0) ? 'left' : 'right';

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

                pageCardsList.push({ card, globalIndex, colType, comboInfo });
            }
        }

        // Renderizar las celdas de las tablas en la grilla
        pageCardsList.forEach(item => {
            const cardEl = createCardElement(item.card, item.globalIndex, item.colType, gameId, item.comboInfo);
            gridEl.appendChild(cardEl);
        });

        // Si la grilla no se llena completa, agregar placeholders
        const remainingInGrid = cardsPerPage - pageCardsList.length;
        for (let r = 0; r < remainingInGrid; r++) {
            const placeholder = document.createElement('div');
            placeholder.className = 'bingo-card-placeholder';
            gridEl.appendChild(placeholder);
        }

        pageEl.appendChild(gridEl);

        // Generar QR de seguridad a nivel de HOJA
        const pageIndex = p + 1;
        const { securityCode, validationUrl } = encodeSheetSecurity(gameId, pageIndex, pageCardsList);
        
        let qrDataUrl = '';
        try {
            qrDataUrl = await QRCode.toDataURL(validationUrl, {
                margin: 1,
                width: 140,
                color: { dark: '#000000', light: '#ffffff' }
            });
        } catch (err) {
            console.error('Error generando QR de hoja:', err);
        }

        // Pie de página horizontal con Banner de Seguridad QR de la HOJA
        const firstComboInfo = pageCardsList[0]?.comboInfo;
        const pageTitleText = firstComboInfo 
            ? `VERIFICACIÓN DE AUTENTICIDAD - SERIE #${firstComboInfo.serial} | HOJA ${firstComboInfo.sheetIndex} DE ${firstComboInfo.totalSheets}` 
            : `VERIFICACIÓN DE AUTENTICIDAD DE HOJA ${pageIndex} DE ${pageCount}`;

        const pageFooter = document.createElement('div');
        pageFooter.className = 'page-horizontal-footer';
        pageFooter.innerHTML = `
            <div class="page-security-banner">
                ${qrDataUrl ? `<img class="page-qr-img" src="${qrDataUrl}" alt="QR Hoja" />` : ''}
                <div class="page-security-info">
                    <div class="page-security-title">${pageTitleText}</div>
                    <div class="page-security-code">CÓDIGO DE FIRMA: <strong>${securityCode}</strong> | JUEGO #${gameId}</div>
                    <div class="page-security-sub">Escanee el QR con cualquier teléfono para validar la autenticidad de las ${pageCardsList.length} tablas de esta hoja</div>
                </div>
            </div>
        `;
        pageEl.appendChild(pageFooter);

        container.appendChild(pageEl);
    }
}

function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

document.addEventListener('DOMContentLoaded', async () => {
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

    await renderCards(count, gameId, comboParams);

    // Agregar barra flotante de acciones (Guardar PDF, Imprimir, Volver)
    const barContainer = document.createElement('div');
    barContainer.className = 'print-action-bar no-print';

    // Botón Guardar en PDF (Directo para celular y PC)
    const pdfBtn = document.createElement('button');
    pdfBtn.id = 'download-pdf-btn';
    pdfBtn.className = 'action-btn primary';
    pdfBtn.innerHTML = '📄 Guardar en PDF';
    pdfBtn.onclick = () => generatePDF(gameId);

    // Botón Imprimir (Manual)
    const printBtn = document.createElement('button');
    printBtn.className = 'action-btn secondary';
    printBtn.innerHTML = '🖨️ Imprimir';
    printBtn.onclick = () => window.print();

    // Botón Volver
    const backBtn = document.createElement('button');
    backBtn.className = 'action-btn outline';
    backBtn.innerHTML = '⬅️ Volver';
    backBtn.onclick = () => {
        if (window.opener) {
            window.close();
        } else {
            window.history.back();
        }
    };

    barContainer.appendChild(pdfBtn);
    barContainer.appendChild(printBtn);
    barContainer.appendChild(backBtn);
    document.body.appendChild(barContainer);
});

async function generatePDF(gameId) {
    const pdfBtn = document.getElementById('download-pdf-btn');
    const originalText = pdfBtn ? pdfBtn.innerHTML : '📄 Guardar en PDF';
    const container = document.getElementById('print-container');
    if (!container) return;

    // Guardar estilos originales del contenedor y páginas
    const origPadding = container.style.padding;
    const origGap = container.style.gap;
    const origBg = container.style.background;
    const pages = container.querySelectorAll('.print-page');

    try {
        if (pdfBtn) {
            pdfBtn.disabled = true;
            pdfBtn.innerHTML = '⏳ Generando PDF...';
        }

        // Eliminar espaciado y márgenes que causan la hoja en blanco extra
        container.style.padding = '0px';
        container.style.gap = '0px';
        container.style.background = '#ffffff';

        pages.forEach((p, idx) => {
            p.style.boxShadow = 'none';
            p.style.margin = '0px';
            p.style.height = '296mm';
            p.style.maxHeight = '296mm';
            if (idx === pages.length - 1) {
                p.style.pageBreakAfter = 'avoid';
                p.style.breakAfter = 'avoid';
            }
        });

        const opt = {
            margin: 0,
            filename: `Cartones_Bingo_Juego_${gameId}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2, 
                useCORS: true, 
                logging: false,
                scrollY: 0
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['css', 'legacy'] }
        };

        await html2pdf().set(opt).from(container).save();
    } catch (err) {
        console.error('Error al generar el PDF:', err);
        alert('Hubo un error al generar el archivo PDF. Se procederá a abrir la vista de impresión del navegador para guardar como PDF.');
        window.print();
    } finally {
        // Restaurar estilos originales en pantalla
        container.style.padding = origPadding;
        container.style.gap = origGap;
        container.style.background = origBg;
        pages.forEach(p => {
            p.style.boxShadow = '';
            p.style.margin = '';
            p.style.height = '';
            p.style.maxHeight = '';
            p.style.pageBreakAfter = '';
            p.style.breakAfter = '';
        });

        if (pdfBtn) {
            pdfBtn.disabled = false;
            pdfBtn.innerHTML = originalText;
        }
    }
}
