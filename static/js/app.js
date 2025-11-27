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
    pageMode: null, // normal, insert for page viewer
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
    if (state.pageMode) {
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

async function openPage(pageName) {
    state.currentPage = pageName;
    state.pageMode = 'normal';
    const { content } = await api.getPage(pageName);
    pageEditor.value = content;
    pageViewer.classList.remove('hidden');
    pageContent.style.display = 'none';
    pageEditor.style.display = 'block';
    pageEditor.readOnly = true;
    pageEditor.focus();
}

function closePage() {
    pageViewer.classList.add('hidden');
    state.currentPage = null;
    state.pageMode = null;
    gridContainer.focus();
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
        renderGrid(); // Rerender to show links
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

function moveCursorInTextArea(direction) {
    const pos = pageEditor.selectionStart;
    const text = pageEditor.value;

    switch (direction) {
        case 'h':
            pageEditor.selectionStart = pos - 1;
            pageEditor.selectionEnd = pos - 1;
            break;
        case 'l':
            pageEditor.selectionStart = pos + 1;
            pageEditor.selectionEnd = pos + 1;
            break;
        case 'k': {
            const prevLine = text.lastIndexOf('\n', pos - 1);
            if (prevLine === -1) break;
            const currentLine = text.lastIndexOf('\n', pos);
            const col = pos - currentLine -1;
            const prevLineEnd = text.lastIndexOf('\n', prevLine - 1);
            const newPos = Math.min(prevLineEnd + 1 + col, prevLine);
            pageEditor.selectionStart = newPos;
            pageEditor.selectionEnd = newPos;
            break;
        }
        case 'j': {
            const currentLineStart = text.lastIndexOf('\n', pos - 1) + 1;
            const col = pos - currentLineStart;
            const nextLineStart = text.indexOf('\n', currentLineStart);
            if (nextLineStart === -1) break;
            const nextLineEnd = text.indexOf('\n', nextLineStart + 1);
            const endOfNextLine = nextLineEnd === -1 ? text.length : nextLineEnd;
            const newPos = Math.min(nextLineStart + 1 + col, endOfNextLine);
            pageEditor.selectionStart = newPos;
            pageEditor.selectionEnd = newPos;
            break;
        }
    }
}

function handlePageNormalMode(e) {
    e.preventDefault();
    switch (e.key) {
        case 'k':
            moveCursorInTextArea('k');
            break;
        case 'j':
            moveCursorInTextArea('j');
            break;
        case 'h':
            moveCursorInTextArea('h');
            break;
        case 'l':
            moveCursorInTextArea('l');
            break;
        case 'i':
            state.pageMode = 'insert';
            pageEditor.readOnly = false;
            break;
        case ':':
            openCommandPallet();
            break;
    }
}

function handlePageInsertMode(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        state.pageMode = 'normal';
        pageEditor.readOnly = true;
        pageEditor.focus();
    }
}
function handleGlobalKeys(e) {
    if (document.activeElement === commandInputEl) {
        return; // Let command pallet handle its own keys
    }

    if (!pageViewer.classList.contains('hidden')) {
        handlePageKeys(e);
        return; // Stop further processing
    }

    handleGridKeys(e);
}
async function handleCommandInput(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPallet();
    }
    if (e.key === 'Enter') {
        const command = commandInputEl.value.trim();
        closeCommandPallet(); // Close pallet first

        switch (command) {
            case 'w':
                if (state.currentPage) {
                    await saveCurrentPage();
                } else {
                    await api.saveGrid(state.grid);
                }
                break;
            case 'q':
                if (state.currentPage) {
                    closePage();
                }
                break;
            case 'wq':
            case 'x':
                if (state.currentPage) {
                    await saveCurrentPage();
                    closePage();
                } else {
                    await api.saveGrid(state.grid);
                }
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
    if (state.pageMode === 'normal') {
        handlePageNormalMode(e);
    } else if (state.pageMode === 'insert') {
        handlePageInsertMode(e);
    }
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

    recenterCamera();
    render();
    gridContainer.focus();
}

init();
