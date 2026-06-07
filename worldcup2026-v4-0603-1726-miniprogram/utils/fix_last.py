# -*- coding: utf-8 -*-
with open('player-names.js', 'r', encoding='utf-8') as f:
    content = f.read()

# last remaining English-value entries -> Chinese
replacements = [
    ('"George Hirst": "George Hirst"', '"George Hirst": "\u4e54\u6cbb\u00b7\u8d6b\u65af\u7279"'),
    ('"Trevor Doornbusch": "Trevor Doornbusch"', '"Trevor Doornbusch": "\u7279\u96f7\u5c14\u00b7\u6753\u6069\u5e03\u65af"'),
    ('"Roshon van Eijma": "Roshon van Eijma"', '"Roshon van Eijma": "\u7f97\u4ec1\u00b7\u8303\u00b7\u827e\u739b"'),
    ('"Joshua Brenet": "Joshua Brenet"', '"Joshua Brenet": "\u4e54\u5e0c\u00b7\u5e03\u96f7\u5185\u7279"'),
    ('"Armando Obispo": "Armando Obispo"', '"Armando Obispo": "\u963f\u66fc\u591a\u00b7\u5965\u6bd4\u65af\u6ce2"'),
    ("'Sheral Floranus': 'Sheral Floranus'", "'Sheral Floranus': '\u8c22\u62c9\u5c14\u00b7\u5f17\u62c9\u7eb3\u52aa\u65af'"),
]

count = 0
for old, new in replacements:
    if old in content:
        content = content.replace(old, new)
        count += 1

with open('player-names.js', 'w', encoding='utf-8') as f:
    f.write(content)
print(str(count) + ' fixed')
