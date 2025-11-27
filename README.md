# scape-web

A web-based version of the infinite, spatial text editor, scape.

## Setup

1.  **Create and activate a Python virtual environment:**
    ```bash
    python -m venv venv
    source venv/bin/activate
    ```
2.  **Install Python dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

3.  **Run the Flask server:**
    ```bash
    python app.py
    ```

4.  **Open in your browser:**
    Navigate to `http://127.0.0.1:5001`

## How to Use

### Grid Navigation (Normal Mode)

*   **Movement:** Use `h,j,k,l` or Arrow Keys to move the cursor.
*   **Insert Mode:** Press `i` to enter insert mode.
*   **Open Page:** Place the cursor over a linked word and press `Enter`.
*   **Command Pallet:** Press `:` to open the command pallet for global commands.

### Grid Editing (Insert Mode)

*   **Typing:** Type characters onto the grid.
*   **Exit Insert Mode:** Press `Escape` to return to normal mode.

### Page Viewer (Normal Mode)

*   **Open:** Accessed by pressing `Enter` on a linked word on the grid.
*   **Scroll:** Use `h,j,k,l` or Arrow Keys to scroll the page content.
*   **Edit Mode:** Press `i` to enter page edit mode.
*   **Command Pallet:** Press `:` to open the command pallet for page-specific commands.
*   **Close Page:** From the command pallet, type `q` to quit (discards unsaved changes) or `wq`/`x` to save and quit.

### Page Editing (Insert Mode)

*   **Typing:** Type Markdown content into the text area.
*   **Exit Insert Mode:** Press `Escape` to return to page normal mode.

### Command Pallet (Global and Page)

*   **Open:** Press `:` in either grid normal mode or page normal mode.
*   **Commands:**
    *   `w`: Save (grid data if in grid, or current page if in page viewer).
    *   `q`: Quit (closes page if in page viewer, attempts to close browser tab if in grid).
    *   `wq` / `x`: Save and Quit (saves grid/page and then quits).
*   **Close Pallet:** Press `Escape`.

## Project Structure

*   `app.py`: The Flask backend server.
*   `static/`: Contains all frontend files (HTML, CSS, JS).
    *   `static/css/style.css`: Application styling, including themes and layout.
    *   `static/index.html`: Main HTML file, including canvas for background and command pallet.
    *   `static/js/api.js`: Functions for interacting with the backend API.
    *   `static/js/app.js`: Core frontend logic, including grid and page interaction.
    *   `static/js/background.js`: Script for the animated starfield background.
*   `data/`: Stores the application's data.
    *   `data/main.scape`: A JSON file containing the grid data.
    *   `data/pages/`: A directory for all the Markdown files for individual pages.
*   `venv/`: Python virtual environment.
*   `.gitignore`: Specifies intentionally untracked files to ignore.
*   `requirements.txt`: Lists Python dependencies.