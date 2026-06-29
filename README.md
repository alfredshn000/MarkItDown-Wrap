# MarkItDown Web GUI

基于 [Microsoft MarkItDown](https://github.com/microsoft/markitdown) 的 Web 界面封装，支持多种文档格式转换为 Markdown，提供预览与导出功能。

## 功能特点

- **多格式支持**：PDF、Word (.docx)、PowerPoint (.pptx)、Excel (.xlsx/.xls)、图片、HTML、CSV、JSON、XML、ZIP 等
- **URL 转换**：支持直接粘贴网页链接进行转换，多个链接用空格或逗号分隔
- **批量处理**：可同时添加多个文件和链接，一键批量转换
- **实时预览**：转换后在浏览器内直接预览 Markdown 内容，支持多文件前后翻页
- **按需导出**：预览确认后再导出到指定目录，避免生成无用文件
- **中英文切换**：界面支持中文/英文双语
- **Apple 风格设计**：简洁现代的 UI，响应式布局

## 快速开始

### 环境要求

- Python 3.10+
- macOS / Linux / Windows

### 安装与运行

```bash
# 克隆仓库
git clone https://github.com/alfredshn000/MarkItDown-Wrap.git
cd MarkItDown-Wrap

# 首次运行（自动创建虚拟环境并安装依赖）
./run.sh
```

浏览器会自动打开 `http://localhost:5678`。

### 手动安装

```bash
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python3 app.py
```

## 使用方式

1. **添加文件**：点击「选取文件」或「选取文件夹」，也可直接拖放文件到页面
2. **添加链接**：在链接输入框粘贴 URL，支持空格/逗号分隔多个
3. **转换**：点击蓝色「转换」按钮，预览区显示 Markdown 内容
4. **浏览**：多文件时使用预览区的左右箭头翻页
5. **导出**：确认内容后点击红色「导出」按钮，文件保存到指定目录

## 项目结构

```
MarkItdown/
├── app.py                  # Flask 后端
├── markitdown_wrapper.py   # MarkItDown 封装
├── requirements.txt        # Python 依赖
├── setup.sh                # 初始化脚本
├── run.sh                  # 启动脚本
├── static/
│   ├── style.css           # 样式
│   └── app.js              # 前端逻辑
└── templates/
    └── index.html          # 页面模板
```

## 致谢

本项目基于 [Microsoft MarkItDown](https://github.com/microsoft/markitdown) 构建，感谢微软开源的优秀文档转换工具。

## 注意事项

- 音频转录功能需要安装 `ffmpeg`（`brew install ffmpeg` 或 `apt install ffmpeg`）
- 大文件转换可能需要较长时间，请耐心等待
- 导出目录默认为桌面，可通过「更改」按钮选择其他位置
- 部分格式（如加密 PDF）可能转换失败，日志区会显示具体错误

## License

MIT
