import * as api from './api.js';

const gridContainer = document.getElementById('scape-grid-container');
const gridEl = document.getElementById('scape-grid');
const cursorEl = document.getElementById('cursor');
const pageViewer = document.getElementById('page-viewer');
const pageContent = document.getElementById('page-content');
const pageEditor = document.getElementById('page-editor');
const wordPreviewEl = document.getElementById('word-preview');
const commandPalletEl = document.getElementById('command-pallet');
const commandInputEl = document.getElementById('command-input');

const state = {
    grid: {},
    cursor: { x: 0, y: 0 },
    camera: { x: 0, y: 0 },
    mode: 'normal', // normal, insert
    charSize: { width: 0, height: 0 },
    currentPage: null,
    existingPages: new Set(),
    hoveredWord: null,
};

function getCharSize() {
    const temp = document.createElement('span');
    temp.innerHTML = 'M';
    temp.style.fontFamily = 'monospace';
    temp.style.position = 'absolute';
    document.body.appendChild(temp);
    const width = temp.offsetWidth;
    const height = temp.offsetHeight;
    document.body.removeChild(temp);
    return { width, height };
}

function renderGrid() {
    gridEl.innerHTML = '';
    const { width: charWidth, height: charHeight } = state.charSize;
    const visited = new Set();

    for (const key in state.grid) {
        if (visited.has(key)) continue;

        const [y, x] = key.split(',').map(Number);
        const char = state.grid[key];

        if (char === ' ' || !char) {
            const el = document.createElement('span');
            el.className = 'grid-char';
            el.textContent = char;
            el.style.left = `${(x - state.camera.x) * charWidth}px`;
            el.style.top = `${(y - state.camera.y) * charHeight}px`;
            gridEl.appendChild(el);
            continue;
        }

        const wordData = getWordAtCoords(x, y);

        if (wordData) {
            const { word, startX } = wordData;
            const isLink = state.existingPages.has(word);
            for (let i = 0; i < word.length; i++) {
                const currentX = startX + i;
                const currentKey = `${y},${currentX}`;
                visited.add(currentKey);

                const el = document.createElement('span');
                el.className = 'grid-char';
                if (isLink) {
                    el.classList.add('is-link');
                }
                el.textContent = state.grid[currentKey];
                el.style.left = `${(currentX - state.camera.x) * charWidth}px`;
                el.style.top = `${(y - state.camera.y) * charHeight}px`;
                gridEl.appendChild(el);
            }
        }
    }
}

function updateCursor() {
    cursorEl.style.display = 'block';
    if (state.currentPage) {
      cursorEl.style.display = 'none';
    }
    const { width: charWidth, height: charHeight } = state.charSize;
    cursorEl.style.left = `${(state.cursor.x - state.camera.x) * charWidth}px`;
    cursorEl.style.top = `${(state.cursor.y - state.camera.y) * charHeight}px`;
    cursorEl.style.width = `${charWidth}px`;
    cursorEl.style.height = `${charHeight}px`;
}

function recenterCamera() {
    const { width, height } = gridContainer.getBoundingClientRect();
    const { width: charWidth, height: charHeight } = state.charSize;
    state.camera.x = state.cursor.x - Math.floor(width / charWidth / 2);
    state.camera.y = state.cursor.y - Math.floor(height / charHeight / 2);
}

function getWordAtCoords(x, y) {
    const key = `${y},${x}`;
    if (!state.grid[key] || state.grid[key] === ' ') return null;

    let startX = x;
    while (state.grid[`${y},${startX - 1}`] && state.grid[`${y},${startX - 1}`] !== ' ') {
        startX--;
    }

    let endX = x;
    while (state.grid[`${y},${endX + 1}`] && state.grid[`${y},${endX + 1}`] !== ' ') {
        endX++;
    }

    let word = '';
    for (let i = startX; i <= endX; i++) {
        word += state.grid[`${y},${i}`];
    }
    return { word, startX, endX, y };
}

function getWordAtCursor() {
    const wordData = getWordAtCoords(state.cursor.x, state.cursor.y);
    return wordData ? wordData.word : null;
}

async function openPage(pageName, pushState = true) {
    if (pushState) {
        history.pushState({ page: pageName }, '', `/${pageName}`);
    }
    state.currentPage = pageName;
    const { content } = await api.getPage(pageName);
    pageEditor.value = content;
    pageViewer.classList.remove('hidden');
    pageContent.style.display = 'none';
    pageEditor.style.display = 'block';
    pageEditor.readOnly = false;
    pageEditor.focus();
}

function closePage(pushState = true) {
    if (pushState) {
        history.pushState({ page: null }, '', '/');
    }
    pageViewer.classList.add('hidden');
    state.currentPage = null;
    gridContainer.focus();
    render(); // Re-render to show cursor
}

async function saveCurrentPage() {
    if (state.currentPage) {
        await api.savePage(state.currentPage, pageEditor.value);
        if (!state.existingPages.has(state.currentPage)) {
            state.existingPages.add(state.currentPage);
            renderGrid();
        }
    }
}

function handleGridNormalMode(e) {
    switch (e.key) {
        case 'h':
        case 'ArrowLeft':
            state.cursor.x--;
            break;
        case 'j':
        case 'ArrowDown':
            state.cursor.y++;
            break;
        case 'k':
        case 'ArrowUp':
            state.cursor.y--;
            break;
        case 'l':
        case 'ArrowRight':
            state.cursor.x++;
            break;
        case 'i':
            state.mode = 'insert';
            cursorEl.style.opacity = '0.8';
            break;
        case 'Enter':
            const word = getWordAtCursor();
            if (word) {
                openPage(word);
            }
            break;
        case ':':
            openCommandPallet();
            break;
    }
}

function handleGridInsertMode(e) {
    e.preventDefault();
    if (e.key === 'Escape') {
        state.mode = 'normal';
        cursorEl.style.opacity = '0.5';
        renderGrid();
        return;
    }

    const key = `${state.cursor.y},${state.cursor.x}`;
    if (e.key.length === 1) {
        state.grid[key] = e.key;
        state.cursor.x++;
    } else if (e.key === 'Backspace') {
        state.cursor.x--;
        const deleteKey = `${state.cursor.y},${state.cursor.x}`;
        delete state.grid[deleteKey];
    }
}

function openCommandPallet() {
    commandPalletEl.classList.remove('hidden');
    commandInputEl.focus();
}

function closeCommandPallet() {
    commandInputEl.value = '';
    commandPalletEl.classList.add('hidden');
    gridContainer.focus();
}

async function handleCommandInput(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPallet();
    }
    if (e.key === 'Enter') {
        const command = commandInputEl.value.trim();
        closeCommandPallet();

        switch (command) {
            case 'w':
                await api.saveGrid(state.grid);
                break;
            case 'q':
                 window.close();
                break;
            case 'wq':
            case 'x':
                await api.saveGrid(state.grid);
                window.close();
                break;
        }
    }
}

function handleGridKeys(e) {
    if (state.mode === 'normal') {
        handleGridNormalMode(e);
    } else if (state.mode === 'insert') {
        handleGridInsertMode(e);
    }
    recenterCamera();
    render();
}

function handlePageKeys(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        saveCurrentPage().then(() => {
            closePage();
        });
    }
}

function handleGlobalKeys(e) {
    if (document.activeElement === commandInputEl) {
        return;
    }

    if (!pageViewer.classList.contains('hidden')) {
        handlePageKeys(e);
        return;
    }

    handleGridKeys(e);
}

let mouseMoveTimeout;
function handleMouseMove(e) {
    clearTimeout(mouseMoveTimeout);
    mouseMoveTimeout = setTimeout(async () => {
        const { width: charWidth, height: charHeight } = state.charSize;
        const gridX = Math.round(e.offsetX / charWidth) + state.camera.x;
        const gridY = Math.round(e.offsetY / charHeight) + state.camera.y;

        const wordData = getWordAtCoords(gridX, gridY);

        if (wordData && state.existingPages.has(wordData.word)) {
            if (state.hoveredWord === wordData.word) return;
            state.hoveredWord = wordData.word;

            const { content } = await api.getPage(wordData.word);
            wordPreviewEl.innerHTML = marked.parse(content);
            wordPreviewEl.classList.remove('hidden');

            const x = e.clientX + 15;
            const y = e.clientY + 15;
            wordPreviewEl.style.left = `${x}px`;
            wordPreviewEl.style.top = `${y}px`;
        } else {
            state.hoveredWord = null;
            wordPreviewEl.classList.add('hidden');
        }
    }, 50);
}

function handleMouseLeave() {
    state.hoveredWord = null;
    wordPreviewEl.classList.add('hidden');
}

function render() {
    renderGrid();
    updateCursor();
}

async function init() {
    state.charSize = getCharSize();
    state.grid = await api.getGrid();
    const pages = await api.getPages();
    state.existingPages = new Set(pages);

    commandInputEl.addEventListener('keydown', handleCommandInput);
    gridContainer.tabIndex = -1;
    pageViewer.tabIndex = -1;
    window.addEventListener('keydown', handleGlobalKeys);
    gridContainer.addEventListener('mousemove', handleMouseMove);
    gridContainer.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('resize', () => {
        state.charSize = getCharSize();
        recenterCamera();
        render();
    });

    window.addEventListener('popstate', (event) => {
        if (event.state && event.state.page) {
            openPage(event.state.page, false);
        } else {
            closePage(false);
        }
    });

    const path = window.location.pathname;
    if (path && path !== '/') {
        const pageName = path.substring(1);
        openPage(pageName, false);
    } else {
        recenterCamera();
        render();
        gridContainer.focus();
    }
}

init();
