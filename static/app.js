/* ═══════════════════════════════════════════════════════════════════════════
   MarkItDown - Frontend Logic
   ═══════════════════════════════════════════════════════════════════════════ */

let files = [];
let currentLang = 'zh';
let lastConversionResults = null;
let previewContents = [];    // Array of {name, content, uid} for multi-file preview
let previewIndex = 0;        // Current preview index
let fileUidCounter = 0;      // Unique ID counter for file-result sync

// ── i18n ────────────────────────────────────────────────────────────────────
const i18n = {
    zh: {
        subtitle: '将任意文档转换为 Markdown',
        file_selection: '文件',
        add_files: '选取文件',
        add_folder: '选取文件夹',
        clear_files: '清除',
        no_files: '拖放文件或点击上方按钮添加',
        file_count_zero: '未选择文件',
        file_count: '已添加 {n} 个文件',
        url_input: '链接',
        url_placeholder: '粘贴链接，支持空格或逗号分隔多个',
        add_url: '添加',
        output_settings: '输出',
        output_dir: '存储位置',
        browse: '更改',
        convert: '转换',
        converting: '转换中…',
        export_btn: '导出',
        preview: '预览',
        preview_empty: '转换后将在此显示预览',
        copy_clipboard: '拷贝',
        clear_preview: '清除',
        operation_log: '日志',
        clear_log: '清空',
        lang_switch: 'EN',
        err_no_files: '请先添加需要转换的文件',
        err_no_preview: '没有可导出的内容',
        info_copied: '已拷贝至剪贴板',
        info_exported: '已导出',
        log_start: '开始转换 {n} 个项目…',
        log_converted: '转换完成，等待导出…',
        log_exporting: '正在导出…',
        log_failed: '转换失败：{error}',
        log_summary: '完成 — 成功 {s} / 失败 {f}',
        preview_file: '{n} / {total}',
    },
    en: {
        subtitle: 'Convert anything to Markdown',
        file_selection: 'Files',
        add_files: 'Choose Files',
        add_folder: 'Choose Folder',
        clear_files: 'Clear',
        no_files: 'Drop files or click above to add',
        file_count_zero: 'No files selected',
        file_count: '{n} file(s) added',
        url_input: 'Link',
        url_placeholder: 'Paste links, separated by space or comma',
        add_url: 'Add',
        output_settings: 'Output',
        output_dir: 'Save to',
        browse: 'Change',
        convert: 'Convert',
        converting: 'Converting…',
        export_btn: 'Export',
        preview: 'Preview',
        preview_empty: 'Converted content will appear here',
        copy_clipboard: 'Copy',
        clear_preview: 'Clear',
        operation_log: 'Log',
        clear_log: 'Clear',
        lang_switch: '中',
        err_no_files: 'Please add files to convert first',
        err_no_preview: 'Nothing to export',
        info_copied: 'Copied to clipboard',
        info_exported: 'Exported',
        log_start: 'Starting conversion of {n} item(s)…',
        log_converted: 'Conversion done, ready to export…',
        log_exporting: 'Exporting…',
        log_failed: 'Failed: {error}',
        log_summary: 'Done — Success {s} / Failed {f}',
        preview_file: '{n} / {total}',
    }
};

function t(key, params = {}) {
    let text = i18n[currentLang][key] || key;
    for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, v);
    }
    return text;
}

function updateUI() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
            // Skip
        } else {
            el.textContent = t(key);
        }
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        el.placeholder = t(key);
    });
    updateFileCount();
    updatePreviewNav();
}

function toggleLang() {
    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    document.getElementById('langToggle').textContent = t('lang_switch');
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    updateUI();
}

// ── File Management ─────────────────────────────────────────────────────────
function handleFiles(fileList) {
    for (const f of fileList) {
        if (!files.find(x => x.name === f.name && x.size === f.size)) {
            f.uid = fileUidCounter++;
            files.push(f);
        }
    }
    renderFileList();
    document.getElementById('fileInput').value = '';
    document.getElementById('folderInput').value = '';
}

function renderFileList() {
    const list = document.getElementById('fileList');

    if (files.length === 0) {
        list.innerHTML = '';
        list.appendChild(createEmptyState());
        updateFileCount();
        return;
    }

    list.innerHTML = files.map((f, i) => `
        <div class="file-item" data-index="${i}" onclick="toggleSelect(this, event)">
            <div class="file-item-icon ${f.isUrl ? 'url-icon' : ''}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    ${f.isUrl
                        ? '<path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>'
                        : '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/><path d="M14 2v6h6"/>'
                    }
                </svg>
            </div>
            <div class="file-item-info">
                <div class="file-item-name">${escapeHtml(f.name)}</div>
                <div class="file-item-meta">${f.isUrl ? 'URL' : formatSize(f.size)}</div>
            </div>
            <button class="file-item-remove" onclick="removeFile(${i}, event)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
            </button>
        </div>
    `).join('');

    updateFileCount();
}

function createEmptyState() {
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.id = 'emptyState';
    div.innerHTML = `
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 16v-8m0 0l-3 3m3-3l3 3M3 17v2a2 2 0 002 2h14a2 2 0 002-2v-2"/>
        </svg>
        <p data-i18n="no_files">${t('no_files')}</p>
    `;
    return div;
}

function toggleSelect(el, e) {
    if (e.target.closest('.file-item-remove')) return;
    el.classList.toggle('selected');
}

function removeFile(index, e) {
    e.stopPropagation();
    const removed = files.splice(index, 1)[0];

    // Sync preview and results by uid
    if (removed && removed.uid !== undefined) {
        const pIdx = previewContents.findIndex(p => p.uid === removed.uid);
        if (pIdx !== -1) {
            previewContents.splice(pIdx, 1);
            if (previewIndex >= previewContents.length && previewIndex > 0) {
                previewIndex--;
            }
        }
        if (lastConversionResults && lastConversionResults.uidList) {
            const rIdx = lastConversionResults.uidList.indexOf(removed.uid);
            if (rIdx !== -1) {
                lastConversionResults.results.splice(rIdx, 1);
                lastConversionResults.uidList.splice(rIdx, 1);
            }
        }
    }

    renderFileList();
    updatePreviewNav();

    if (previewContents.length > 0) {
        showPreviewByIndex(Math.min(previewIndex, previewContents.length - 1));
    } else if (files.length === 0) {
        clearPreview();
    }
}

function clearFiles() {
    files = [];
    previewContents = [];
    previewIndex = 0;
    lastConversionResults = null;
    document.getElementById('exportBtn').disabled = true;
    renderFileList();
    clearPreview();
}

function updateFileCount() {
    const el = document.getElementById('fileCount');
    if (files.length === 0) {
        el.textContent = t('file_count_zero');
    } else {
        el.textContent = t('file_count', { n: files.length });
    }
}

function addUrl() {
    const input = document.getElementById('urlInput');
    const raw = input.value.trim();
    if (!raw) return;

    const urls = raw.split(/[\s,，]+/).filter(u => u.trim().length > 0);

    for (const url of urls) {
        const trimmed = url.trim();
        if (trimmed && !files.find(f => f.isUrl && f.url === trimmed)) {
            files.push({ name: `[URL] ${trimmed}`, isUrl: true, url: trimmed, size: 0, uid: fileUidCounter++ });
        }
    }

    renderFileList();
    input.value = '';
}

// ── Output Directory ────────────────────────────────────────────────────────
function selectOutputDir() {
    document.getElementById('folderPicker').click();
}

function handleFolderSelect(input) {
    if (input.files.length > 0) {
        // Get the directory from the first file's path
        const file = input.files[0];
        // Use webkitRelativePath to get folder structure
        const path = file.webkitRelativePath;
        const folderName = path.split('/')[0];
        // We can't get the full path from browser for security, use prompt as fallback
        const dir = prompt(t('output_dir') + ':', folderName);
        if (dir) {
            document.getElementById('outputDir').value = dir;
        }
    }
    input.value = '';
}

// ── Conversion (Preview Only) ───────────────────────────────────────────────
async function startConversion() {
    if (files.length === 0) {
        showToast(t('err_no_files'), 'error');
        return;
    }

    const btn = document.getElementById('convertBtn');
    const exportBtn = document.getElementById('exportBtn');
    const progressBar = document.getElementById('progressBar');
    const progressFill = progressBar.querySelector('.progress-fill');

    btn.disabled = true;
    btn.textContent = t('converting');
    exportBtn.disabled = true;
    progressBar.classList.add('active');
    progressFill.style.width = '30%';

    addLog(t('log_start', { n: files.length }));

    const formData = new FormData();
    const outputDir = document.getElementById('outputDir').value;
    const uidList = [];

    formData.append('output_dir', outputDir);

    const urlList = [];
    for (const f of files) {
        uidList.push(f.uid);
        if (f.isUrl) {
            urlList.push(f.url);
        } else {
            formData.append('files', f);
        }
    }

    urlList.forEach(url => formData.append('urls', url));

    try {
        progressFill.style.width = '60%';

        const response = await fetch('/api/convert', {
            method: 'POST',
            body: formData
        });

        progressFill.style.width = '90%';
        const data = await response.json();

        lastConversionResults = { results: data.results, uidList: uidList };

        // Build preview array with uid tracking
        previewContents = [];
        for (let i = 0; i < data.results.length; i++) {
            const result = data.results[i];
            if (result.success && result.content) {
                previewContents.push({
                    name: result.input || 'output',
                    content: result.content,
                    uid: uidList[i]
                });
            }
        }

        // Show first preview
        previewIndex = 0;
        if (previewContents.length > 0) {
            showPreviewByIndex(0);
            exportBtn.disabled = false;
        }

        addLog(t('log_summary', { s: data.summary.success, f: data.summary.failed }));

        if (previewContents.length > 0) {
            addLog(t('log_converted'), 'success');
            showToast(`${t('log_summary', { s: data.summary.success, f: data.summary.failed })}`, 'success');
        }

    } catch (err) {
        addLog(`Error: ${err.message}`, 'error');
        showToast(err.message, 'error');
    } finally {
        progressFill.style.width = '100%';
        setTimeout(() => {
            progressBar.classList.remove('active');
            progressFill.style.width = '0%';
        }, 500);

        btn.disabled = false;
        btn.textContent = t('convert');
    }
}

// ── Export (Save to Disk) ───────────────────────────────────────────────────
async function exportToDesktop() {
    if (!lastConversionResults) {
        showToast(t('err_no_preview'), 'error');
        return;
    }

    const exportBtn = document.getElementById('exportBtn');
    exportBtn.disabled = true;
    exportBtn.textContent = '…';

    try {
        const outputDir = document.getElementById('outputDir').value;

        const response = await fetch('/api/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                results: lastConversionResults.results,
                output_dir: outputDir
            })
        });

        const data = await response.json();

        if (data.success) {
            addLog(t('log_exporting'), 'success');
            showToast(t('info_exported'), 'success');
        } else {
            addLog(`Export failed: ${data.error}`, 'error');
            showToast(data.error, 'error');
        }

    } catch (err) {
        addLog(`Export error: ${err.message}`, 'error');
        showToast(err.message, 'error');
    } finally {
        exportBtn.disabled = false;
        exportBtn.textContent = t('export_btn');
    }
}

// ── Preview Navigation ──────────────────────────────────────────────────────
function showPreviewByIndex(index) {
    if (index < 0 || index >= previewContents.length) return;

    previewIndex = index;
    const item = previewContents[index];

    const el = document.getElementById('previewContent');
    el.textContent = item.content;
    el.scrollTop = 0;

    updatePreviewNav();
}

function prevPreview() {
    if (previewIndex > 0) {
        showPreviewByIndex(previewIndex - 1);
    }
}

function nextPreview() {
    if (previewIndex < previewContents.length - 1) {
        showPreviewByIndex(previewIndex + 1);
    }
}

function updatePreviewNav() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const fileName = document.getElementById('previewFileName');

    if (previewContents.length === 0) {
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        fileName.textContent = '—';
        return;
    }

    prevBtn.disabled = previewIndex <= 0;
    nextBtn.disabled = previewIndex >= previewContents.length - 1;

    const item = previewContents[previewIndex];
    const displayName = item.name.startsWith('[URL] ')
        ? item.name.substring(6, 40) + (item.name.length > 46 ? '…' : '')
        : item.name;
    fileName.textContent = `${displayName}  (${previewIndex + 1}/${previewContents.length})`;
}

function showPreview(content) {
    previewContents = [{ name: 'output', content }];
    previewIndex = 0;
    showPreviewByIndex(0);
}

function clearPreview() {
    const el = document.getElementById('previewContent');
    previewContents = [];
    previewIndex = 0;
    lastConversionResults = null;
    document.getElementById('exportBtn').disabled = true;
    updatePreviewNav();
    el.innerHTML = `
        <div class="empty-state">
            <p class="text-muted" data-i18n="preview_empty">${t('preview_empty')}</p>
        </div>
    `;
}

function copyPreview() {
    if (previewContents.length === 0) {
        showToast(t('err_no_preview'), 'error');
        return;
    }
    const content = previewContents[previewIndex].content;
    navigator.clipboard.writeText(content).then(() => {
        showToast(t('info_copied'), 'success');
    });
}

// ── Log ─────────────────────────────────────────────────────────────────────
function addLog(msg, type = '') {
    const el = document.getElementById('logContent');
    const time = new Date().toLocaleTimeString(currentLang === 'zh' ? 'zh-CN' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
        <span class="log-time">${time}</span>
        <span class="log-msg ${type}">${escapeHtml(msg)}</span>
    `;
    el.appendChild(entry);
    el.scrollTop = el.scrollHeight;
}

function clearLog() {
    document.getElementById('logContent').innerHTML = '';
}

// ── Toast ───────────────────────────────────────────────────────────────────
function showToast(msg, type = '') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(12px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function formatSize(bytes) {
    if (bytes === 0) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    while (bytes >= 1024 && i < units.length - 1) {
        bytes /= 1024;
        i++;
    }
    return `${bytes.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

// ── Init ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const body = document.body;

    body.addEventListener('dragover', (e) => {
        e.preventDefault();
        body.style.opacity = '0.8';
    });

    body.addEventListener('dragleave', () => {
        body.style.opacity = '1';
    });

    body.addEventListener('drop', (e) => {
        e.preventDefault();
        body.style.opacity = '1';
        if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    });

    document.getElementById('urlInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addUrl();
    });

    // Fetch default output directory
    fetch('/api/default-output-dir')
        .then(r => r.json())
        .then(data => {
            document.getElementById('outputDir').value = data.path;
        })
        .catch(() => {
            document.getElementById('outputDir').value = '~/Desktop';
        });

    updateUI();
});
