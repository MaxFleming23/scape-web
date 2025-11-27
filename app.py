import os
from flask import Flask, request, jsonify, send_from_directory

app = Flask(__name__, static_folder='static')

DATA_DIR = 'data'
PAGES_DIR = os.path.join(DATA_DIR, 'pages')
GRID_FILE = os.path.join(DATA_DIR, 'main.scape')

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/<path:path>')
def static_proxy(path):
    return app.send_static_file(path)

@app.route('/api/grid', methods=['GET'])
def get_grid():
    if not os.path.exists(GRID_FILE):
        return jsonify({})
    with open(GRID_FILE, 'r') as f:
        return f.read()

@app.route('/api/grid', methods=['POST'])
def save_grid():
    data = request.get_json()
    with open(GRID_FILE, 'w') as f:
        f.write(request.data.decode('utf-8'))
    return jsonify({"status": "success"})

@app.route('/api/page/<page_name>', methods=['GET'])
def get_page(page_name):
    page_path = os.path.join(PAGES_DIR, f"{page_name}.md")
    if not os.path.exists(page_path):
        return jsonify({"content": ""})
    with open(page_path, 'r') as f:
        content = f.read()
        return jsonify({"content": content})

@app.route('/api/page/<page_name>', methods=['POST'])
def save_page(page_name):
    page_path = os.path.join(PAGES_DIR, f"{page_name}.md")
    os.makedirs(os.path.dirname(page_path), exist_ok=True)
    data = request.get_json()
    with open(page_path, 'w') as f:
        f.write(data['content'])
    return jsonify({"status": "success"})

if __name__ == '__main__':
    app.run(debug=True, port=5001)
