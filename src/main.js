import '../style.css';
import { BingoGame } from './game.js';
import { BingoUI } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
    const game = new BingoGame();
    const ui = new BingoUI(game);

    const drawBtn = document.getElementById('draw-btn');
    const newGameBtn = document.getElementById('new-game-btn');
    const loadGameBtn = document.getElementById('load-game-btn');
    const printBtn = document.getElementById('print-btn');
    const voiceToggleBtn = document.getElementById('voice-toggle-btn');

    let isVoiceEnabled = localStorage.getItem('bingo_voice_enabled') !== 'false';
    const updateVoiceButtonUI = () => {
        voiceToggleBtn.textContent = isVoiceEnabled ? '🔊 Voz: ON' : '🔇 Voz: OFF';
        if (isVoiceEnabled) {
            voiceToggleBtn.classList.remove('muted');
        } else {
            voiceToggleBtn.classList.add('muted');
        }
    };
    updateVoiceButtonUI();

    voiceToggleBtn.addEventListener('click', () => {
        isVoiceEnabled = !isVoiceEnabled;
        localStorage.setItem('bingo_voice_enabled', isVoiceEnabled);
        updateVoiceButtonUI();
    });

    // Print modal and combos elements
    const printModal = document.getElementById('print-modal');
    const printCountInput = document.getElementById('print-count-input');
    const printConfirmBtn = document.getElementById('print-confirm-btn');
    const printCancelBtn = document.getElementById('print-cancel-btn');

    // Tab buttons and panes
    const tabPrintSimple = document.getElementById('tab-print-simple');
    const tabPrintCombo = document.getElementById('tab-print-combo');
    const panePrintSimple = document.getElementById('pane-print-simple');
    const panePrintCombo = document.getElementById('pane-print-combo');

    // Combo UI elements
    const comboSelect = document.getElementById('combo-select');
    const comboQtyInput = document.getElementById('combo-qty-input');
    const comboSerialInput = document.getElementById('combo-serial-input');
    const comboConfirmBtn = document.getElementById('combo-confirm-btn');
    const comboCancelBtn = document.getElementById('combo-cancel-btn');
    const saleSummaryTotal = document.getElementById('sale-summary-total');
    const saleSummaryDetails = document.getElementById('sale-summary-details');

    // Combos Management Elements
    const combosBtn = document.getElementById('combos-btn');
    const combosModal = document.getElementById('combos-modal');
    const combosCloseBtn = document.getElementById('combos-close-btn');
    const tabComboSettings = document.getElementById('tab-combo-settings');
    const tabComboSales = document.getElementById('tab-combo-sales');
    const paneComboSettings = document.getElementById('pane-combo-settings');
    const paneComboSales = document.getElementById('pane-combo-sales');

    const comboForm = document.getElementById('combo-form');
    const comboSheetsInput = document.getElementById('combo-sheets-input');
    const comboCardsPerSheetInput = document.getElementById('combo-cards-per-sheet-input');
    const comboTotalCardsBadge = document.getElementById('combo-total-cards-badge');
    const comboFormReset = document.getElementById('combo-form-reset');
    const settingsCombosList = document.getElementById('settings-combos-list');
    const salesHistoryTbody = document.getElementById('sales-history-tbody');
    const clearSalesBtn = document.getElementById('clear-sales-btn');

    const dashEarnings = document.getElementById('dash-earnings');
    const dashSalesCount = document.getElementById('dash-sales-count');
    const dashCardsCount = document.getElementById('dash-cards-count');

    // === LÓGICA DE COMBOS Y VENTAS ===
    const DEFAULT_COMBOS = [
        { id: '1', name: 'Individual', sheets: 1, cardsPerSheet: 1, size: 1, price: 1.00 },
        { id: '2', name: 'Dúo', sheets: 1, cardsPerSheet: 2, size: 2, price: 2.00 },
        { id: '3', name: 'Trío', sheets: 1, cardsPerSheet: 3, size: 3, price: 3.00 },
        { id: '4', name: 'Combo Familiar', sheets: 1, cardsPerSheet: 6, size: 6, price: 5.00 },
        { id: '5', name: 'Súper Combo', sheets: 2, cardsPerSheet: 6, size: 12, price: 10.00 }
    ];

    function getCombos() {
        const combosRaw = localStorage.getItem('bingo_combos');
        if (!combosRaw) {
            localStorage.setItem('bingo_combos', JSON.stringify(DEFAULT_COMBOS));
            return DEFAULT_COMBOS;
        }
        const combos = JSON.parse(combosRaw);
        return combos.map(c => {
            const cardsPerSheet = c.cardsPerSheet || (c.size <= 6 ? c.size : 6);
            const sheets = c.sheets || Math.ceil(c.size / cardsPerSheet) || 1;
            const size = c.size || (sheets * cardsPerSheet);
            return { ...c, sheets, cardsPerSheet, size };
        });
    }

    function saveCombos(combos) {
        localStorage.setItem('bingo_combos', JSON.stringify(combos));
    }

    function updateComboFormTotal() {
        if (!comboSheetsInput || !comboCardsPerSheetInput || !comboTotalCardsBadge) return;
        const sheets = parseInt(comboSheetsInput.value) || 1;
        const cardsPerSheet = parseInt(comboCardsPerSheetInput.value) || 6;
        comboTotalCardsBadge.textContent = sheets * cardsPerSheet;
    }

    if (comboSheetsInput && comboCardsPerSheetInput) {
        comboSheetsInput.addEventListener('input', updateComboFormTotal);
        comboCardsPerSheetInput.addEventListener('change', updateComboFormTotal);
    }

    function getSalesHistory() {
        const sales = localStorage.getItem('bingo_sales_history');
        return sales ? JSON.parse(sales) : [];
    }

    function saveSalesHistory(sales) {
        localStorage.setItem('bingo_sales_history', JSON.stringify(sales));
    }

    function setNextSerial(nextSerial) {
        localStorage.setItem('bingo_next_serial', nextSerial.toString());
    }

    function getNextSerial() {
        const sales = getSalesHistory();
        const storedNext = parseInt(localStorage.getItem('bingo_next_serial'));
        
        let maxFromSales = 1000;
        if (sales.length > 0) {
            const validSerials = sales.map(s => {
                const start = parseInt(s.id) || 1000;
                const qty = parseInt(s.quantity) || 1;
                return start + qty - 1;
            }).filter(num => !isNaN(num) && isFinite(num));
            if (validSerials.length > 0) {
                maxFromSales = Math.max(...validSerials);
            }
        }

        const calculatedNext = maxFromSales >= 1000 ? maxFromSales + 1 : 1001;
        if (!isNaN(storedNext) && storedNext > 0) {
            return Math.max(storedNext, calculatedNext);
        }
        return calculatedNext;
    }

    // Helper para alternar Pestañas (Tabs)
    function setupTabs(tabButtons, panes) {
        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                tabButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                const targetPaneId = btn.id.replace('tab-', 'pane-');
                panes.forEach(pane => {
                    if (pane.id === targetPaneId) {
                        pane.classList.remove('hidden');
                    } else {
                        pane.classList.add('hidden');
                    }
                });
            });
        });
    }

    setupTabs([tabPrintSimple, tabPrintCombo], [panePrintSimple, panePrintCombo]);
    setupTabs([tabComboSettings, tabComboSales], [paneComboSettings, paneComboSales]);

    // Rellenar selector de combos en el modal de impresión
    function renderComboSelect() {
        const combos = getCombos();
        comboSelect.innerHTML = combos.map(c => 
            `<option value="${c.id}" data-sheets="${c.sheets}" data-cards-per-sheet="${c.cardsPerSheet}" data-size="${c.size}" data-price="${c.price}">
                ${c.name} (${c.sheets} ${c.sheets === 1 ? 'hoja' : 'hojas'} de ${c.cardsPerSheet} ${c.cardsPerSheet === 1 ? 'cuadro' : 'cuadros'} = ${c.size} tablas) - $${parseFloat(c.price).toFixed(2)}
            </option>`
        ).join('');
        updateSaleSummary();
    }

    // Actualizar Resumen de la Venta en el Modal de Impresión
    function updateSaleSummary() {
        const selectedOpt = comboSelect.options[comboSelect.selectedIndex];
        if (!selectedOpt) return;
        
        const qty = parseInt(comboQtyInput.value) || 0;
        const sheets = parseInt(selectedOpt.dataset.sheets) || 1;
        const cardsPerSheet = parseInt(selectedOpt.dataset.cardsPerSheet) || 6;
        const size = parseInt(selectedOpt.dataset.size) || (sheets * cardsPerSheet);
        const price = parseFloat(selectedOpt.dataset.price) || 0;
        
        const total = qty * price;
        const totalSheets = qty * sheets;
        const totalCards = qty * size;
        
        saleSummaryTotal.textContent = `$${total.toFixed(2)}`;
        saleSummaryDetails.textContent = `${qty} ${qty === 1 ? 'combo' : 'combos'} de ${sheets} ${sheets === 1 ? 'hoja' : 'hojas'} (${cardsPerSheet} ${cardsPerSheet === 1 ? 'cuadro/hoja' : 'cuadros/hoja'}) = ${totalCards} tablas en total (${totalSheets} ${totalSheets === 1 ? 'hoja' : 'hojas'})`;
    }

    comboSelect.addEventListener('change', updateSaleSummary);
    comboQtyInput.addEventListener('input', updateSaleSummary);

    // Renderizar lista de combos en configuración
    function renderSettingsCombos() {
        const combos = getCombos();
        settingsCombosList.innerHTML = combos.map(c => `
            <div class="combo-item">
                <div class="combo-details">
                    <strong>${c.name}</strong>
                    <span>${c.sheets} ${c.sheets === 1 ? 'Hoja' : 'Hojas'} x ${c.cardsPerSheet} ${c.cardsPerSheet === 1 ? 'cuadro' : 'cuadros'} (${c.size} Tablas) | $${parseFloat(c.price).toFixed(2)}</span>
                </div>
                <div class="combo-actions">
                    <button class="btn secondary small edit-btn" data-id="${c.id}">✏️</button>
                    <button class="btn secondary small delete-btn" style="background: rgba(239, 68, 68, 0.1); border-color: rgba(239, 68, 68, 0.2); color: #fca5a5;" data-id="${c.id}">🗑️</button>
                </div>
            </div>
        `).join('');

        // Registrar eventos de edición y eliminación
        settingsCombosList.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const combos = getCombos();
                const combo = combos.find(c => c.id === id);
                if (combo) {
                    document.getElementById('combo-edit-id').value = combo.id;
                    document.getElementById('combo-name-input').value = combo.name;
                    comboSheetsInput.value = combo.sheets || 1;
                    comboCardsPerSheetInput.value = combo.cardsPerSheet || 6;
                    document.getElementById('combo-price-input').value = combo.price;
                    updateComboFormTotal();
                    document.getElementById('combo-form-submit').textContent = 'Actualizar';
                }
            });
        });

        settingsCombosList.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                if (confirm('¿Estás seguro de que deseas eliminar este combo?')) {
                    let combos = getCombos();
                    combos = combos.filter(c => c.id !== id);
                    saveCombos(combos);
                    renderSettingsCombos();
                    renderComboSelect();
                }
            });
        });
    }

    // Guardar / Editar combo
    comboForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('combo-edit-id').value;
        const name = document.getElementById('combo-name-input').value.trim();
        const sheets = parseInt(comboSheetsInput.value) || 1;
        const cardsPerSheet = parseInt(comboCardsPerSheetInput.value) || 6;
        const size = sheets * cardsPerSheet;
        const price = parseFloat(document.getElementById('combo-price-input').value);

        if (!name || isNaN(sheets) || isNaN(cardsPerSheet) || isNaN(price)) return;

        let combos = getCombos();
        if (id) {
            combos = combos.map(c => c.id === id ? { id, name, sheets, cardsPerSheet, size, price } : c);
        } else {
            const newId = (Date.now() + Math.floor(Math.random() * 1000)).toString();
            combos.push({ id: newId, name, sheets, cardsPerSheet, size, price });
        }

        saveCombos(combos);
        resetComboForm();
        renderSettingsCombos();
        renderComboSelect();
    });

    function resetComboForm() {
        document.getElementById('combo-edit-id').value = '';
        comboForm.reset();
        updateComboFormTotal();
        document.getElementById('combo-form-submit').textContent = 'Guardar Combo';
    }
    comboFormReset.addEventListener('click', resetComboForm);

    // Renderizar historial de ventas y dashboard
    function renderSalesHistory() {
        const sales = getSalesHistory();
        
        let totalEarnings = 0;
        let totalSales = 0;
        let totalCards = 0;

        salesHistoryTbody.innerHTML = sales.length === 0 
            ? '<tr><td colspan="5" style="text-align:center; color:#94a3b8; padding: 20px;">No hay ventas registradas</td></tr>'
            : sales.map(s => {
                totalEarnings += parseFloat(s.totalPrice) || 0;
                totalSales += parseInt(s.quantity) || 0;
                totalCards += (parseInt(s.quantity) || 0) * (parseInt(s.comboSize) || 0);
                
                const date = new Date(s.date);
                const sheetsInfo = s.sheets ? `${s.sheets} h` : '';
                const cpsInfo = s.cardsPerSheet ? ` (${s.cardsPerSheet} c/h)` : '';
                return `
                    <tr>
                        <td style="padding: 10px 8px;"><strong>#${s.id}</strong></td>
                        <td style="padding: 10px 8px;">
                            <div style="font-weight:600;">${s.comboName}</div>
                            <small style="color:#94a3b8; font-size:0.75rem;">${date.toLocaleString('es-ES')}</small>
                        </td>
                        <td style="padding: 10px 8px; text-align: center;">${s.quantity} x ${s.comboSize} t ${sheetsInfo}${cpsInfo}</td>
                        <td style="padding: 10px 8px; text-align: right; font-weight: 700; color:var(--accent-color);">$${parseFloat(s.totalPrice).toFixed(2)}</td>
                        <td style="padding: 10px 8px; text-align: right;">
                            <button class="btn primary small reprint-sale-btn" style="padding: 4px 8px;" data-id="${s.id}">🖨️</button>
                        </td>
                    </tr>
                `;
            }).join('');

        dashEarnings.textContent = `$${totalEarnings.toFixed(2)}`;
        dashSalesCount.textContent = totalSales;
        dashCardsCount.textContent = totalCards;

        const nextSerialSetting = document.getElementById('next-serial-setting');
        if (nextSerialSetting) {
            nextSerialSetting.value = getNextSerial();
        }

        // Eventos para reimpresión
        salesHistoryTbody.querySelectorAll('.reprint-sale-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const sale = sales.find(s => s.id === id);
                if (sale) {
                    const gameId = sale.gameId || '1';
                    const sheets = sale.sheets || 1;
                    const cardsPerSheet = sale.cardsPerSheet || Math.min(sale.comboSize, 6);
                    const url = `/print.html?isCombo=true&comboName=${encodeURIComponent(sale.comboName)}&comboSize=${sale.comboSize}&sheets=${sheets}&cardsPerSheet=${cardsPerSheet}&quantity=${sale.quantity}&startSerial=${sale.id}&gameId=${gameId}`;
                    window.open(url, '_blank');
                }
            });
        });
    }

    // Evento para establecer manualmente la próxima serie
    const nextSerialSetting = document.getElementById('next-serial-setting');
    const saveNextSerialBtn = document.getElementById('save-next-serial-btn');
    if (saveNextSerialBtn && nextSerialSetting) {
        saveNextSerialBtn.addEventListener('click', () => {
            const val = parseInt(nextSerialSetting.value);
            if (!isNaN(val) && val >= 1) {
                setNextSerial(val);
                comboSerialInput.value = getNextSerial();
                alert(`Próxima serie inicial configurada correctamente a #${val}`);
            } else {
                alert('Por favor introduce un número de serie válido.');
            }
        });
    }

    // Limpiar historial de ventas
    clearSalesBtn.addEventListener('click', () => {
        if (confirm('¿Estás seguro de que deseas vaciar el historial de ventas? Esto reiniciará las estadísticas.')) {
            localStorage.removeItem('bingo_next_serial');
            saveSalesHistory([]);
            renderSalesHistory();
            comboSerialInput.value = getNextSerial();
        }
    });

    // Eventos de apertura / cierre del modal de Combos
    combosBtn.addEventListener('click', () => {
        combosModal.classList.remove('hidden');
        renderSettingsCombos();
        renderSalesHistory();
        updateComboFormTotal();
    });

    combosCloseBtn.addEventListener('click', () => {
        combosModal.classList.add('hidden');
    });

    // Configuración del botón principal de imprimir
    printBtn.addEventListener('click', () => {
        printModal.classList.remove('hidden');
        tabPrintSimple.click(); // Tab por defecto
        printCountInput.focus();
        printCountInput.select();
        
        // Preparar datos de combo
        comboSerialInput.value = getNextSerial();
        comboQtyInput.value = 1;
        renderComboSelect();
    });

    if (tabPrintCombo) {
        tabPrintCombo.addEventListener('click', () => {
            comboSerialInput.value = getNextSerial();
        });
    }

    // Impresión Simple (Confirmar)
    printConfirmBtn.addEventListener('click', () => {
        const count = parseInt(printCountInput.value);
        if (count && !isNaN(count) && count > 0) {
            const gameId = game.gameId || Math.floor(Math.random() * 90000) + 10000;
            const url = `/print.html?count=${count}&gameId=${gameId}`;
            window.open(url, '_blank');
        }
        printModal.classList.add('hidden');
    });

    // Venta por Combo (Confirmar e Imprimir)
    comboConfirmBtn.addEventListener('click', () => {
        const selectedOpt = comboSelect.options[comboSelect.selectedIndex];
        if (!selectedOpt) return;

        const qty = parseInt(comboQtyInput.value) || 0;
        const serial = parseInt(comboSerialInput.value) || 1001;
        
        if (qty <= 0) {
            alert('Por favor introduce una cantidad válida.');
            return;
        }

        const sheets = parseInt(selectedOpt.dataset.sheets) || 1;
        const cardsPerSheet = parseInt(selectedOpt.dataset.cardsPerSheet) || 6;
        const size = parseInt(selectedOpt.dataset.size) || (sheets * cardsPerSheet);
        const price = parseFloat(selectedOpt.dataset.price);
        const name = selectedOpt.textContent.split('(')[0].trim();
        const total = qty * price;
        const gameId = game.gameId || Math.floor(Math.random() * 90000) + 10000;

        // Registrar la venta en historial
        const sales = getSalesHistory();
        sales.push({
            id: serial.toString(),
            comboName: name,
            sheets: sheets,
            cardsPerSheet: cardsPerSheet,
            comboSize: size,
            quantity: qty,
            totalPrice: total,
            date: new Date().toISOString(),
            gameId: gameId.toString()
        });
        saveSalesHistory(sales);

        // Guardar la siguiente serie inicial consecutiva
        setNextSerial(serial + qty);

        // Abrir pestaña de impresión
        const url = `/print.html?isCombo=true&comboName=${encodeURIComponent(name)}&comboSize=${size}&sheets=${sheets}&cardsPerSheet=${cardsPerSheet}&quantity=${qty}&startSerial=${serial}&gameId=${gameId}`;
        window.open(url, '_blank');

        printModal.classList.add('hidden');
    });

    printCancelBtn.addEventListener('click', () => {
        printModal.classList.add('hidden');
    });

    comboCancelBtn.addEventListener('click', () => {
        printModal.classList.add('hidden');
    });

    // Confirmación al presionar Enter en inputs
    printCountInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            printConfirmBtn.click();
        }
    });

    comboQtyInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            comboConfirmBtn.click();
        }
    });


    drawBtn.addEventListener('click', async () => {
        // Si no hay juego activo, crear uno nuevo
        if (!game.gameId) {
            await game.startNewGame();
        }

        const number = await game.drawBall();
        if (number) {
            ui.updateCurrentBall(number);
            ui.updateBoard(number);
            ui.updateHistory();
            ui.updateStats(game.drawnNumbers.size);

            if (isVoiceEnabled) {
                // Speak the number (Optional)
                const letter = game.getLetter(number);
                const letterName = {
                    'B': 'Be',
                    'I': 'I',
                    'N': 'Ene',
                    'G': 'Ge',
                    'O': 'O'
                }[letter];

                // Cancel any ongoing speech
                window.speechSynthesis.cancel();

                // Warm‑up silent utterance to wake the engine (executed each draw)
                const warmup = new SpeechSynthesisUtterance(' ');
                warmup.volume = 0;
                warmup.rate = 1.5;
                window.speechSynthesis.speak(warmup);

                // Prepare utterances for letter and number
                const msgLetter = new SpeechSynthesisUtterance(`Letra ${letterName}`);
                msgLetter.lang = 'es-ES';
                msgLetter.rate = 0.9;
                const msgNumber = new SpeechSynthesisUtterance(`Número ${number}`);
                msgNumber.lang = 'es-ES';
                msgNumber.rate = 0.9;

                // Chain them: speak letter first, then number when letter ends
                msgLetter.onend = () => {
                    window.speechSynthesis.speak(msgNumber);
                };
                window.speechSynthesis.speak(msgLetter);
            }
        } else {
            alert('¡Se han sacado todas las bolas!');
            await game.completeGame();
        }
    });

    const modal = document.getElementById('confirmation-modal');
    const confirmBtn = document.getElementById('confirm-btn');
    const cancelBtn = document.getElementById('cancel-btn');

    newGameBtn.addEventListener('click', () => {
        modal.classList.remove('hidden');
    });

    confirmBtn.addEventListener('click', async () => {
        game.reset();
        ui.resetUI();
        modal.classList.add('hidden');
    });

    cancelBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    // Cargar juego
    const loadModal = document.getElementById('load-game-modal');
    const loadCancelBtn = document.getElementById('load-cancel-btn');
    const gamesList = document.getElementById('games-list');

    loadGameBtn.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/games/incomplete');
            const games = await response.json();

            gamesList.innerHTML = '';

            if (games.length === 0) {
                gamesList.innerHTML = '<p class="no-games">No hay juegos incompletos</p>';
            } else {
                games.forEach(g => {
                    const gameItem = document.createElement('div');
                    gameItem.className = 'game-item';
                    const date = new Date(g.started_at);
                    gameItem.innerHTML = `
                        <div class="game-info">
                            <strong>Juego #${g.id}</strong>
                            <span>${date.toLocaleString('es-ES')}</span>
                            <span>${g.balls_drawn} bolas sacadas</span>
                        </div>
                        <button class="btn primary small" data-game-id="${g.id}">Cargar</button>
                    `;
                    gamesList.appendChild(gameItem);
                });

                // Agregar event listeners a los botones de cargar
                gamesList.querySelectorAll('button[data-game-id]').forEach(btn => {
                    btn.addEventListener('click', async () => {
                        const gameId = btn.dataset.gameId;
                        await game.loadGame(gameId);
                        ui.resetUI();
                        ui.updateBoardFromGame(game);
                        ui.updateHistory();
                        if (game.history.length > 0) {
                            ui.updateCurrentBall(game.history[0]);
                        }
                        loadModal.classList.add('hidden');
                    });
                });
            }

            loadModal.classList.remove('hidden');
        } catch (error) {
            console.error('Error al cargar juegos:', error);
            alert('Error al cargar la lista de juegos. Asegúrate de que el servidor esté corriendo.');
        }
    });

    loadCancelBtn.addEventListener('click', () => {
        loadModal.classList.add('hidden');
    });
});
