#!/usr/bin/env python3
# count_translations.py - 统计翻译进度
import re

with open('player-names.js', 'r', encoding='utf-8') as f:
    content = f.read()

entries = re.findall(r'"([^"]+)": "([^"]+)"', content)
total = len(entries)
translated = sum(1 for _, v in entries if re.search(r'[\u4e00-\u9fff]', v))
untranslated = total - translated

print(f"总条目数: {total}")
print(f"已翻译: {translated} ({translated/total*100:.1f}%)")
print(f"未翻译: {untranslated} ({untranslated/total*100:.1f}%)")

# 列出前20个未翻译的条目
print("\n前20个未翻译条目:")
count = 0
for k, v in entries:
    if not re.search(r'[\u4e00-\u9fff]', v):
        print(f'  "{k}": "{v}"')
        count += 1
        if count >= 20:
            break
