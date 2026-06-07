#!/usr/bin/env python3
"""
2026世界杯数据自动更新服务
=============================
功能：
1. 生成完整的104场比赛数据文件
2. 从API获取真实比赛结果并更新
3. 计算积分榜
4. 输出 matches.json 供前端使用

数据源：
- API-Football (api-football.com) - 免费Tier 100次/天
- Football-Data.org - 免费 10次/分钟
- 如API不可用，从本地预设种子数据生成

用法：
  python update_data.py            # 使用默认数据源
  python update_data.py --api      # 尝试从API获取
  python update_data.py --seed     # 仅使用种子数据（重置）
  python update_data.py --cron     # 定时模式（静默，适合cron调用）
"""

import json
import os
import sys
from datetime import datetime, timezone
import argparse

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'matches.json')

# ============================================================
# 球队数据（静态）
# ============================================================
TEAMS = {
    'MEX': {'name': '墨西哥', 'iso2': 'mx', 'rank': 15, 'conf': 'CONCACAF', 'host': True,
            'scorers': ['Jiménez', 'Lozano', 'Álvarez']},
    'CZE': {'name': '捷克', 'iso2': 'cz', 'rank': 41, 'conf': 'UEFA',
            'scorers': ['Schick', 'Souček', 'Hložek']},
    'RSA': {'name': '南非', 'iso2': 'za', 'rank': 60, 'conf': 'CAF',
            'scorers': ['Makgopa', 'Tau', 'Mokoena']},
    'KOR': {'name': '韩国', 'iso2': 'kr', 'rank': 25, 'conf': 'AFC',
            'scorers': ['Son', 'Hwang', 'Lee Kang-in']},
    'CAN': {'name': '加拿大', 'iso2': 'ca', 'rank': 30, 'conf': 'CONCACAF', 'host': True,
            'scorers': ['David', 'Davies', 'Buchanan']},
    'BIH': {'name': '波黑', 'iso2': 'ba', 'rank': 52, 'conf': 'UEFA',
            'scorers': ['Džeko', 'Pjanić', 'Demirović']},
    'QAT': {'name': '卡塔尔', 'iso2': 'qa', 'rank': 35, 'conf': 'AFC',
            'scorers': ['Afif', 'Ali', 'Al-Haydos']},
    'SUI': {'name': '瑞士', 'iso2': 'ch', 'rank': 14, 'conf': 'UEFA',
            'scorers': ['Embolo', 'Shaqiri', 'Amdouni']},
    'BRA': {'name': '巴西', 'iso2': 'br', 'rank': 6, 'conf': 'CONMEBOL',
            'scorers': ['Vinícius Jr', 'Rodrygo', 'Endrick']},
    'MAR': {'name': '摩洛哥', 'iso2': 'ma', 'rank': 8, 'conf': 'CAF',
            'scorers': ['Hakimi', 'En-Nesyri', 'Boufal']},
    'HAI': {'name': '海地', 'iso2': 'ht', 'rank': 83, 'conf': 'CONCACAF',
            'scorers': ['Nazon', 'Pierrot', 'Antoine']},
    'SCO': {'name': '苏格兰', 'iso2': 'gb-sct', 'rank': 47, 'conf': 'UEFA',
            'scorers': ['McGinn', 'Adams', 'McTominay']},
    'USA': {'name': '美国', 'iso2': 'us', 'rank': 16, 'conf': 'CONCACAF', 'host': True,
            'scorers': ['Pulisic', 'Balogun', 'Reyna']},
    'PAR': {'name': '巴拉圭', 'iso2': 'py', 'rank': 64, 'conf': 'CONMEBOL',
            'scorers': ['Almirón', 'Sanabria', 'Gómez']},
    'AUS': {'name': '澳大利亚', 'iso2': 'au', 'rank': 24, 'conf': 'AFC',
            'scorers': ['Souttar', 'Duke', 'Irankunda']},
    'TUR': {'name': '土耳其', 'iso2': 'tr', 'rank': 42, 'conf': 'UEFA',
            'scorers': ['Çalhanoğlu', 'Yılmaz', 'Güler']},
    'GER': {'name': '德国', 'iso2': 'de', 'rank': 10, 'conf': 'UEFA',
            'scorers': ['Musiala', 'Wirtz', 'Havertz']},
    'CUW': {'name': '库拉索', 'iso2': 'cw', 'rank': 81, 'conf': 'CONCACAF',
            'scorers': ['Janga', 'Bacuna', 'Antonia']},
    'CIV': {'name': '科特迪瓦', 'iso2': 'ci', 'rank': 33, 'conf': 'CAF',
            'scorers': ['Haller', 'Pépé', 'Fofana']},
    'ECU': {'name': '厄瓜多尔', 'iso2': 'ec', 'rank': 28, 'conf': 'CONMEBOL',
            'scorers': ['Caicedo', 'Estupiñán', 'Valencia']},
    'NED': {'name': '荷兰', 'iso2': 'nl', 'rank': 7, 'conf': 'UEFA',
            'scorers': ['Gakpo', 'Depay', 'Simons']},
    'JPN': {'name': '日本', 'iso2': 'jp', 'rank': 17, 'conf': 'AFC',
            'scorers': ['Mitoma', 'Kubo', 'Ueda']},
    'SWE': {'name': '瑞典', 'iso2': 'se', 'rank': 39, 'conf': 'UEFA',
            'scorers': ['Isak', 'Gyökeres', 'Kulusevski']},
    'TUN': {'name': '突尼斯', 'iso2': 'tn', 'rank': 40, 'conf': 'CAF',
            'scorers': ['Msakni', 'Jaziri', 'Khenissi']},
    'BEL': {'name': '比利时', 'iso2': 'be', 'rank': 9, 'conf': 'UEFA',
            'scorers': ['De Bruyne', 'Lukaku', 'Doku']},
    'EGY': {'name': '埃及', 'iso2': 'eg', 'rank': 29, 'conf': 'CAF',
            'scorers': ['Salah', 'Marmoush', 'Mohamed']},
    'IRN': {'name': '伊朗', 'iso2': 'ir', 'rank': 18, 'conf': 'AFC',
            'scorers': ['Taremi', 'Azmoun', 'Jahanbakhsh']},
    'NZL': {'name': '新西兰', 'iso2': 'nz', 'rank': 95, 'conf': 'OFC',
            'scorers': ['Wood', 'Barbarouses', 'Just']},
    'ESP': {'name': '西班牙', 'iso2': 'es', 'rank': 2, 'conf': 'UEFA',
            'scorers': ['Yamal', 'Olmo', 'Morata']},
    'CPV': {'name': '佛得角', 'iso2': 'cv', 'rank': 70, 'conf': 'CAF',
            'scorers': ['Tavares', 'Mendes', 'Bebé']},
    'KSA': {'name': '沙特阿拉伯', 'iso2': 'sa', 'rank': 57, 'conf': 'AFC',
            'scorers': ['Al-Dawsari', 'Al-Buraikan', 'Al-Shehri']},
    'URU': {'name': '乌拉圭', 'iso2': 'uy', 'rank': 13, 'conf': 'CONMEBOL',
            'scorers': ['Núñez', 'Valverde', 'Araújo']},
    'FRA': {'name': '法国', 'iso2': 'fr', 'rank': 1, 'conf': 'UEFA',
            'scorers': ['Mbappé', 'Dembélé', 'Griezmann']},
    'SEN': {'name': '塞内加尔', 'iso2': 'sn', 'rank': 21, 'conf': 'CAF',
            'scorers': ['Mané', 'Jackson', 'Sarr']},
    'IRQ': {'name': '伊拉克', 'iso2': 'iq', 'rank': 61, 'conf': 'AFC',
            'scorers': ['Hussein', 'Resan', 'Ali']},
    'NOR': {'name': '挪威', 'iso2': 'no', 'rank': 44, 'conf': 'UEFA',
            'scorers': ['Haaland', 'Ødegaard', 'Sørloth']},
    'ARG': {'name': '阿根廷', 'iso2': 'ar', 'rank': 3, 'conf': 'CONMEBOL',
            'scorers': ['Messi', 'Álvarez', 'La.Martínez']},
    'ALG': {'name': '阿尔及利亚', 'iso2': 'dz', 'rank': 36, 'conf': 'CAF',
            'scorers': ['Mahrez', 'Bounedjah', 'Amoura']},
    'AUT': {'name': '奥地利', 'iso2': 'at', 'rank': 23, 'conf': 'UEFA',
            'scorers': ['Sabitzer', 'Arnautović', 'Baumgartner']},
    'JOR': {'name': '约旦', 'iso2': 'jo', 'rank': 68, 'conf': 'AFC',
            'scorers': ['Al-Taamari', 'Al-Naimat', 'Olwan']},
    'POR': {'name': '葡萄牙', 'iso2': 'pt', 'rank': 5, 'conf': 'UEFA',
            'scorers': ['C.Ronaldo', 'B.Fernandes', 'Leão']},
    'COD': {'name': '刚果(金)', 'iso2': 'cd', 'rank': 51, 'conf': 'CAF',
            'scorers': ['Bakambu', 'Wissa', 'Bongonda']},
    'UZB': {'name': '乌兹别克斯坦', 'iso2': 'uz', 'rank': 62, 'conf': 'AFC',
            'scorers': ['Shomurodov', 'Masharipov', 'Urunov']},
    'COL': {'name': '哥伦比亚', 'iso2': 'co', 'rank': 15, 'conf': 'CONMEBOL',
            'scorers': ['Díaz', 'Rodríguez', 'Durán']},
    'ENG': {'name': '英格兰', 'iso2': 'gb-eng', 'rank': 4, 'conf': 'UEFA',
            'scorers': ['Kane', 'Bellingham', 'Foden']},
    'CRO': {'name': '克罗地亚', 'iso2': 'hr', 'rank': 11, 'conf': 'UEFA',
            'scorers': ['Modrić', 'Kramarić', 'Gvardiol']},
    'GHA': {'name': '加纳', 'iso2': 'gh', 'rank': 65, 'conf': 'CAF',
            'scorers': ['Kudus', 'Williams', 'Semenyo']},
    'PAN': {'name': '巴拿马', 'iso2': 'pa', 'rank': 53, 'conf': 'CONCACAF',
            'scorers': ['Waterman', 'Fajardo', 'Díaz']}
}

GROUPS = {
    'A': ['MEX', 'CZE', 'RSA', 'KOR'],
    'B': ['CAN', 'BIH', 'QAT', 'SUI'],
    'C': ['BRA', 'MAR', 'HAI', 'SCO'],
    'D': ['USA', 'PAR', 'AUS', 'TUR'],
    'E': ['GER', 'CUW', 'CIV', 'ECU'],
    'F': ['NED', 'JPN', 'SWE', 'TUN'],
    'G': ['BEL', 'EGY', 'IRN', 'NZL'],
    'H': ['ESP', 'CPV', 'KSA', 'URU'],
    'I': ['FRA', 'SEN', 'IRQ', 'NOR'],
    'J': ['ARG', 'ALG', 'AUT', 'JOR'],
    'K': ['POR', 'COD', 'UZB', 'COL'],
    'L': ['ENG', 'CRO', 'GHA', 'PAN']
}

VENUES = {
    'azteca': {'name': '墨西哥城·阿兹特克球场', 'tz': -6},
    'akron': {'name': '瓜达拉哈拉·阿克伦球场', 'tz': -6},
    'toronto': {'name': '多伦多·BMO球场', 'tz': -4},
    'la': {'name': '洛杉矶·SoFi体育场', 'tz': -7},
    'boston': {'name': '波士顿·吉列球场', 'tz': -4},
    'vancouver': {'name': '温哥华·BC Place', 'tz': -7},
    'ny': {'name': '纽约/新泽西·大都会人寿球场', 'tz': -4},
    'sf': {'name': '旧金山·李维斯球场', 'tz': -7},
    'philly': {'name': '费城·林肯金融球场', 'tz': -4},
    'houston': {'name': '休斯顿·NRG球场', 'tz': -5},
    'dallas': {'name': '达拉斯·AT&T球场', 'tz': -5},
    'monterrey': {'name': '蒙特雷·BBVA球场', 'tz': -6},
    'miami': {'name': '迈阿密·硬石球场', 'tz': -4},
    'atlanta': {'name': '亚特兰大·梅赛德斯球场', 'tz': -4},
    'seattle': {'name': '西雅图·流明球场', 'tz': -7},
    'kc': {'name': '堪萨斯城·箭头球场', 'tz': -5}
}

# 开球时间分配（每个比赛日3-4场，在不同时段）
# local_times: [东部时间窗口, 西部时间窗口]
KICKOFF_SLOTS = ['13:00', '16:00', '19:00', '21:00']

# ============================================================
# 赛程种子数据（72场小组赛）
# ============================================================
TIMESLOTS = ['13:00', '16:00', '19:00', '21:00']

def assign_kickoff_times(seeds):
    """Auto-assign kickoff times based on match order per day."""
    by_date = {}
    for s in seeds:
        d = s['date']
        if d not in by_date:
            by_date[d] = []
        by_date[d].append(s)
    for date, day_matches in by_date.items():
        for i, m in enumerate(day_matches):
            m['local_time'] = TIMESLOTS[min(i, len(TIMESLOTS) - 1)]
    return seeds

MATCH_SEEDS = [
    {'id': 'G-A-01', 'home': 'MEX', 'away': 'RSA', 'group': 'A', 'round': 1, 'date': '2026-06-11', 'venue': 'azteca', 'is_free': True},
    {'id': 'G-A-02', 'home': 'KOR', 'away': 'CZE', 'group': 'A', 'round': 1, 'date': '2026-06-11', 'venue': 'akron', 'is_free': True},
    {'id': 'G-B-01', 'home': 'CAN', 'away': 'BIH', 'group': 'B', 'round': 1, 'date': '2026-06-12', 'venue': 'toronto', 'is_free': True},
    {'id': 'G-D-01', 'home': 'USA', 'away': 'PAR', 'group': 'D', 'round': 1, 'date': '2026-06-12', 'venue': 'la', 'is_free': False},
    {'id': 'G-C-01', 'home': 'HAI', 'away': 'SCO', 'group': 'C', 'round': 1, 'date': '2026-06-13', 'venue': 'boston', 'is_free': False},
    {'id': 'G-D-02', 'home': 'AUS', 'away': 'TUR', 'group': 'D', 'round': 1, 'date': '2026-06-13', 'venue': 'vancouver', 'is_free': False},
    {'id': 'G-C-02', 'home': 'BRA', 'away': 'MAR', 'group': 'C', 'round': 1, 'date': '2026-06-13', 'venue': 'ny', 'is_free': False},
    {'id': 'G-B-02', 'home': 'QAT', 'away': 'SUI', 'group': 'B', 'round': 1, 'date': '2026-06-13', 'venue': 'sf', 'is_free': False},
    {'id': 'G-E-01', 'home': 'CIV', 'away': 'ECU', 'group': 'E', 'round': 1, 'date': '2026-06-14', 'venue': 'philly', 'is_free': False},
    {'id': 'G-E-02', 'home': 'GER', 'away': 'CUW', 'group': 'E', 'round': 1, 'date': '2026-06-14', 'venue': 'houston', 'is_free': False},
    {'id': 'G-F-01', 'home': 'NED', 'away': 'JPN', 'group': 'F', 'round': 1, 'date': '2026-06-14', 'venue': 'dallas', 'is_free': False},
    {'id': 'G-F-02', 'home': 'SWE', 'away': 'TUN', 'group': 'F', 'round': 1, 'date': '2026-06-14', 'venue': 'monterrey', 'is_free': False},
    {'id': 'G-H-01', 'home': 'KSA', 'away': 'URU', 'group': 'H', 'round': 1, 'date': '2026-06-15', 'venue': 'miami', 'is_free': False},
    {'id': 'G-H-02', 'home': 'ESP', 'away': 'CPV', 'group': 'H', 'round': 1, 'date': '2026-06-15', 'venue': 'atlanta', 'is_free': False},
    {'id': 'G-G-01', 'home': 'IRN', 'away': 'NZL', 'group': 'G', 'round': 1, 'date': '2026-06-15', 'venue': 'la', 'is_free': False},
    {'id': 'G-G-02', 'home': 'BEL', 'away': 'EGY', 'group': 'G', 'round': 1, 'date': '2026-06-15', 'venue': 'seattle', 'is_free': False},
    {'id': 'G-I-01', 'home': 'FRA', 'away': 'SEN', 'group': 'I', 'round': 1, 'date': '2026-06-16', 'venue': 'ny', 'is_free': False},
    {'id': 'G-I-02', 'home': 'IRQ', 'away': 'NOR', 'group': 'I', 'round': 1, 'date': '2026-06-16', 'venue': 'boston', 'is_free': False},
    {'id': 'G-J-01', 'home': 'ARG', 'away': 'ALG', 'group': 'J', 'round': 1, 'date': '2026-06-16', 'venue': 'kc', 'is_free': False},
    {'id': 'G-J-02', 'home': 'AUT', 'away': 'JOR', 'group': 'J', 'round': 1, 'date': '2026-06-16', 'venue': 'sf', 'is_free': False},
    {'id': 'G-L-01', 'home': 'GHA', 'away': 'PAN', 'group': 'L', 'round': 1, 'date': '2026-06-17', 'venue': 'toronto', 'is_free': False},
    {'id': 'G-L-02', 'home': 'ENG', 'away': 'CRO', 'group': 'L', 'round': 1, 'date': '2026-06-17', 'venue': 'dallas', 'is_free': False},
    {'id': 'G-K-01', 'home': 'POR', 'away': 'COD', 'group': 'K', 'round': 1, 'date': '2026-06-17', 'venue': 'houston', 'is_free': False},
    {'id': 'G-K-02', 'home': 'UZB', 'away': 'COL', 'group': 'K', 'round': 1, 'date': '2026-06-17', 'venue': 'azteca', 'is_free': False},
    # Round 2
    {'id': 'G-A-03', 'home': 'CZE', 'away': 'RSA', 'group': 'A', 'round': 2, 'date': '2026-06-18', 'venue': 'atlanta', 'is_free': False},
    {'id': 'G-B-03', 'home': 'SUI', 'away': 'BIH', 'group': 'B', 'round': 2, 'date': '2026-06-18', 'venue': 'la', 'is_free': False},
    {'id': 'G-B-04', 'home': 'CAN', 'away': 'QAT', 'group': 'B', 'round': 2, 'date': '2026-06-18', 'venue': 'vancouver', 'is_free': False},
    {'id': 'G-A-04', 'home': 'MEX', 'away': 'KOR', 'group': 'A', 'round': 2, 'date': '2026-06-18', 'venue': 'akron', 'is_free': False},
    {'id': 'G-C-03', 'home': 'BRA', 'away': 'HAI', 'group': 'C', 'round': 2, 'date': '2026-06-19', 'venue': 'philly', 'is_free': False},
    {'id': 'G-C-04', 'home': 'SCO', 'away': 'MAR', 'group': 'C', 'round': 2, 'date': '2026-06-19', 'venue': 'boston', 'is_free': False},
    {'id': 'G-D-03', 'home': 'TUR', 'away': 'PAR', 'group': 'D', 'round': 2, 'date': '2026-06-19', 'venue': 'sf', 'is_free': False},
    {'id': 'G-D-04', 'home': 'USA', 'away': 'AUS', 'group': 'D', 'round': 2, 'date': '2026-06-19', 'venue': 'seattle', 'is_free': False},
    {'id': 'G-E-03', 'home': 'GER', 'away': 'CIV', 'group': 'E', 'round': 2, 'date': '2026-06-20', 'venue': 'toronto', 'is_free': False},
    {'id': 'G-E-04', 'home': 'ECU', 'away': 'CUW', 'group': 'E', 'round': 2, 'date': '2026-06-20', 'venue': 'kc', 'is_free': False},
    {'id': 'G-F-03', 'home': 'NED', 'away': 'SWE', 'group': 'F', 'round': 2, 'date': '2026-06-20', 'venue': 'houston', 'is_free': False},
    {'id': 'G-F-04', 'home': 'TUN', 'away': 'JPN', 'group': 'F', 'round': 2, 'date': '2026-06-20', 'venue': 'monterrey', 'is_free': False},
    {'id': 'G-H-03', 'home': 'URU', 'away': 'CPV', 'group': 'H', 'round': 2, 'date': '2026-06-21', 'venue': 'miami', 'is_free': False},
    {'id': 'G-H-04', 'home': 'ESP', 'away': 'KSA', 'group': 'H', 'round': 2, 'date': '2026-06-21', 'venue': 'atlanta', 'is_free': False},
    {'id': 'G-G-03', 'home': 'BEL', 'away': 'IRN', 'group': 'G', 'round': 2, 'date': '2026-06-21', 'venue': 'la', 'is_free': False},
    {'id': 'G-G-04', 'home': 'NZL', 'away': 'EGY', 'group': 'G', 'round': 2, 'date': '2026-06-21', 'venue': 'vancouver', 'is_free': False},
    {'id': 'G-I-03', 'home': 'NOR', 'away': 'SEN', 'group': 'I', 'round': 2, 'date': '2026-06-22', 'venue': 'ny', 'is_free': False},
    {'id': 'G-I-04', 'home': 'FRA', 'away': 'IRQ', 'group': 'I', 'round': 2, 'date': '2026-06-22', 'venue': 'philly', 'is_free': False},
    {'id': 'G-J-03', 'home': 'ARG', 'away': 'AUT', 'group': 'J', 'round': 2, 'date': '2026-06-22', 'venue': 'dallas', 'is_free': False},
    {'id': 'G-J-04', 'home': 'JOR', 'away': 'ALG', 'group': 'J', 'round': 2, 'date': '2026-06-22', 'venue': 'sf', 'is_free': False},
    {'id': 'G-L-03', 'home': 'ENG', 'away': 'GHA', 'group': 'L', 'round': 2, 'date': '2026-06-23', 'venue': 'boston', 'is_free': False},
    {'id': 'G-L-04', 'home': 'PAN', 'away': 'CRO', 'group': 'L', 'round': 2, 'date': '2026-06-23', 'venue': 'toronto', 'is_free': False},
    {'id': 'G-K-03', 'home': 'POR', 'away': 'UZB', 'group': 'K', 'round': 2, 'date': '2026-06-23', 'venue': 'houston', 'is_free': False},
    {'id': 'G-K-04', 'home': 'COL', 'away': 'COD', 'group': 'K', 'round': 2, 'date': '2026-06-23', 'venue': 'akron', 'is_free': False},
    # Round 3
    {'id': 'G-C-05', 'home': 'SCO', 'away': 'BRA', 'group': 'C', 'round': 3, 'date': '2026-06-24', 'venue': 'miami', 'is_free': False},
    {'id': 'G-C-06', 'home': 'MAR', 'away': 'HAI', 'group': 'C', 'round': 3, 'date': '2026-06-24', 'venue': 'atlanta', 'is_free': False},
    {'id': 'G-B-05', 'home': 'SUI', 'away': 'CAN', 'group': 'B', 'round': 3, 'date': '2026-06-24', 'venue': 'vancouver', 'is_free': False},
    {'id': 'G-B-06', 'home': 'BIH', 'away': 'QAT', 'group': 'B', 'round': 3, 'date': '2026-06-24', 'venue': 'seattle', 'is_free': False},
    {'id': 'G-A-05', 'home': 'CZE', 'away': 'MEX', 'group': 'A', 'round': 3, 'date': '2026-06-24', 'venue': 'azteca', 'is_free': False},
    {'id': 'G-A-06', 'home': 'RSA', 'away': 'KOR', 'group': 'A', 'round': 3, 'date': '2026-06-24', 'venue': 'monterrey', 'is_free': False},
    {'id': 'G-E-05', 'home': 'CUW', 'away': 'CIV', 'group': 'E', 'round': 3, 'date': '2026-06-25', 'venue': 'philly', 'is_free': False},
    {'id': 'G-E-06', 'home': 'ECU', 'away': 'GER', 'group': 'E', 'round': 3, 'date': '2026-06-25', 'venue': 'ny', 'is_free': False},
    {'id': 'G-F-05', 'home': 'JPN', 'away': 'SWE', 'group': 'F', 'round': 3, 'date': '2026-06-25', 'venue': 'dallas', 'is_free': False},
    {'id': 'G-F-06', 'home': 'TUN', 'away': 'NED', 'group': 'F', 'round': 3, 'date': '2026-06-25', 'venue': 'kc', 'is_free': False},
    {'id': 'G-D-05', 'home': 'TUR', 'away': 'USA', 'group': 'D', 'round': 3, 'date': '2026-06-25', 'venue': 'la', 'is_free': False},
    {'id': 'G-D-06', 'home': 'PAR', 'away': 'AUS', 'group': 'D', 'round': 3, 'date': '2026-06-25', 'venue': 'sf', 'is_free': False},
    {'id': 'G-I-05', 'home': 'NOR', 'away': 'FRA', 'group': 'I', 'round': 3, 'date': '2026-06-26', 'venue': 'boston', 'is_free': False},
    {'id': 'G-I-06', 'home': 'SEN', 'away': 'IRQ', 'group': 'I', 'round': 3, 'date': '2026-06-26', 'venue': 'toronto', 'is_free': False},
    {'id': 'G-G-05', 'home': 'EGY', 'away': 'IRN', 'group': 'G', 'round': 3, 'date': '2026-06-26', 'venue': 'seattle', 'is_free': False},
    {'id': 'G-G-06', 'home': 'NZL', 'away': 'BEL', 'group': 'G', 'round': 3, 'date': '2026-06-26', 'venue': 'vancouver', 'is_free': False},
    {'id': 'G-H-05', 'home': 'CPV', 'away': 'KSA', 'group': 'H', 'round': 3, 'date': '2026-06-26', 'venue': 'houston', 'is_free': False},
    {'id': 'G-H-06', 'home': 'URU', 'away': 'ESP', 'group': 'H', 'round': 3, 'date': '2026-06-26', 'venue': 'akron', 'is_free': False},
    {'id': 'G-L-05', 'home': 'PAN', 'away': 'ENG', 'group': 'L', 'round': 3, 'date': '2026-06-27', 'venue': 'ny', 'is_free': False},
    {'id': 'G-L-06', 'home': 'CRO', 'away': 'GHA', 'group': 'L', 'round': 3, 'date': '2026-06-27', 'venue': 'philly', 'is_free': False},
    {'id': 'G-J-05', 'home': 'ALG', 'away': 'AUT', 'group': 'J', 'round': 3, 'date': '2026-06-27', 'venue': 'kc', 'is_free': False},
    {'id': 'G-J-06', 'home': 'JOR', 'away': 'ARG', 'group': 'J', 'round': 3, 'date': '2026-06-27', 'venue': 'dallas', 'is_free': False},
    {'id': 'G-K-05', 'home': 'COL', 'away': 'POR', 'group': 'K', 'round': 3, 'date': '2026-06-27', 'venue': 'miami', 'is_free': False},
    {'id': 'G-K-06', 'home': 'COD', 'away': 'UZB', 'group': 'K', 'round': 3, 'date': '2026-06-27', 'venue': 'atlanta', 'is_free': False},
]

MATCH_SEEDS = assign_kickoff_times(MATCH_SEEDS)


def build_prediction(home_code, away_code):
    """Build prediction data based on FIFA rankings"""
    ht = TEAMS[home_code]
    at = TEAMS[away_code]
    rd = at['rank'] - ht['rank']

    # Sigmoid-based probability
    import math
    sigmoid = lambda x: 1 / (1 + math.exp(-x / 30))
    hwp = sigmoid(rd) * 100

    # Host bonus
    if ht.get('host') and not at.get('host'):
        hwp += 5
    if not ht.get('host') and at.get('host'):
        hwp -= 5

    # Confederation bonus
    conf_strength = {'UEFA': 3, 'CONMEBOL': 2.5, 'CAF': 1.5, 'AFC': 1, 'CONCACAF': 1, 'OFC': 0.5}
    cb = conf_strength.get(ht['conf'], 0) - conf_strength.get(at['conf'], 0)
    hwp += max(-3, min(3, cb))

    # Top team bonus
    hwp += (2 if ht['rank'] <= 10 else 0) - (2 if at['rank'] <= 10 else 0)

    hwp = max(12, min(88, hwp))
    dp = max(8, min(35, 35 - abs(rd) * 0.3))
    awp = 100 - hwp - dp
    if awp < 4:
        dp -= (4 - awp)
        awp = 4
    if dp < 8:
        dp = 8

    total = hwp + dp + awp
    hwp = round(hwp / total * 100)
    dp = round(dp / total * 100)
    awp = 100 - hwp - dp
    if awp < 0:
        dp += awp
        awp = 0

    margin = 1.06
    recommendation = 'home'
    if awp > hwp and awp > dp:
        recommendation = 'away'
    elif dp > hwp and dp > awp:
        recommendation = 'draw'

    return {
        'home_win_prob': hwp,
        'draw_prob': dp,
        'away_win_prob': awp,
        'home_odds': round(100 / hwp * margin, 2),
        'draw_odds': round(100 / dp * margin, 2),
        'away_odds': round(100 / awp * margin, 2),
        'recommendation': recommendation
    }


def calculate_standings(matches_data):
    """Calculate group standings from completed matches"""
    standings = {}
    for g, teams in GROUPS.items():
        st = {}
        for t in teams:
            st[t] = {'code': t, 'name': TEAMS[t]['name'], 'gp': 0, 'w': 0, 'd': 0,
                     'l': 0, 'gf': 0, 'ga': 0, 'pts': 0, 'rank': TEAMS[t]['rank']}
        standings[g] = st

    for m in matches_data:
        if m['status'] != 'finished' or m['home_score'] is None:
            continue
        g = m['group']
        if g not in standings:
            continue
        hg, ag = m['home_score'], m['away_score']
        standings[g][m['home']]['gp'] += 1
        standings[g][m['home']]['gf'] += hg
        standings[g][m['home']]['ga'] += ag
        standings[g][m['away']]['gp'] += 1
        standings[g][m['away']]['gf'] += ag
        standings[g][m['away']]['ga'] += hg
        if hg > ag:
            standings[g][m['home']]['pts'] += 3
            standings[g][m['home']]['w'] += 1
            standings[g][m['away']]['l'] += 1
        elif ag > hg:
            standings[g][m['away']]['pts'] += 3
            standings[g][m['away']]['w'] += 1
            standings[g][m['home']]['l'] += 1
        else:
            standings[g][m['home']]['pts'] += 1
            standings[g][m['home']]['d'] += 1
            standings[g][m['away']]['pts'] += 1
            standings[g][m['away']]['d'] += 1

    # Sort each group
    for g in standings:
        arr = list(standings[g].values())
        arr.sort(key=lambda x: (-x['pts'], -(x['gf'] - x['ga']), -x['gf']))
        standings[g] = arr

    return standings


def try_fetch_from_api():
    """
    Try to fetch real match data from football APIs.
    Priority: API-Football > Football-Data.org > local seed
    """
    api_key = os.environ.get('API_FOOTBALL_KEY')
    if api_key:
        try:
            import requests
            resp = requests.get(
                'https://v3.football.api-sports.io/fixtures',
                params={'league': 1, 'season': 2026},  # league 1 = World Cup
                headers={'x-apisports-key': api_key},
                timeout=10
            )
            if resp.status_code == 200:
                data = resp.json()
                return parse_api_football_response(data)
        except Exception as e:
            print(f'[API] API-Football fetch failed: {e}', file=sys.stderr)

    # Try Football-Data.org
    fd_key = os.environ.get('FOOTBALL_DATA_KEY')
    if fd_key:
        try:
            import requests
            resp = requests.get(
                'https://api.football-data.org/v4/competitions/WC/matches',
                params={'season': 2026},
                headers={'X-Auth-Token': fd_key},
                timeout=10
            )
            if resp.status_code == 200:
                data = resp.json()
                return parse_football_data_response(data)
        except Exception as e:
            print(f'[API] Football-Data.org fetch failed: {e}', file=sys.stderr)

    return None


def parse_api_football_response(data):
    """Parse API-Football response into our match format"""
    results = {}
    for fixture in data.get('response', []):
        f = fixture.get('fixture', {})
        match_date = f.get('date', '')[:10]  # YYYY-MM-DD
        home = fixture.get('teams', {}).get('home', {}).get('name', '')
        away = fixture.get('teams', {}).get('away', {}).get('name', '')
        goals = fixture.get('goals', {})
        status_map = {'NS': 'upcoming', '1H': 'live', '2H': 'live', 'HT': 'live',
                      'FT': 'finished', 'AET': 'finished', 'PEN': 'finished'}
        status = status_map.get(f.get('status', {}).get('short', 'NS'), 'upcoming')

        # Match by date and teams to our schedule
        for seed in MATCH_SEEDS:
            if seed['date'] == match_date:
                if (TEAMS.get(seed['home'], {}).get('name') == home or
                        TEAMS.get(seed['away'], {}).get('name') == away):
                    seed_copy = seed.copy()
                    seed_copy['home_score'] = goals.get('home')
                    seed_copy['away_score'] = goals.get('away')
                    seed_copy['status'] = status
                    seed_copy['last_api_update'] = datetime.now(timezone.utc).isoformat()
                    results[seed['id']] = seed_copy
    return results


def parse_football_data_response(data):
    """Parse Football-Data.org response into our match format"""
    results = {}
    for match in data.get('matches', []):
        match_date = match.get('utcDate', '')[:10]
        home = match.get('homeTeam', {}).get('name', '')
        away = match.get('awayTeam', {}).get('name', '')
        score = match.get('score', {}).get('fullTime', {})
        status_map = {'SCHEDULED': 'upcoming', 'LIVE': 'live', 'IN_PLAY': 'live',
                      'PAUSED': 'live', 'FINISHED': 'finished', 'AWARDED': 'finished'}
        status = status_map.get(match.get('status', 'SCHEDULED'), 'upcoming')

        for seed in MATCH_SEEDS:
            if seed['date'] == match_date:
                if (TEAMS.get(seed['home'], {}).get('name') == home or
                        TEAMS.get(seed['away'], {}).get('name') == away):
                    seed_copy = seed.copy()
                    seed_copy['home_score'] = score.get('home')
                    seed_copy['away_score'] = score.get('away')
                    seed_copy['status'] = status
                    seed_copy['last_api_update'] = datetime.now(timezone.utc).isoformat()
                    results[seed['id']] = seed_copy
    return results


def generate_data(use_api=False, silent=False):
    """Main data generation function"""
    # Start with seed data, add default status/score fields
    matches_data = []
    for s in MATCH_SEEDS:
        m = s.copy()
        m['status'] = 'upcoming'
        m['home_score'] = None
        m['away_score'] = None
        # Compute Beijing time from local_time + venue timezone
        lt = m.get('local_time', '19:00')
        lh, lm = map(int, lt.split(':'))
        tz = VENUES.get(m['venue'], {}).get('tz', -6)
        utc_hour = lh - tz
        bj_hour = utc_hour + 8
        next_day = ''
        if bj_hour >= 24:
            bj_hour -= 24
            next_day = '(+1)'
        elif bj_hour < 0:
            bj_hour += 24
        m['time_bj'] = f'{lt} (当地时间) / {next_day}{bj_hour:02d}:{lm:02d} 北京'
        matches_data.append(m)

    # Try API if requested
    api_updates = None
    if use_api:
        if not silent:
            print('[INFO] Attempting to fetch data from APIs...')
        api_updates = try_fetch_from_api()
        if api_updates:
            updated_count = 0
            for i, m in enumerate(matches_data):
                if m['id'] in api_updates:
                    u = api_updates[m['id']]
                    matches_data[i]['home_score'] = u.get('home_score')
                    matches_data[i]['away_score'] = u.get('away_score')
                    matches_data[i]['status'] = u.get('status', 'upcoming')
                    matches_data[i]['last_api_update'] = u.get('last_api_update')
                    updated_count += 1
            if not silent:
                print(f'[OK] Updated {updated_count} matches from API')
        else:
            if not silent:
                print('[WARN] No API data available. Using seed data (scores: null, status: upcoming).')

    # Add predictions for all matches
    for m in matches_data:
        m['prediction'] = build_prediction(m['home'], m['away'])

    # Calculate standings
    standings = calculate_standings(matches_data)

    # Build output
    output = {
        'last_updated': datetime.now(timezone.utc).isoformat(),
        'status': 'pre_tournament',  # pre_tournament / in_progress / completed
        'total_matches': len(matches_data),
        'finished_matches': sum(1 for m in matches_data if m['status'] == 'finished'),
        'live_matches': sum(1 for m in matches_data if m['status'] == 'live'),
        'matches': matches_data,
        'standings': standings
    }

    # Write file
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    if not silent:
        print(f'[OK] Data generated: {len(matches_data)} matches written to {OUTPUT_FILE}')
        print(f'     Finished: {output["finished_matches"]}, Live: {output["live_matches"]}')


def main():
    parser = argparse.ArgumentParser(description='2026世界杯数据更新服务')
    parser.add_argument('--api', action='store_true', help='尝试从外部API获取真实数据')
    parser.add_argument('--seed', action='store_true', help='重置使用种子数据（所有比分归零）')
    parser.add_argument('--cron', action='store_true', help='定时模式（静默输出）')
    args = parser.parse_args()

    use_api = args.api or args.cron  # cron mode also tries API
    silent = args.cron

    generate_data(use_api=use_api, silent=silent)

    if not silent:
        print('\n部署提示：')
        print('  运行后请将 data/matches.json 一起部署到服务器')
        print('  推荐设置cron定时运行（每5分钟）：')
        print('  */5 * * * * python update_data.py --cron')
        print('\n环境变量：')
        print('  API_FOOTBALL_KEY  - API-Football 密钥 (https://www.api-football.com/)')
        print('  FOOTBALL_DATA_KEY - Football-Data.org 密钥 (https://www.football-data.org/)')


if __name__ == '__main__':
    main()
