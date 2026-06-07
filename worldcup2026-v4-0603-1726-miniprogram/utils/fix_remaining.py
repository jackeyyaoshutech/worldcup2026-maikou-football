#!/usr/bin/env python3
# fix_remaining_teams.py - 批量修复剩余球队的球员中文译名
# 用法: python fix_remaining_teams.py

import re

# 新增正确翻译映射表（基于新浪/搜狐/腾讯体育的数据）
NEW_TRANSLATIONS = {
    # ===== 南非剩余（第349-356行）=====
    "Thalente Mbatha": "塔伦特·姆巴塔",
    "Kamogelo Sebelebele": "卡莫盖洛·塞贝莱贝莱",
    "Lyle Foster": "莱尔·福斯特",
    "Oswin Appollis": "奥斯温·阿波利斯",
    "Iqraam Rayners": "伊克拉姆·雷纳斯",
    "Evidence Makgopa": "埃维登斯·马科普",
    "Relebohile Mofokeng": "雷莱博希莱·莫福肯",
    "Tshepang Moremi": "特谢庞·莫雷米",

    # ===== 西班牙（已在前面修复，这里是确认）=====
    # 已在前面修复

    # ===== 克罗地亚 =====
    "Dominik Livaković": "利瓦科维奇",
    "Ivica Ivušić": "伊武希奇",
    "Nediljko Labrović": "拉布罗维奇",
    "Josip Juranović": "尤拉诺维奇",
    "Duje Ćaleta-Car": "查莱塔-卡",
    "Josip Šutalo": "舒塔洛",
    "Marin Pongračić": "蓬格拉契奇",
    "Borna Sosa": "索萨",
    "Joško Gvardiol": "格瓦迪奥尔",
    "Martin Erlić": "埃利奇",
    "Borna Barišić": "巴里希奇",
    "Luka Modrić": "莫德里奇",
    "Mateo Kovačić": "科瓦契奇",
    "Marcelo Brozović": "布罗佐维奇",
    "Mario Pašalić": "帕萨利奇",
    "Nikola Vlašić": "弗拉希奇",
    "Lovro Maior": "马英特尔",
    "Luka Sučić": "苏契奇",
    "Nikola Moro": "莫罗",
    "Andrej Kramarić": "克拉马里奇",
    "Ante Budimir": "布迪米尔",
    "Bruno Petković": "佩特科维奇",
    "Marko Pjaca": "皮亚察",
    "Mislav Oršić": "奥尔希奇",

    # ===== 比利时 =====
    "Thibaut Courtois": "库尔图瓦",
    "Simon Mignolet": "米尼奥莱",
    "Matz Sels": "塞尔斯",
    "Jan Vertonghen": "费尔通亨",
    "Toby Alderweireld": "阿尔德韦雷尔德",
    "Thomas Meunier": "默尼耶",
    "Timoothy Castagne": "卡斯塔涅",
    "Jason Denayer": "德纳伊尔",
    "Dedryck Boyata": "博亚塔",
    "Wout Faes": "法斯",
    "Arthur Theate": "特阿特",
    "Youri Tielemans": "蒂莱曼斯",
    "Kevin De Bruyne": "德布劳内",
    "Axel Witsel": "维特塞尔",
    "Hans Vanaken": "范纳肯",
    "Dennis Praet": "普拉埃",
    "Leander Dendoncker": "登东克尔",
    "Charles De Ketelaere": "德凯泰莱尔",
    "Jeremy Doku": "多库",
    "Leandro Trossard": "特罗萨德",
    "Romelu Lukaku": "卢卡库",
    "Loïs Openda": "奥彭达",
    "Kasper Dolberg": "多尔贝里",
    "Michy Batshuayi": "巴舒阿伊",
}

def fix_translations(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    replaced = 0
    for key, value in NEW_TRANSLATIONS.items():
        # 查找 "key": "任意值" 的模式并替换值
        pattern = r'("' + re.escape(key) + r'"\s*:\s*")[^"]+(")'
        replacement = r'\1' + value + r'\2'
        new_content = re.sub(pattern, replacement, content)
        if new_content != content:
            replaced += 1
        content = new_content

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f"替换了 {replaced} 条翻译")

if __name__ == '__main__':
    fix_translations('player-names.js')
