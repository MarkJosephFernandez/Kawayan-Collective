
    const COLUMNS = [
    {id: 'harvested', title: 'Harvested', class: 'stage-harvested' },
    {id: 'treatment', title: 'Treatment in Progress', class: 'stage-treatment' },
    {id: 'drying', title: 'Drying', class: 'stage-drying' },
    {id: 'ready', title: 'Ready for Use', class: 'stage-ready' },
    {id: 'inventory', title: 'In Inventory', class: 'stage-inventory' },
    ];

    const STORAGE_KEY = 'kawayanKanban';
    const THEME_KEY = 'kawayanTheme';
    let board = { };
    let dragCardId = null;

    const boardEl = document.getElementById('board');
    const addBtn = document.getElementById('addBtn');
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modalTitle');
    const batchForm = document.getElementById('batchForm');
    const cancelBtn = document.getElementById('cancelBtn');
    const deleteBtn = document.getElementById('deleteBtn');
    const searchInput = document.getElementById('searchInput');
    const resetBtn = document.getElementById('resetBtn');
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.querySelector('.theme-icon');

    const SAMPLE = {
        harvested: [
    {id: 'B-1001', species: 'Bambusa blumeana', quantity: 12, poleAge: 48, assignee: 'Juan', notes: 'Good culms', createdAt: Date.now() },
    {id: 'B-1002', species: 'Gigantochloa levis', quantity: 8, poleAge: 36, assignee: '', notes: '', createdAt: Date.now() }
    ],
    treatment: [
    {id: 'B-0901', species: 'Bambusa oldhamii', quantity: 10, poleAge: 60, assignee: 'Team A', notes: 'Soaking', createdAt: Date.now() }
    ],
    drying: [],
    ready: [],
    inventory: []
        };

    function saveBoard() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
        }

    function loadBoard() {
            const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
                try {
        board = JSON.parse(raw);
                    COLUMNS.forEach(c => board[c.id] = board[c.id] || []);
    return;
                } catch (e) {
        console.error('Failed to parse board storage', e);
                }
            }
    board = JSON.parse(JSON.stringify(SAMPLE));
    saveBoard();
        }

    function loadTheme() {
            const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
        }

    function toggleTheme() {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(THEME_KEY, newTheme);
    updateThemeIcon(newTheme);
        }

    function updateThemeIcon(theme) {
        themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
        }

    function renderBoard(filter = '') {
        boardEl.innerHTML = '';
            COLUMNS.forEach(col => {
                const colEl = document.createElement('section');
    colEl.className = 'column';
    colEl.dataset.id = col.id;
    colEl.innerHTML = `<h3>${col.title}</h3><div class="count"></div><div class="dropzone"></div>`;
    const dropzone = colEl.querySelector('.dropzone');

                dropzone.addEventListener('dragover', e => {
        e.preventDefault();
    colEl.classList.add('drag-over');
                });

                dropzone.addEventListener('dragleave', () => {
        colEl.classList.remove('drag-over');
                });

                dropzone.addEventListener('drop', e => {
        e.preventDefault();
    colEl.classList.remove('drag-over');
    const cardId = e.dataTransfer.getData('text/plain');
    if (!cardId) return;
    moveCardToColumn(cardId, col.id);
                });

    const cards = board[col.id] || [];
    const filtered = filter.trim()
                    ? cards.filter(c => c.id.toLowerCase().includes(filter) || c.species.toLowerCase().includes(filter))
    : cards;

                filtered.forEach(card => {
                    const cardEl = document.createElement('article');
    cardEl.className = `card ${col.class}`;
    cardEl.draggable = true;
    cardEl.dataset.cardId = card.id;
    cardEl.innerHTML = `
    <div class="title">${card.id} — ${card.species}</div>
    <div class="meta">
        <span class="badge">🎋 ${card.quantity} culms</span>
        <span class="badge">⏱️ ${card.poleAge} mo</span>
        <span class="badge">👤 ${card.assignee || 'Unassigned'}</span>
    </div>
    `;

                    cardEl.addEventListener('dragstart', ev => {
        ev.dataTransfer.setData('text/plain', card.id);
    dragCardId = card.id;
    ev.dataTransfer.effectAllowed = 'move';
    cardEl.style.opacity = '0.5';
                    });

                    cardEl.addEventListener('dragend', () => {
        cardEl.style.opacity = '1';
                    });

                    cardEl.addEventListener('click', () => openEditModal(card.id));
    dropzone.appendChild(cardEl);
                });

    colEl.querySelector('.count').textContent = `${cards.length} batch${cards.length !== 1 ? 'es' : ''}`;
    boardEl.appendChild(colEl);
            });
        }

    function findCard(cardId) {
            for (const col of Object.keys(board)) {
                const idx = board[col].findIndex(c => c.id === cardId);
    if (idx !== -1) return {col, idx, card: board[col][idx] };
            }
    return null;
        }

    function moveCardToColumn(cardId, targetCol) {
            const found = findCard(cardId);
    if (!found) return;
    board[found.col].splice(found.idx, 1);
    board[targetCol].unshift(found.card);
    saveBoard();
    renderBoard(searchInput.value.trim().toLowerCase());
        }

    function addOrUpdateCard(data, targetCol = 'harvested') {
            const existing = findCard(data.id);
    if (existing) {
        Object.assign(existing.card, data);
    if (existing.col !== targetCol) {
        board[existing.col].splice(existing.idx, 1);
    board[targetCol].unshift(existing.card);
                }
            } else {
        board[targetCol] = board[targetCol] || [];
    board[targetCol].unshift({...data, createdAt: Date.now() });
            }
    saveBoard();
    renderBoard(searchInput.value.trim().toLowerCase());
        }

    function deleteCard(cardId) {
            const found = findCard(cardId);
    if (!found) return;
    board[found.col].splice(found.idx, 1);
    saveBoard();
    renderBoard(searchInput.value.trim().toLowerCase());
        }

    function openAddModal() {
        modalTitle.textContent = 'Add Batch';
    document.getElementById('cardId').value = '';
    document.getElementById('batchId').value = generateBatchId();
    document.getElementById('batchId').disabled = false;
    document.getElementById('species').value = '';
    document.getElementById('quantity').value = 1;
    document.getElementById('poleAge').value = '';
    document.getElementById('assignee').value = '';
    document.getElementById('notes').value = '';
    deleteBtn.classList.add('hidden');
    modal.classList.remove('hidden');
    document.getElementById('batchId').focus();
        }

    function openEditModal(cardId) {
            const found = findCard(cardId);
    if (!found) return;
    modalTitle.textContent = 'Edit Batch';
    document.getElementById('cardId').value = found.card.id;
    document.getElementById('batchId').value = found.card.id;
    document.getElementById('batchId').disabled = true;
    document.getElementById('species').value = found.card.species;
    document.getElementById('quantity').value = found.card.quantity;
    document.getElementById('poleAge').value = found.card.poleAge;
    document.getElementById('assignee').value = found.card.assignee;
    document.getElementById('notes').value = found.card.notes;
    deleteBtn.classList.remove('hidden');
    modal.classList.remove('hidden');
    document.getElementById('species').focus();
        }

    function closeModal() {
        modal.classList.add('hidden');
    document.getElementById('batchId').disabled = false;
        }

    function generateBatchId() {
            const rand = Math.floor(Math.random() * 9000) + 1000;
    return `B-${rand}`;
        }

    addBtn.addEventListener('click', openAddModal);
        cancelBtn.addEventListener('click', e => {
        e.preventDefault();
    closeModal();
        });

        batchForm.addEventListener('submit', ev => {
        ev.preventDefault();
    const cardId = document.getElementById('cardId').value;
    const data = {
        id: document.getElementById('batchId').value.trim(),
    species: document.getElementById('species').value.trim(),
    quantity: parseInt(document.getElementById('quantity').value, 10) || 0,
    poleAge: parseInt(document.getElementById('poleAge').value, 10) || 0,
    assignee: document.getElementById('assignee').value.trim(),
    notes: document.getElementById('notes').value.trim()
            };
    addOrUpdateCard(data, cardId ? findCard(cardId).col : 'harvested');
    closeModal();
        });

        deleteBtn.addEventListener('click', () => {
            const cardId = document.getElementById('cardId').value;
    if (!cardId) return;
    if (confirm(`Delete batch ${cardId}? This action cannot be undone.`)) {
        deleteCard(cardId);
    closeModal();
            }
        });

        searchInput.addEventListener('input', () => {
        renderBoard(searchInput.value.trim().toLowerCase());
        });

        resetBtn.addEventListener('click', () => {
            if (confirm('Reset to sample data? This will overwrite current board in local storage.')) {
        localStorage.removeItem(STORAGE_KEY);
    loadBoard();
    renderBoard();
            }
        });

        modal.addEventListener('click', e => {
            if (e.target === modal) closeModal();
        });

    themeToggle.addEventListener('click', toggleTheme);

    loadTheme();
    loadBoard();
    renderBoard();


    console.log('Kawayan Kanban loaded.');