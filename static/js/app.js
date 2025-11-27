import * as api from './api.js';

const gridContainer = document.getElementById('scape-grid-container');
const gridEl = document.getElementById('scape-grid');
const cursorEl = document.getElementById('cursor');
const pageViewer = document.getElementById('page-viewer');
const pageContent = document.getElementById('page-content');
const pageEditor = document.getElementById('page-editor');
const closePageBtn = document.getElementById('close-page');
const savePageBtn = document.getElementById('save-page');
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
    state.pageMode = 'normal'; // Start in normal mode for page
    const { content } = await api.getPage(pageName);
    pageContent.innerHTML = marked.parse(content);
    pageEditor.value = content;
    pageViewer.classList.remove('hidden');
    pageContent.style.display = 'block';
    pageEditor.style.display = 'none';
    closePageBtn.focus(); // Focus on a button to avoid grid keybindings immediately
}

function closePage() {
    pageViewer.classList.add('hidden');
    state.currentPage = null;
    state.pageMode = null;
    gridContainer.focus(); // Return focus to the grid
}

async function saveCurrentPage() {
    if (state.currentPage) {
        await api.savePage(state.currentPage, pageEditor.value);
        pageContent.innerHTML = marked.parse(pageEditor.value);
        pageContent.style.display = 'block';
        pageEditor.style.display = 'none';
        if (!state.existingPages.has(state.currentPage)) {
            state.existingPages.add(state.currentPage);
            renderGrid(); // Re-render grid to highlight new link
        }
        state.pageMode = 'normal'; // After saving, return to page normal mode
    }
}

function handleNormalMode(e) {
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
            const wordData = getWordAtCursor();
            if (wordData) {
                openPage(wordData.word);
            }
            break;
        case ':':
            openCommandPallet(); // Use the existing command pallet
            break;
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
    if (e.key === 'Enter') {
        const command = commandInputEl.value.trim();
        switch (command) {
            case 'w':
                if (state.pageMode !== null) { // If page viewer is open
                    await saveCurrentPage();
                } else {
                    await api.saveGrid(state.grid);
                }
                break;
            case 'q':
                if (state.pageMode !== null) { // If page viewer is open
                    closePage();
                } else { // Grid is active
                    // In a browser context, "quit" means closing the tab.
                    // alert("Quitting is not fully implemented for the main grid in browser context. Closing tab.");
                    window.close(); // Attempt to close the window
                }
                break;
            case 'wq':
            case 'x':
                if (state.pageMode !== null) { // If page viewer is open
                    await saveCurrentPage();
                    closePage();
                } else { // Grid is active
                    await api.saveGrid(state.grid);
                    window.close();
                }
                break;
            default:
                // Potentially display an error message
                break;
        }
        closeCommandPallet();
    } else if (e.key === 'Escape') {
        closeCommandPallet();
    }
}

function handleInsertMode(e) {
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

function handlePageNormalMode(e) {
    switch (e.key) {
        case 'h':
        case 'ArrowLeft':
            pageContent.scrollLeft -= 20;
            break;
        case 'l':
        case 'ArrowRight':
            pageContent.scrollLeft += 20;
            break;
        case 'k':
        case 'ArrowUp':
            pageContent.scrollTop -= 20;
            break;
        case 'j':
        case 'ArrowDown':
            pageContent.scrollTop += 20;
            break;
        case 'i':
            state.pageMode = 'insert';
            pageContent.style.display = 'none';
            pageEditor.style.display = 'block';
            pageEditor.focus();
            break;
        case ':':
            openCommandPallet(); // Use the existing command pallet
            break;
    }
}

function handlePageInsertMode(e) {
    // If the active element is the pageEditor, let the browser handle the typing
    if (document.activeElement === pageEditor) {
        if (e.key === 'Escape') {
            state.pageMode = 'normal';
            pageEditor.style.display = 'none';
            pageContent.style.display = 'block';
            closePageBtn.focus(); // Move focus away from editor
            e.preventDefault(); // Prevent Escape from doing other things
        }
    }
}

function handleGlobalKeys(e) {
    if (document.activeElement === commandInputEl) {
        return;
    }

    if (!pageViewer.classList.contains('hidden')) {
        // If page viewer is open, handle page-specific keys
        if (state.pageMode === 'normal') {
            handlePageNormalMode(e);
        } else if (state.pageMode === 'insert') {
            handlePageInsertMode(e);
        }
        // If 'e' is pressed in page normal mode, we explicitly handle it to enter insert mode
        if (state.pageMode === 'normal' && e.key === 'e') {
            state.pageMode = 'insert';
            pageContent.style.display = 'none';
            pageEditor.style.display = 'block';
            pageEditor.focus();
            e.preventDefault();
        }
        return;
    }

    // If page viewer is not open, handle grid controls
    if (state.mode === 'normal') {
        handleNormalMode(e);
    } else if (state.mode === 'insert') {
        handleInsertMode(e);
    }

    recenterCamera();
    render();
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
            if (state.hoveredWord === wordData.word) return; // Still on the same word
            state.hoveredWord = wordData.word;

            const { content } = await api.getPage(wordData.word);
            wordPreviewEl.innerHTML = marked.parse(content);
            wordPreviewEl.classList.remove('hidden');

            // Position preview
            const x = e.clientX + 15;
            const y = e.clientY + 15;
            wordPreviewEl.style.left = `${x}px`;
            wordPreviewEl.style.top = `${y}px`;
        } else {
            state.hoveredWord = null;
            wordPreviewEl.classList.add('hidden');
        }
    }, 50); // Small delay to avoid spamming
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

    closePageBtn.addEventListener('click', closePage);
    savePageBtn.addEventListener('click', saveCurrentPage);
    commandInputEl.addEventListener('keydown', handleCommandInput);

    // Make grid container focusable to receive keyboard events
    gridContainer.tabIndex = 0;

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
}

init();
