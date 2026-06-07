#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
修复 player-names.js 中巴西球员的中文翻译
由于特殊字符导致 Edit 工具失败，使用 Python 直接处理文件
"""

import re

# 正确的巴西球员中文译名
BRAZIL_CORRECTIONS = {
    "Lucas Paquetá": "帕奎塔",
    "Bruno Guimarães": "吉马良斯",
    "Casemiro": "卡塞米罗",
    "Fabinho": "法比尼奥",
    "Martinelli": "马丁内利",
    "Luiz Henrique": "路易斯·恩里克",
    "Danilo dos Santos de Oliveira": "达尼洛",
    "Vinicius Junior": "维尼修斯",
    "Neymar": "内马尔",
    "Matheus Cunha": "库尼亚",
    "Raphinha": "拉菲尼亚",
    "Thiago": "蒂亚戈",
    "Endrick": "恩德里克",
    "Rayan": "拉扬"
}

def fix_brazil_players():
    """修复巴西球员的翻译"""
    file_path = "D:/软件/workbuddy工作空间/deliverables/worldcup2026/miniprogram/utils/player-names.js"
    
    # 读取文件
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    corrections = []
    
    # 对每个需要修复的球员
    for en_name, correct_cn in BRAZIL_CORRECTIONS.items():
        # 转义特殊字符用于正则表达式
        en_escaped = re.escape(en_name)
        
        # 匹配模式: "English Name": "Chinese Name",
        pattern = r'"' + en_escaped + r'":\s*"[^"]+",?'
        
        # 查找匹配
        match = re.search(pattern, content)
        if match:
            old_line = match.group(0)
            # 提取当前的中文翻译
            cn_match = re.search(r'":\s*"([^"]+)"', old_line)
            if cn_match:
                current_cn = cn_match.group(1)
                if current_cn != correct_cn:
                    # 构建新行
                    new_line = f'"{en_name}": "{correct_cn}",'
                    # 替换
                    content = content.replace(old_line, new_line)
                    corrections.append({
                        'en': en_name,
                        'old': current_cn,
                        'new': correct_cn
                    })
    
    # 写回文件
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    return corrections

if __name__ == "__main__":
    print("开始修复巴西球员翻译...")
    results = fix_brazil_players()
    
    if results:
        print(f"\n完成了 {len(results)} 处修复：")
        for r in results:
            print(f"  ✓ {r['en']}: {r['old']} → {r['new']}")
    else:
        print("\n未找到需要修复的球员或翻译已正确")
    
    print("\n完成！")
