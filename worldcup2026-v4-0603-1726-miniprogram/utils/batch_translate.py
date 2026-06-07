#!/usr/bin/env python3
# batch_translate.py - 批量翻译球员姓名
import re

# 常见球员译名映射（根据需要扩展）
translations = {
    # 加纳队
    "Kamal Deen Sulemana": "卡马尔·迪恩·苏莱马纳",
    "Abdul Issahaku": "阿卜杜勒·伊萨哈库",
    "Prince Adu": "普林斯·阿杜",
    "Ime Okon": "伊梅·奥孔",
    "Mbekezeli Mbokazi": "姆贝克泽利·姆博卡齐",
    "Khulumani Ndamane": "克鲁马尼·恩达马内",
    "Tshepang Moremi": "特塞潘·莫雷米",
    # 阿尔及利亚队（部分）
    "Oussama Benbout": "乌萨马·本布特",
    "Melvin Mastil": "梅尔文·马斯蒂尔",
    "Jaouen Hadjam": "雅温·哈贾姆",
    "Rafik Belghali": "拉菲克·贝尔加利",
    # 摩洛哥队（部分）
    "Zinédine Belaïd": "齐内丁·贝莱德",
    "Amine Tougai": "阿明·图盖",
    "Ramiz Zerrouki": "拉米兹·泽鲁基",
    "Fares Chaïbi": "法雷斯·沙伊比",
    # 澳大利亚队
    "Paul Izzo": "保罗·伊佐",
    "Cameron Burgess": "卡梅伦·伯吉斯",
    "Jason Geria": "杰森·格里亚",
    "Jordan Bos": "乔丹·博斯",
    "Alessandro Circati": "亚历山德罗·希尔卡蒂",
    "Lucas Herrington": "卢卡斯·赫林顿",
    "Ajdin Hrustic": "艾金·赫鲁斯蒂奇",
    "Aiden O'Neill": "艾登·奥尼尔",
    "Patrick Yazbek": "帕特里克·亚兹贝克",
    "Alex Robertson": "亚历克斯·罗伯逊",
    "Paul Okon-Engstler": "保罗·奥孔-恩格勒",
    "Nishan Velupillay": "尼山·贝卢皮莱",
    "Nestory Irankunda": "内斯托里·伊兰昆达",
    "Ante Šuto": "安特·舒托",
}

def translate():
    with open('player-names.js', 'r', encoding='utf-8') as f:
        content = f.read()
    
    replaced = 0
    for english, chinese in translations.items():
        old = f'"{english}": "{english}"'
        new = f'"{english}": "{chinese}"'
        if old in content:
            content = content.replace(old, new)
            replaced += 1
    
    with open('player-names.js', 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"成功替换 {replaced} 条译名")

if __name__ == '__main__':
    translate()
