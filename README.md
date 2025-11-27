# scape-web

A web-based version of the infinite, spatial text editor, scape.

## Setup

1.  **Install Python dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

2.  **Run the Flask server:**
    ```bash
    python app.py
    ```

3.  **Open in your browser:**
    Navigate to `http://127.0.0.1:5001`

## How to Use

*   **Movement:** Use `h,j,k,l` or Arrow Keys to move the cursor.
*   **Insert Mode:** Press `i` to enter insert mode. You can then type characters onto the grid. Press `Escape` to return to normal mode.
*   **Create/Open Pages:** Type a word in insert mode, then return to normal mode. Place the cursor over the word and press `Enter`. This will open a page view for that word.
*   **Editing Pages:** When a page is open, press `e` to enter edit mode. You can write Markdown content in the textarea.
*   **Saving:**
    *   To save the grid, press `:` in normal mode and enter `w`.
    *   To save a page, click the "Save" button in the page viewer.
*   **Closing Pages:** Click the "Close" button to return to the grid.

## Project Structure

*   `app.py`: The Flask backend server.
*   `static/`: Contains all frontend files (HTML, CSS, JS).
*   `data/`: Stores the application's data.
    *   `main.scape`: A JSON file containing the grid data.
    *   `pages/`: A directory for all the Markdown files for individual pages.
