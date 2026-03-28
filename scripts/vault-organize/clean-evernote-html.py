#!/usr/bin/env python3
"""
Clean Evernote HTML artifacts from converted markdown files.
Strips remaining HTML tags, fixes escaped characters, normalizes whitespace.
"""

import re
import sys
import os
import html

def clean_evernote_md(content: str) -> str:
    """Clean a single markdown file's content."""

    # Split frontmatter and body
    parts = content.split('---', 2)
    if len(parts) >= 3:
        frontmatter = parts[0] + '---' + parts[1] + '---'
        body = parts[2]
    else:
        frontmatter = ''
        body = content

    # 1. Remove div tags with Evernote classes
    body = re.sub(r'<div[^>]*class="(?:para|list-bullet-todo-container|list-content|list-bullet-todo|checkbox-status-todo|checkbox)"[^>]*>\s*', '', body)
    body = re.sub(r'<div[^>]*contenteditable="[^"]*"[^>]*>\s*', '', body)
    body = re.sub(r'<div[^>]*style="[^"]*"[^>]*>\s*', '', body)
    body = re.sub(r'<div[^>]*draggable="[^"]*"[^>]*>\s*', '', body)
    body = re.sub(r'<div[^>]*>\s*', '', body)
    body = re.sub(r'</div>\s*', '\n', body)

    # 2. Remove span tags (keep content)
    body = re.sub(r'<span[^>]*>\s*', '', body)
    body = re.sub(r'</span>\s*', '', body)

    # 3. Convert <br> and <br/> to newlines
    body = re.sub(r'<br\s*/?>', '\n', body)

    # 4. Convert <a href="...">text</a> to [text](url) or just text
    def fix_link(m):
        attrs = m.group(1)
        text = m.group(2).strip()
        href_match = re.search(r'href="([^"]*)"', attrs)
        if href_match:
            url = href_match.group(1)
            if url.startswith('mailto:'):
                return text
            if text == url or not text:
                return url
            return f'[{text}]({url})'
        return text
    body = re.sub(r'<a\s+([^>]*)>(.*?)</a>', fix_link, body, flags=re.DOTALL)

    # 5. Remove remaining HTML tags (img with src kept as reference)
    def fix_img(m):
        attrs = m.group(1)
        src_match = re.search(r'src="([^"]*)"', attrs)
        if src_match:
            src = src_match.group(1)
            if src.startswith('data:'):
                return ''  # Remove base64 embedded images
            return f'![]({src})'
        return ''
    body = re.sub(r'<img\s+([^>]*)/?>', fix_img, body)

    # 6. Remove any remaining HTML tags
    body = re.sub(r'</?(?:p|ul|ol|li|table|tr|td|th|thead|tbody|hr|h[1-6]|blockquote|pre|code|em|strong|b|i|u|s|sub|sup|dl|dt|dd|figure|figcaption|section|article|header|footer|nav|main|aside|details|summary|mark|small|del|ins|cite|abbr|time|var|samp|kbd|wbr|ruby|rt|rp|bdo|bdi|meter|progress|output|dialog|template|slot|picture|source|track|video|audio|canvas|map|area|svg|path|symbol|use|defs|g|rect|circle|ellipse|line|polyline|polygon|text|tspan|image|pattern|mask|clipPath|linearGradient|radialGradient|stop|animate|set|animateTransform|animateMotion|title|desc|metadata|switch|foreignObject|link|style|script|noscript|iframe|embed|object|param|form|input|textarea|button|select|option|optgroup|label|fieldset|legend|datalist|output|option|colgroup|col|caption)(?:\s[^>]*)?\s*/?>', '', body)

    # 7. Fix HTML entities
    body = html.unescape(body)
    # Fix double-escaped entities
    body = body.replace('&amp;', '&')
    body = body.replace('&lt;', '<')
    body = body.replace('&gt;', '>')
    body = body.replace('&nbsp;', ' ')
    body = body.replace('&apos;', "'")
    body = body.replace('&quot;', '"')

    # 8. Fix escaped characters from pandoc
    body = re.sub(r'\\([#|>*_~`\[\](){}+\-!.])', r'\1', body)
    # But preserve \\n (actual backslash-n) if present

    # 9. Remove standalone backslashes (Evernote empty paragraph artifacts)
    body = re.sub(r'^\\\s*$', '', body, flags=re.MULTILINE)

    # 10. Normalize whitespace
    # Remove more than 2 consecutive blank lines
    body = re.sub(r'\n{4,}', '\n\n\n', body)
    # Remove trailing whitespace on each line
    body = re.sub(r'[ \t]+$', '', body, flags=re.MULTILINE)
    # Remove leading/trailing whitespace from body
    body = body.strip()

    # 11. Fix markdown headers that have unnecessary bold
    # # **Title** → # Title
    body = re.sub(r'^(#{1,6})\s*\*\*(.+?)\*\*\s*$', r'\1 \2', body, flags=re.MULTILINE)

    return frontmatter + '\n\n' + body + '\n'


def process_file(filepath: str) -> bool:
    """Process a single file. Returns True if changes were made."""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            original = f.read()
    except Exception as e:
        print(f"ERROR reading {filepath}: {e}", file=sys.stderr)
        return False

    cleaned = clean_evernote_md(original)

    if cleaned != original:
        try:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(cleaned)
            return True
        except Exception as e:
            print(f"ERROR writing {filepath}: {e}", file=sys.stderr)
            return False
    return False


def main():
    if len(sys.argv) < 2:
        print("Usage: clean-evernote-html.py <file1.md> [file2.md ...]")
        print("       clean-evernote-html.py --dir <directory>")
        sys.exit(1)

    files = []
    if sys.argv[1] == '--dir':
        directory = sys.argv[2]
        for f in os.listdir(directory):
            if f.endswith('.md'):
                filepath = os.path.join(directory, f)
                # Only process evernote-converted files
                try:
                    with open(filepath, 'r', encoding='utf-8') as fh:
                        head = fh.read(500)
                        if 'source: evernote' in head:
                            files.append(filepath)
                except:
                    pass
    else:
        files = sys.argv[1:]

    changed = 0
    total = len(files)
    for filepath in files:
        if process_file(filepath):
            changed += 1
            print(f"CLEANED: {os.path.basename(filepath)}")

    print(f"\nDone: {changed}/{total} files cleaned")


if __name__ == '__main__':
    main()
