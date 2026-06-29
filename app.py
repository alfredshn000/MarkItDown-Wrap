#!/usr/bin/env python3
"""MarkItDown Web App - Flask backend."""

import os
import json
import uuid
import logging
import webbrowser
import threading
from pathlib import Path
from flask import Flask, render_template, request, jsonify, send_file
from werkzeug.utils import secure_filename

from markitdown_wrapper import MarkItDownWrapper, SUPPORTED_EXTENSIONS

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(__file__), 'uploads')

wrapper = MarkItDownWrapper()
conversion_results = {}  # Store results for preview/download

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')
logger = logging.getLogger(__name__)

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/convert', methods=['POST'])
def convert():
    """Convert uploaded files or URLs to Markdown (preview only, no save)."""
    results = []
    custom_name = request.form.get('custom_name', '').strip() or None
    name_mode = request.form.get('name_mode', 'original')

    # Handle file uploads
    files = request.files.getlist('files')
    urls = request.form.getlist('urls')

    # Process files (save=False for preview only)
    for f in files:
        if f.filename:
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], f"{uuid.uuid4().hex}_{secure_filename(f.filename)}")
            f.save(filepath)
            name = custom_name if name_mode == 'custom' else None
            result = wrapper.convert_file(filepath, save=False)
            results.append({
                'input': f.filename,
                'success': result.success,
                'output_path': result.output_path,
                'content': result.content[:100000] if result.content else None,
                'error': result.error
            })

    # Process URLs (save=False for preview only)
    for url in urls:
        url = url.strip()
        if url:
            result = wrapper.convert_url(url, save=False)
            results.append({
                'input': url[:80],
                'success': result.success,
                'output_path': result.output_path,
                'content': result.content[:100000] if result.content else None,
                'error': result.error
            })

    success = sum(1 for r in results if r['success'])
    failed = len(results) - success

    return jsonify({
        'results': results,
        'summary': {'success': success, 'failed': failed, 'total': len(results)}
    })


@app.route('/api/preview/<uid>')
def preview(uid):
    """Get preview content."""
    content = conversion_results.get(uid)
    if content:
        return jsonify({'content': content})
    return jsonify({'error': 'Not found'}), 404


@app.route('/api/supported-formats')
def supported_formats():
    return jsonify({'extensions': sorted(SUPPORTED_EXTENSIONS)})


@app.route('/api/default-output-dir')
def default_output_dir():
    """Get the default output directory (user's Desktop)."""
    return jsonify({'path': str(Path.home() / 'Desktop')})


@app.route('/api/export', methods=['POST'])
def export():
    """Export converted content to files on disk."""
    data = request.get_json()
    results = data.get('results', [])
    output_dir = data.get('output_dir', str(Path.home() / 'Desktop'))

    if not output_dir:
        output_dir = str(Path.home() / 'Desktop')

    exported = []

    for result in results:
        if result.get('success') and result.get('content'):
            # Determine filename from input
            input_name = result.get('input', 'converted')
            if input_name.startswith('[URL]'):
                # For URLs, create a sanitized filename
                from urllib.parse import urlparse
                url = input_name.replace('[URL] ', '')
                parsed = urlparse(url)
                slug = parsed.path.strip('/').replace('/', '_') or parsed.netloc.replace('.', '_')
                base_name = slug[:50]  # Limit length
            else:
                # For files, use the original name without extension
                base_name = Path(input_name).stem

            # Save using wrapper
            save_result = wrapper.save_content(result['content'], output_dir, base_name)
            if save_result.success:
                exported.append(save_result.output_path)
            else:
                return jsonify({'success': False, 'error': save_result.error})

    return jsonify({
        'success': True,
        'exported': exported,
        'count': len(exported)
    })


def open_browser(port):
    """Open browser after a short delay."""
    import time
    time.sleep(1)
    webbrowser.open(f'http://localhost:{port}')


if __name__ == '__main__':
    port = 5678
    threading.Thread(target=open_browser, args=(port,), daemon=True).start()
    print(f"\n  MarkItDown Web App")
    print(f"  http://localhost:{port}\n")
    app.run(host='0.0.0.0', port=port, debug=False)
