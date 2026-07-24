// src/security.js - Módulo de seguridad, firma antifraude y verificación por Hoja/Cartón

function calculateChecksum(inputStr) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < inputStr.length; i++) {
        hash ^= inputStr.charCodeAt(i);
        hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    const checksum = (hash >>> 0) % 65535;
    return checksum.toString(16).padStart(4, '0').toUpperCase();
}

/**
 * Codifica la seguridad de una HOJA COMPLETA de cartones de Bingo.
 * @param {string|number} gameId ID del juego (ej: "00001")
 * @param {number} pageIndex Número de hoja (1, 2, ...)
 * @param {Array} cardsList Lista de { globalIndex, card } en esa hoja
 * @returns {Object} { securityCode, validationUrl }
 */
export function encodeSheetSecurity(gameId, pageIndex, cardsList) {
    const cleanGameId = String(gameId).padStart(5, '0');
    const cleanPage = String(pageIndex).padStart(2, '0');

    // Serializar cada cartón: globalIndex (2 hex) + 24 números (48 hex) = 50 hex por cartón
    const hexCards = cardsList.map(item => {
        const idxHex = Number(item.globalIndex).toString(16).padStart(2, '0');
        const flatNumbers = [
            ...item.card.B,
            ...item.card.I,
            ...item.card.N,
            ...item.card.G,
            ...item.card.O
        ];
        const numsHex = flatNumbers.map(n => Number(n).toString(16).padStart(2, '0')).join('');
        return idxHex + numsHex;
    }).join('');

    const payloadToSign = `BG-${cleanGameId}-P${cleanPage}-${hexCards.toUpperCase()}`;
    const checksum = calculateChecksum(payloadToSign);

    const securityCode = `BG-${cleanGameId}-P${cleanPage}-${checksum}`;
    const baseUrl = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '');
    const validationUrl = `${baseUrl}/validar.html?g=${cleanGameId}&p=${cleanPage}&d=${hexCards.toUpperCase()}&c=${checksum}`;

    return {
        securityCode,
        validationUrl,
        checksum
    };
}

/**
 * Decodifica y verifica datos de la URL (soporta verificación de Hoja o de Tabla).
 */
export function decodeAndVerifyCardSecurity(params) {
    try {
        const gameId = params.get ? params.get('g') : params.g;
        const pageIndex = params.get ? params.get('p') : params.p;
        const cardIndex = params.get ? params.get('t') : params.t;
        const hexData = params.get ? params.get('d') : params.d;
        const checksum = params.get ? params.get('c') : params.c;

        if (!gameId || !hexData || !checksum) {
            return { isValid: false, error: 'Parámetros de verificación incompletos.' };
        }

        // Caso 1: Verificación por HOJA
        if (pageIndex) {
            const payloadToSign = `BG-${gameId}-P${pageIndex}-${hexData.toUpperCase()}`;
            const expectedChecksum = calculateChecksum(payloadToSign);

            if (checksum.toUpperCase() !== expectedChecksum) {
                return {
                    isValid: false,
                    error: 'La firma de seguridad de la hoja no es válida. El documento ha sido alterado.',
                    securityCode: `BG-${gameId}-P${pageIndex}-${checksum}`
                };
            }

            // Decodificar lista de cartones (cada cartón ocupa 50 hex)
            const cardsList = [];
            for (let i = 0; i < hexData.length; i += 50) {
                const chunk = hexData.substr(i, 50);
                if (chunk.length < 50) break;

                const globalIndex = parseInt(chunk.substr(0, 2), 16);
                const numsHex = chunk.substr(2, 48);

                const numbers = [];
                for (let j = 0; j < 48; j += 2) {
                    numbers.push(parseInt(numsHex.substr(j, 2), 16));
                }

                const card = {
                    B: numbers.slice(0, 5),
                    I: numbers.slice(5, 10),
                    N: numbers.slice(10, 14),
                    G: numbers.slice(14, 19),
                    O: numbers.slice(19, 24)
                };

                cardsList.push({ globalIndex, card });
            }

            return {
                isValid: true,
                isSheet: true,
                gameId,
                pageIndex,
                securityCode: `BG-${gameId}-P${pageIndex}-${checksum}`,
                cardsList
            };
        }

        // Caso 2: Verificación por TABLA individual (Compatibilidad)
        if (cardIndex) {
            const payloadToSign = `BG-${gameId}-T${cardIndex}-${hexData.toUpperCase()}`;
            const expectedChecksum = calculateChecksum(payloadToSign);

            if (checksum.toUpperCase() !== expectedChecksum) {
                return {
                    isValid: false,
                    error: 'La firma de seguridad de la tabla no coincide.',
                    securityCode: `BG-${gameId}-T${cardIndex}-${checksum}`
                };
            }

            const numbers = [];
            for (let i = 0; i < 48; i += 2) {
                numbers.push(parseInt(hexData.substr(i, 2), 16));
            }

            const card = {
                B: numbers.slice(0, 5),
                I: numbers.slice(5, 10),
                N: numbers.slice(10, 14),
                G: numbers.slice(14, 19),
                O: numbers.slice(19, 24)
            };

            return {
                isValid: true,
                isSheet: false,
                gameId,
                cardIndex,
                securityCode: `BG-${gameId}-T${cardIndex}-${checksum}`,
                card
            };
        }

        return { isValid: false, error: 'Tipo de documento no reconocido.' };

    } catch (err) {
        return { isValid: false, error: 'Error al procesar firma de seguridad: ' + err.message };
    }
}
