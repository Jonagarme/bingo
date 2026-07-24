// src/validar.js - Script de verificación por Hoja y Cartón
import { decodeAndVerifyCardSecurity } from './security.js';

document.addEventListener('DOMContentLoaded', () => {
    const statusCard = document.getElementById('status-card');
    const cardDetails = document.getElementById('card-details');

    const searchParams = new URLSearchParams(window.location.search);
    const result = decodeAndVerifyCardSecurity(searchParams);

    if (result.isValid) {
        if (result.isSheet) {
            // Verificación exitosa de HOJA COMPLETA
            statusCard.className = 'status-card valid';
            statusCard.innerHTML = `
                <div class="status-icon">✅</div>
                <div class="status-title">HOJA AUTÉNTICA Y CERTIFICADA</div>
                <p style="color: #cbd5e1; margin-top: 4px;">Juego <strong>#${result.gameId}</strong> | Hoja <strong>#${result.pageIndex}</strong> | <strong>${result.cardsList.length} Tablas Certificadas</strong></p>
                <div class="status-code">${result.securityCode}</div>
                <p style="color: #34d399; font-size: 0.9rem; margin-top: 10px;">
                    ✓ La firma digital avala todas las tablas impresas en esta hoja.
                </p>
            `;

            renderMultipleCertifiedCards(result.cardsList, cardDetails);
            cardDetails.style.display = 'block';

        } else {
            // Verificación exitosa de TABLA INDIVIDUAL
            statusCard.className = 'status-card valid';
            statusCard.innerHTML = `
                <div class="status-icon">✅</div>
                <div class="status-title">TABLA AUTÉNTICA Y CERTIFICADA</div>
                <p style="color: #cbd5e1; margin-top: 4px;">Juego <strong>#${result.gameId}</strong> | Tabla <strong>#${result.cardIndex}</strong></p>
                <div class="status-code">${result.securityCode}</div>
                <p style="color: #34d399; font-size: 0.9rem; margin-top: 10px;">
                    ✓ Los números de esta tabla coinciden con el certificado emitido.
                </p>
            `;

            renderSingleCertifiedCard(result.card, result.cardIndex, cardDetails);
            cardDetails.style.display = 'block';
        }
    } else {
        // Mostrar Estado Inválido / Adulterado
        statusCard.className = 'status-card invalid';
        statusCard.innerHTML = `
            <div class="status-icon">❌</div>
            <div class="status-title">DOCUMENTO NO VÁLIDO O ADULTERADO</div>
            <p style="color: #fca5a5; margin-top: 6px;">
                ${result.error || 'La firma del Código QR no coincide con la clave del sistema.'}
            </p>
            ${result.securityCode ? `<div class="status-code">${result.securityCode}</div>` : ''}
            <p style="color: #94a3b8; font-size: 0.85rem; margin-top: 12px;">
                ⚠️ Si estás usando un documento físico impreso, es posible que haya sido alterado o manipulado.
            </p>
        `;
        cardDetails.style.display = 'none';
    }
});

function renderSingleCertifiedCard(card, cardIndex, container) {
    container.innerHTML = `
        <h3 style="text-align: center; margin-bottom: 15px;">Matriz Oficial Certificada (Tabla #${cardIndex})</h3>
        <table class="certified-table">
            <thead>
                <tr>
                    <th>B</th><th>I</th><th>N</th><th>G</th><th>O</th>
                </tr>
            </thead>
            <tbody>
                ${generateTableRowsHTML(card)}
            </tbody>
        </table>
    `;
}

function renderMultipleCertifiedCards(cardsList, container) {
    let html = `<h3 style="text-align: center; margin-bottom: 20px;">Tablas Oficiales Certificadas en esta Hoja (${cardsList.length})</h3>`;
    html += `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px;">`;

    cardsList.forEach(item => {
        html += `
            <div style="background: rgba(15, 23, 42, 0.6); padding: 15px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1);">
                <h4 style="text-align: center; color: #38bdf8; margin-bottom: 10px; font-size: 1.1rem;">Tabla #${item.globalIndex}</h4>
                <table class="certified-table">
                    <thead>
                        <tr>
                            <th>B</th><th>I</th><th>N</th><th>G</th><th>O</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${generateTableRowsHTML(item.card)}
                    </tbody>
                </table>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
}

function generateTableRowsHTML(card) {
    const letters = ['B', 'I', 'N', 'G', 'O'];
    let rowsHTML = '';

    for (let r = 0; r < 5; r++) {
        rowsHTML += '<tr>';
        letters.forEach(l => {
            if (l === 'N' && r === 2) {
                rowsHTML += `<td class="free-space-cell">★ LIBRE ★</td>`;
            } else {
                const numbers = card[l];
                const index = l === 'N' && r > 2 ? r - 1 : r;
                rowsHTML += `<td>${numbers[index]}</td>`;
            }
        });
        rowsHTML += '</tr>';
    }
    return rowsHTML;
}
