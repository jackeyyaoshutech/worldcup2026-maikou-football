#!/usr/bin/env python3
# fix_croatia.py - 修复克罗地亚球员译名
import re

def fix():
    with open('player-names.js', 'r', encoding='utf-8') as f:
        content = f.read()

    fixes = [
        ('"Duje \u0106aleta-Car": "[^"]+"', '"Duje \u0106aleta-Car": "\u675c\u8036\u00b7\u67e5\u83b1\u585e\u5361\u5c14"'),
        ('"Martin Pongra\u010di\u0107": "[^"]+"', '"Martin Pongra\u010di\u0107": "\u9a6c\u6797\u00b7\u84ec\u683c\u62c9\u5947"'),
        ('"Josip Stani\u0161i\u0107": "[^"]+"', '"Josip Stani\u0161i\u0107": "\u7ea6\u897f\u666e\u00b7\u8212\u585e\u6d1b"'),
        ('"Jo\u0161ko Gvardiol": "[^"]+"', '"Jo\u0161ko Gvardiol": "\u7ea6\u4ec\u79d1\u00b7\u683c\u74e1\u8fea\u5965\u723e"'),
        ('"Martin Erli\u0107": "[^"]+"', '"Martin Erli\u0107": "\u9a6c\u4e01\u00b7\u57c3\u5229\u5947"'),
        ('"Luka Modri\u0107": "[^"]+"', '"Luka Modri\u0107": "\u5362\u5361\u00b7\u83ab\u5fb7\u91cc\u5947"'),
        ('"Mateo Kova\u010di\u0107": "[^"]+"', '"Mateo Kova\u010di\u0107": "\u9a6c\u7279\u5965\u00b7\u79d1\u74e1\u5947"'),
        ('"Mario Pa\u0161ali\u0107": "[^"]+"', '"Mario Pa\u0161ali\u0107": "\u9a6c\u91cc\u5967\u00b7\u5e15\u8428\u5947"'),
        ('"Nikola Vla\u0161i\u0107": "[^"]+"', '"Nikola Vla\u0161i\u0107": "\u5c3\u0161\u79d1\u62c7\u00b7\u5f17\u62c9\u5947"'),
        ('"Ivan Peri\u0161i\u0107": "[^"]+"', '"Ivan Peri\u0161i\u0107": "\u4f0a\u4e07\u00b7\u4f69\u91cc\u897f\u5947"'),
    ]

    replaced = 0
    for pattern, replacement in fixes:
        new_content = re.sub(pattern, replacement, content)
        if new_content != content:
            replaced += 1
            content = new_content

    with open('player-names.js', 'w', encoding='utf-8') as f:
        f.write(content)

    with open('C:/Users/HUAWEI/Desktop/fix_log.txt', 'w', encoding='utf-8') as f:
        f.write(f'Replaced {replaced} entries\n')

if __name__ == '__main__':
    fix()
