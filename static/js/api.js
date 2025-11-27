export async function getGrid() {
    const response = await fetch('/api/grid');
    return await response.json();
}

export async function saveGrid(gridData) {
    await fetch('/api/grid', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(gridData),
    });
}

export async function getPage(pageName) {
    const response = await fetch(`/api/page/${pageName}`);
    return await response.json();
}

export async function savePage(pageName, content) {
    await fetch(`/api/page/${pageName}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
    });
}

export async function getPages() {
    const response = await fetch('/api/pages');
    return await response.json();
}
