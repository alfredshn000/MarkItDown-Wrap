"""Core conversion logic wrapping the markitdown library."""

import os
import logging
from pathlib import Path
from typing import Optional
from dataclasses import dataclass

from markitdown import MarkItDown

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {
    '.pdf', '.pptx', '.docx', '.xlsx', '.xls',
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff',
    '.wav', '.mp3', '.m4a', '.ogg', '.flac',
    '.html', '.htm', '.csv', '.json', '.xml',
    '.zip', '.epub', '.md', '.txt', '.text',
    '.ipynb', '.msg', '.rss', '.atom', '.jsonl'
}


@dataclass
class ConversionResult:
    success: bool
    output_path: Optional[str] = None
    content: Optional[str] = None
    error: Optional[str] = None
    input_name: str = ""


class MarkItDownWrapper:
    def __init__(self):
        self.converter = MarkItDown()

    def convert_file(self, file_path: str, output_dir: Optional[str] = None,
                     custom_name: Optional[str] = None, save: bool = False) -> ConversionResult:
        """Convert a local file to Markdown.

        Args:
            file_path: Path to the input file.
            output_dir: Directory to save output (only used if save=True).
            custom_name: Custom output filename (only used if save=True).
            save: If True, save the converted file to disk. If False, only return content.
        """
        try:
            path = Path(file_path)
            if not path.exists():
                return ConversionResult(success=False, error=f"File not found: {file_path}", input_name=path.name)

            if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                return ConversionResult(
                    success=False,
                    error=f"Unsupported file type: {path.suffix}\nSupported: {', '.join(sorted(SUPPORTED_EXTENSIONS))}",
                    input_name=path.name
                )

            result = self.converter.convert(str(path))
            md_content = result.text_content

            out_path = None
            if save and output_dir:
                if custom_name:
                    out_name = custom_name if custom_name.endswith('.md') else f"{custom_name}.md"
                else:
                    out_name = f"{path.stem}.md"

                os.makedirs(output_dir, exist_ok=True)
                out_path = os.path.join(output_dir, out_name)

                counter = 1
                while os.path.exists(out_path):
                    base = path.stem if not custom_name else custom_name
                    out_path = os.path.join(output_dir, f"{base}_{counter}.md")
                    counter += 1

                with open(out_path, 'w', encoding='utf-8') as f:
                    f.write(md_content)

                logger.info(f"Converted: {path.name} -> {out_path}")
            else:
                logger.info(f"Converted: {path.name} (preview only)")

            return ConversionResult(success=True, output_path=out_path, content=md_content, input_name=path.name)

        except Exception as e:
            logger.error(f"Conversion failed for {file_path}: {e}")
            return ConversionResult(success=False, error=str(e), input_name=Path(file_path).name)

    def convert_url(self, url: str, output_dir: Optional[str] = None,
                    custom_name: Optional[str] = None, save: bool = False) -> ConversionResult:
        """Convert a URL (e.g., YouTube) to Markdown.

        Args:
            url: The URL to convert.
            output_dir: Directory to save output (only used if save=True).
            custom_name: Custom output filename (only used if save=True).
            save: If True, save the converted file to disk. If False, only return content.
        """
        try:
            result = self.converter.convert(url)
            md_content = result.text_content

            out_path = None
            if save and output_dir:
                if custom_name:
                    out_name = custom_name if custom_name.endswith('.md') else f"{custom_name}.md"
                else:
                    from urllib.parse import urlparse
                    parsed = urlparse(url)
                    slug = parsed.path.strip('/').replace('/', '_') or parsed.netloc.replace('.', '_')
                    out_name = f"{slug}.md"

                os.makedirs(output_dir, exist_ok=True)
                out_path = os.path.join(output_dir, out_name)

                counter = 1
                while os.path.exists(out_path):
                    base = custom_name or slug
                    out_path = os.path.join(output_dir, f"{base}_{counter}.md")
                    counter += 1

                with open(out_path, 'w', encoding='utf-8') as f:
                    f.write(md_content)

                logger.info(f"Converted URL: {url} -> {out_path}")
            else:
                logger.info(f"Converted URL: {url[:60]} (preview only)")

            return ConversionResult(success=True, output_path=out_path, content=md_content, input_name=url)

        except Exception as e:
            logger.error(f"URL conversion failed for {url}: {e}")
            return ConversionResult(success=False, error=str(e), input_name=url)

    def save_content(self, content: str, output_dir: str, base_name: str) -> ConversionResult:
        """Save content to a file on disk.

        Args:
            content: The markdown content to save.
            output_dir: Directory to save the file.
            base_name: Base filename without extension.
        """
        try:
            os.makedirs(output_dir, exist_ok=True)
            out_name = f"{base_name}.md"
            out_path = os.path.join(output_dir, out_name)

            counter = 1
            while os.path.exists(out_path):
                out_path = os.path.join(output_dir, f"{base_name}_{counter}.md")
                counter += 1

            with open(out_path, 'w', encoding='utf-8') as f:
                f.write(content)

            logger.info(f"Saved: {out_path}")
            return ConversionResult(success=True, output_path=out_path, content=content)

        except Exception as e:
            logger.error(f"Save failed: {e}")
            return ConversionResult(success=False, error=str(e))

    def get_supported_extensions(self) -> list:
        return sorted(SUPPORTED_EXTENSIONS)
