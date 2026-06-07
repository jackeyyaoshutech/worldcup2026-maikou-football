# -*- coding: utf-8 -*-
"""批量翻译 player-names.js 中所有未翻译的球员名称"""
import re

FILE = 'player-names.js'

# 完整的未翻译球员 → 中文译名映射（按球队分组）
TRANSLATIONS = {
    # ===== 新西兰 (NZL) =====
    "Nestory Irankunda": "内斯托里·伊兰昆达",
    "Ante Šuto": "安特·舒托",
    "Michael Woud": "迈克尔·伍德",
    "Alex Paulsen": "亚历克斯·保尔森",
    "Callan Elliot": "卡伦·埃利奥特",
    "Tim Payne": "蒂姆·佩恩",
    "Nando Pijnaker": "南多·派纳克",
    "Finn Surman": "芬·瑟曼",
    "Tyler Bindon": "泰勒·宾登",
    "Callum McCowatt": "卡勒姆·麦科瓦特",
    "Joe Bell": "乔·贝尔",
    "Marko Stamenic": "马尔科·斯塔梅尼奇",
    "Ben Old": "本·奥尔德",
    "Elijah Just": "以利亚·贾斯特",
    "Matthew Garbett": "马修·加贝特",
    "Lachlan Bayliss": "拉克兰·贝利斯",
    "Jesse Randall": "杰西·兰德尔",

    # ===== 瑞士 (SUI) =====
    "Yvon Mvogo": "伊冯·姆沃戈",
    "Marvin Keller": "马文·凯勒",
    "Eray Cömert": "埃雷·乔默特",
    "Miro Muheim": "米罗·穆海姆",
    "Aurele Amenda": "奥雷尔·阿门达",
    "Luca Jaquez": "卢卡·雅凯兹",
    "Michel Aebischer": "米歇尔·埃比舍尔",
    "Djibril Sow": "吉布里尔·索乌",
    "Christian Fassnacht": "克里斯蒂安·法斯纳赫特",
    "Ruben Vargas": "鲁本·瓦尔加斯",
    "Ardon Jasari": "阿尔登·贾萨里",
    "Fabian Rieder": "法比安·里德",
    "Johan Manzambi": "约翰·曼赞比",
    "Dan Ndoye": "丹·恩多耶",
    "Zeki Amdouni": "泽基·阿姆杜尼",

    # ===== 厄瓜多尔 (ECU) =====
    "David Cabezas": "大卫·卡贝萨斯",
    "Moisés Ramírez": "莫伊塞斯·拉米雷斯",
    "Gonzalo Valle": "冈萨洛·巴列",
    "William Pacho": "威廉·帕乔",
    "Jackson Porozo": "杰克逊·波罗索",
    "Piero Hincapié": "皮耶罗·因卡皮耶",
    "José Hurtado": "何塞·乌尔塔多",
    "Joel Ordoñez": "霍埃尔·奥尔多涅斯",
    "Yaimar Medina": "亚马尔·梅迪纳",
    "Pedro Vite": "佩德罗·维特",
    "Ray Paez": "雷·帕埃斯",
    "Denil Castillo": "德尼尔·卡斯蒂略",
    "Gonzalo Plata": "冈萨洛·普拉塔",
    "John Yeboah": "约翰·叶博阿",
    "John Mercado": "约翰·梅尔卡多",
    "Anthony Valencia": "安东尼·巴伦西亚",
    "Alan Minda": "艾伦·明达",
    "Jeremy": "杰雷米",
    "Bryan Ramírez": "布莱恩·拉米雷斯",
    "Elias Legendre Quiñonez": "埃利亚斯·勒让德·基尼奥内斯",

    # ===== 瑞典 (SWE) =====
    "Viktor Johansson": "维克托·约翰松",
    "Jacob Widell Zetterström": "雅各布·维德尔·泽特斯特伦",
    "Eric Smith": "埃里克·史密斯",
    "Emil Holm": "埃米尔·霍尔姆",
    "Daniel Svensson": "丹尼尔·斯文松",
    "Gustaf Lagerbielke": "古斯塔夫·拉格比尔克",
    "Isak Hien": "伊萨克·希恩",
    "Elliot Stroud": "埃利奥特·斯特劳德",
    "Yasin Ayari": "亚辛·阿亚里",
    "Besfort Zeneli": "贝斯福特·泽内利",
    "Taha Ali": "塔哈·阿里",
    "Lucas Bergvall": "卢卡斯·伯格瓦尔",
    "Benjamin Nygren": "本杰明·恩格伦",
    "Alexander Bernhardsson": "亚历山大·伯纳德松",
    "Anthony Elanga": "安东尼·埃兰加",

    # ===== 捷克 (CZE) =====
    "Matej Kovar": "马捷·科瓦日",
    "Lukáš Horníček": "卢卡什·霍尔尼切克",
    "David Zima": "大卫·齐马",
    "David Jurásek": "大卫·尤拉塞克",
    "Robin Hranac": "罗宾·赫拉纳茨",
    "Michal Sadílek": "米哈尔·萨迪莱克",
    "Lukáš Provod": "卢卡什·普罗沃德",
    "Pavel Šulc": "帕维尔·舒尔茨",
    "Lukáš Červ": "卢卡什·切尔夫",
    "Denis Višinský": "丹尼斯·维申斯基",
    "Alexandr Sojka": "亚历山大·索伊卡",
    "Hugo Sochůrek": "雨果·索丘雷克",
    "Adam Hložek": "亚当·赫洛热克",
    "Mojmír Chytil": "莫伊米尔·希蒂尔",
    "Luka Vušković": "卢卡·武什科维奇",

    # ===== 突尼斯 (TUN) - 修正错误译名 + 翻译未翻译 =====
    "Omar Rekik": "奥马尔·雷基克",
    "Yassine Chikhaoui": "亚辛·希卡维",
    "Montassar Talbi": "蒙塔萨尔·塔尔比",
    "Moutaz Neffati": "穆塔兹·内法提",
    "Mohamed Amine Ben Hamida": "穆罕默德·阿明·本·哈米达",
    "Adem Arous": "阿德姆·阿鲁斯",
    "Ismaël Gharbi": "伊斯梅尔·加尔比",
    "Hannibal Mejbri": "汉尼拔·梅吉布里",
    "Elias Achouri": "埃利亚斯·舒里",
    "Hadj Mahmoud": "哈吉·马哈茂德",
    "Hazem Mastouri": "哈泽姆·马斯图里",
    "Rayan Elloumi": "拉扬·埃卢米",

    # ===== 土耳其 (TUR) - 未翻译条目 =====
    "Altay Bayındır": "阿尔泰·巴因德尔",
    "Muhammed Şengezer": "穆罕默德·申格泽尔",
    "Ozan Kabak": "厄赞·卡巴克",
    "Merih Demiral": "梅里赫·德米拉尔",
    "Mustafa Eskihellaç": "穆斯塔法·埃斯基耶拉奇",
    "Samet Akaydın": "萨梅特·阿卡伊丁",
    "Evren Eren Elmalı": "埃夫伦·埃尔恩·埃尔马勒",
    "Orkun Kökçü": "奥尔昆·克克屈",
    "Kaan Ayhan": "坎·阿伊汉",
    "Arda Guler": "阿尔达·居莱尔",
    "Oguz Aydin": "奥古兹·艾登",
    "Baris Yilmaz": "巴里斯·伊尔马兹",
    "Deniz Gul": "德尼兹·居尔",
    "Kenan Yıldız": "凯南·耶尔德兹",

    # ===== 塞内加尔 (SEN) =====
    "Yehvann Diouf": "耶万·迪乌夫",
    "Mory Diaw": "莫里·迪奥",
    "Antoine Mendy": "安托万·门迪",
    "Nobel Mendy": "诺贝尔·门迪",
    "Mamadou Sarr": "马马杜·萨尔",
    "El Hadji Malick Diouf": "埃尔·哈吉·马利克·迪乌夫",
    "Pathé Ciss": "帕泰·西斯",
    "Pape Sarr": "帕佩·萨尔",
    "Habib Diarra": "哈比卜·迪亚拉",
    "Lamine Camara": "拉明·卡马拉",
    "Iliman Ndiaye": "伊利曼·恩迪亚耶",
    "Boulaye Dia": "布拉耶·迪亚",
    "Nicolas Jackson": "尼古拉斯·杰克逊",
    "Cheikh Ahmadou Dieng": "谢赫·阿马杜·迪昂",
    "Mamadou Diakhon": "马马杜·迪亚洪",
    "Assane Diao": "阿萨内·迪奥",
    "Ibrahim M'Baye": "易卜拉欣·姆巴耶",

    # ===== 比利时 (BEL) =====
    "Senne Lammens": "森内·拉门斯",
    "Mike Penders": "迈克·彭德斯",
    "Arthur Theate": "阿图尔·泰特",
    "Koni De Winter": "科尼·德温特",
    "Zeno Debast": "泽诺·德巴斯特",
    "Nathan Ngoy": "纳坦·恩戈伊",
    "Joaquin Seys": "华金·赛斯",
    "Dodi Lukebakio": "多迪·吕克巴基奥",
    "Alexis Saelemaekers": "亚历克西斯·萨勒马克尔斯",
    "Hans Vanaken": "汉斯·范阿肯",
    "Nicolas Raskin": "尼古拉斯·拉斯金",
    "Jeremy Doku": "杰雷米·多库",
    "Amadou Onana": "阿马杜·奥纳纳",
    "Diego Moreira": "迭戈·莫雷拉",
    "Matias Fernandez-Pardo": "马蒂亚斯·费尔南德斯-帕尔多",

    # ===== 摩洛哥 (MAR) =====
    "Yassine Bounou": "亚辛·布努",
    "Ahmed Reda Tagnaouti": "艾哈迈德·雷达·塔格纳乌蒂",
    "Anass Salah-Eddine": "阿纳斯·萨拉赫-埃丁",
    "Chadi Riad": "查迪·里亚德",
    "Redouane Halhal": "勒杜安·哈尔哈尔",
    "Zakaria El Ouahdi": "扎卡里亚·埃尔·瓦赫迪",
    "Youssef Belammari": "优素福·贝拉马里",
    "Ismael Saibari": "伊斯梅尔·赛巴里",
    "Neil El Aynaoui": "尼尔·埃尔·艾纳乌伊",
    "Chemsdine Talbi": "切姆斯丁·塔尔比",
    "Ayyoub Bouaddi": "阿尤布·布阿迪",
    "Samir El Mourabet": "萨米尔·埃尔·穆拉贝特",
    "Abdessamad Ezzalzouli": "阿布德萨马德·埃扎尔佐利",
    "Ayoube Amaimouni-Echghouyab": "阿尤布·阿迈穆尼-埃什古亚布",

    # ===== 奥地利 (AUT) =====
    "Patrick Pentz": "帕特里克·彭茨",
    "Florian Wiegele": "弗洛里安·维格勒",
    "Marco Friedl": "马可·弗里德尔",
    "Philipp Lienhart": "菲利普·林哈特",
    "Michael Svoboda": "米夏埃尔·斯沃博达",
    "Alexander Prass": "亚历山大·普拉斯",
    "David Affengruber": "大卫·阿芬格鲁贝尔",
    "Marcel Sabitzer": "马塞尔·萨比策",
    "Xaver Schlager": "克萨韦尔·施拉格尔",
    "Romano Schmid": "罗马诺·施密德",
    "Christoph Baumgartner": "克里斯托弗·鲍姆加特纳",
    "Nicolas  Seiwald": "尼古拉斯·赛瓦尔德",
    "Patrick Wimmer": "帕特里克·维默",

    # ===== 德国 (GER) - 剩余未翻译 =====
    "Carney Chukwuemeka": "卡尼·楚克乌梅卡",
    "Paul Wanner": "保罗·万纳",

    # ===== 哥伦比亚 (COL) =====
    "David Ospina": "大卫·奥斯皮纳",
    "Deiver Machado": "德伊韦尔·马查多",
    "Daniel Muñoz": "丹尼尔·穆尼奥斯",
    "Jhon Lucumí": "洪·卢库米",
    "Willer Ditta": "威勒·迪塔",
    "Luis Díaz": "路易斯·迪亚斯",
    "Jorge Carrascal": "豪ge·卡拉斯卡尔",
    "Kevin Castaño": "凯文·卡斯塔诺",
    "Juan Quintero": "胡安·金特罗",
    "Jaminton Campaz": "哈明顿·坎帕斯",
    "Richard Rios": "理查德·里奥斯",
    "Juan Portilla": "胡安·波蒂利亚",
    "Gustavo Puerta": "古斯塔沃·普埃尔塔",
    "Carlos Andrés Gómez": "卡洛斯·安德烈斯·戈麦斯",

    # ===== 埃及 (EGY) =====
    "Mohamed Alaa": "穆罕默德·阿拉",
    "Ahmed Shobeir": "艾哈迈德·谢比尔",
    "Mohamed Abdelmonem": "穆罕默德·阿卜杜勒莫内姆",
    "Rami Rabia": "拉米·拉比亚",
    "Hossam Abdelmaguid": "侯赛姆·阿卜杜勒马吉德",
    "Emam Ashour": "伊玛姆·阿舒尔",
    "Mohanad Lashin": "穆罕纳德·拉欣",
    "Marwan Attia": "马尔万·阿蒂亚",
    "Mahmoud Saber": "马哈茂德·萨贝尔",
    "Ibrahim Adel": "易卜拉欣·阿德尔",
    "Hamza Abdelkarim": "哈姆扎·阿卜杜勒卡里姆",

    # ===== 加拿大 (CAN) =====
    "Dayne St. Clair": "戴恩·圣克莱尔",
    "Owen Goodman": "欧文·古德曼",
    "Derek Cornelius": "德里克·科尼利厄斯",
    "Alistair Johnston": "阿里斯泰尔·约翰斯顿",
    "Moise Bombito": "莫伊斯·邦比托",
    "Luc De Fougerolles": "吕克·德·富热罗勒",
    "Tajon Buchanan": "塔詹·布坎南",
    "Marcelo Flores": "马塞洛·弗洛雷斯",
    "Nathan-Dylan Saliba": "内森-迪伦·萨利巴",
    "Ismael Kone": "伊斯梅尔·科内",
    "Ali Ahmed": "阿里·艾哈迈德",
    "Niko Sigur": "尼科·西格尔",
    "Jacob Shaffelburg": "雅各布·沙费尔伯格",
    "Tani Oluwaseyi": "塔尼·奥卢瓦塞伊",
    "Promise Akinpelu": "普罗米斯·阿金佩卢",

    # ===== 海地 (HAI) =====
    "Johny Placide": "约尼·普拉西德",
    "Ricardo Adé": "里卡多·阿德",
    "Duke LaCroix": "杜克·拉克鲁瓦",
    "Keeto Thermoncy": "基托·塞尔莫西",
    "Wilguens Paugain": "威尔根斯·保盖恩",
    "Danley Jean Jacques": "丹利·让-雅克",
    "Dominique Simon": "多米尼克·西蒙",
    "Carl Sainté": "卡尔·圣特",
    "Wilson Isidor": "威尔逊·伊西多尔",
    "Lenny Joseph": "伦尼·约瑟夫",
    "Louicius Don Deedson": "路易修斯·唐·迪德松",
    "Josué Casimir": "若苏埃·卡西米尔",
    "Ruben Providence": "鲁本·普罗维登斯",

    # ===== 伊朗 (IRN) =====
    "Payam Niazmand": "帕亚姆·尼亚兹曼德",
    "Alireza Beiranvand": "阿里雷扎·贝兰万德",
    "Shoja Khalilzadeh": "舒贾·哈利勒扎德",
    "Saleh Hardani": "萨利赫·哈尔达尼",
    "Ariya Yousefi": "阿利亚·尤塞菲",
    "Aref Aghasi": "阿雷夫·阿加西",
    "Mehdi Hashemnejad": "迈赫迪·哈舍姆内贾德",
    "Kasra Taheri": "卡斯拉·塔赫里",

    # ===== 波黑 (BIH) =====
    "Martin Zlomislić": "马丁·兹洛姆利希奇",
    "Nikola Vasilj": "尼古拉·瓦西利",
    "Stjepan Radeljić": "斯特耶潘·拉德利契奇",
    "Amar Dedić": "阿马尔·德迪奇",
    "Tarik Muharemović": "塔里克·穆哈雷莫维奇",
    "Nidal Čelik": "尼达尔·切利克",
    "Ivan Bašić": "伊万·巴西奇",
    "Benjamin Tahirovic": "本雅明·塔希罗维奇",

    # ===== 巴拿马 (PAN) =====
    "Ermin Mahmic": "埃尔明·马赫米奇",
    "Amar Memić": "阿马尔·梅米奇",
    "Haris Tabaković": "哈里斯·塔巴科维奇",
    "Samed Bazdar": "萨梅德·巴兹达尔",
    "Esmir Bajraktarevic": "埃斯米尔·巴伊拉克塔雷维奇",
    "Kerim Alajbegović": "凯里姆·阿拉伊别戈维奇",

    # ===== 巴拉圭 (PAR) - 未翻译 =====
    "Orlando Mosquera": "奥兰多·莫斯科拉",
    "Cesar Samudio": "塞萨尔·萨缪迪奥",
    "Jiovany Ramos": "焦瓦尼·拉莫斯",
    "José Cordoba": "何塞·科尔doba",
    "Michael Murillo": "迈克尔·穆里略",
    "Edgardo Fariña": "埃德加多·法里尼亚",
    "Jorge Gutiérrez": "豪ge·古铁雷斯",
    "Aníbal Godoy": "阿尼巴尔·戈多伊",
    "Alberto Quintero": "阿尔贝托·金特罗",
    "Carlos Harvey": "卡洛斯·哈维",
    "Christian Martinez": "克里斯蒂安·马丁内斯",
    "Azarias Londoño": "阿萨里亚斯·隆多尼奥",
    "Sidny Lopes Cabral": "西德尼·洛佩斯·卡布拉尔",
    "Wagner Pina": "瓦格纳·皮纳",
    "Kelvin Pires": "凯尔文·皮雷斯",
    "Laros Duarte": "拉罗斯·杜阿尔特",
    "Yannick Semedo": "扬尼克·塞梅多",
    "Telmo Arcanjo": "特尔莫·阿尔坎茹",
    "Jamiro Monteiro": "贾米罗·蒙特罗",
    "João Paulo": "若昂·保罗",
    "Nuno Da Costa": "努诺·达·科斯塔",
    "Dailon Rocha Livramento": "戴隆·罗沙·利夫拉门托",

    # ===== 民主刚果 (COD) =====
    "Lionel Mpasi": "利昂内尔·姆帕西",
    "Matthieu Epolo": "马蒂厄·埃波洛",
    "Joris Kayembe": "约里斯·卡延贝",
    "Dylan Batubinsika": "迪伦·巴图宾斯卡",
    "Steve Kapuadi": "史蒂夫·卡普阿迪",
    "Aaron Tshibola": "阿龙·奇博拉",
    "Charles Pickel": "查尔斯·皮克尔",
    "Noah Sadiki": "诺亚·萨迪基",
    "Ngal'ayel Mukau": "恩加莱尔·穆考",
    "Simon Banza": "西蒙·班扎",
    "Nathanael Mbuku": "纳撒尼尔·姆布库",
    "Meschack Elia": "梅沙克·埃利亚",
    "Brian Cipenga": "布莱恩·西彭加",
    "Fiston Mayele": "菲斯顿·马耶莱",

    # ===== 科特迪瓦 (CIV) =====
    "Alban Lafont": "阿尔班·拉丰",
    "Mohamed Kone": "穆罕默德·科内",
    "Emmanuel Agbadou": "埃马纽埃尔·阿格巴杜",
    "Odilon Kossounou": "奥迪隆·科苏努",
    "Clement Akpa": "克莱门特·阿克帕",
    "Ousmane Diomande": "乌斯曼·迪奥曼德",
    "Jean Michaël Seri": "让·米夏埃尔·塞里",
    "Amad Diallo": "阿马德·迪亚洛",
    "Parfait Guiagon": "帕尔费·圭亚贡",
    "Christ Ravynel Inao Oulaï": "克里斯特·拉夫内尔·伊瑙·乌莱",
    "Simon Adingra": "西蒙·阿丁格拉",
    "Oumar Diakite": "乌马尔·迪亚基特",
    "Bazoumana Touré": "巴祖马纳·图雷",
    "Yan Diomandé": "扬·迪奥芒德",

    # ===== 伊拉克 (IRQ) / 约旦 (JOR) 等 =====
    "Mahmoud Abunada": "马哈茂德·阿布纳达",
    "Shehab Mamdouh Ellethy": "谢哈布·马姆杜赫·埃莱希",
    "Homam Ahmed": "霍马姆·艾哈迈德",
    "Lucas Mendes": "卢卡斯·门德斯",

    # ===== 卡塔尔 (QAT) =====
    "Sultan Al Brake": "苏丹·阿尔-布雷克",
    "Al Hashmi Al Hussain": "阿尔-哈希米·阿尔-侯赛因",
    "Ayoub Al-Oui": "阿尤卜·阿尔-乌伊",
    "Jassem Gaber Abdulsallam": "贾西姆·贾比尔·阿卜杜勒萨拉姆",
    "Mohamed Khaled Gouda": "穆罕默德·哈立德·古达",
    "Khalid Ali Sabah": "哈利德·阿里·萨巴赫",

    # ===== 约旦 (JOR) =====
    "Edmílson": "埃德米尔森",
    "Abdallah Al Fakhouri": "阿卜杜拉·法库里",
    "Mohammad Abu Hasheesh": "穆罕默德·阿布·哈谢什",
    "Mohannad Abu Taha": "莫汉纳德·阿布·塔哈",
    "Yousef Abu Al Jazar": "优素福·阿布·贾扎尔",
    "Noor Al Rawabdeh": "努尔·拉瓦卜德",
    "Ibrahim Saadeh": "易卜拉欣·萨德",
    "Ibrahim Sabra": "易卜拉欣·萨布拉",
    "Ahmed Basil": "艾哈迈德·巴西尔",
    "Kumel Al Rekabe": "库梅尔·雷卡贝",

    # ===== 乌兹别克斯坦 (UZB) =====
    "Rebin Sulaka": "雷宾·苏拉卡",
    "Zaid Tahseen": "扎伊德·塔赫辛",
    "Manaf Younis": "马纳夫·尤尼斯",
    "Akam Hashem": "阿卡姆·哈希姆",
    "Ahmed Maknazi": "艾哈迈德·马克纳齐",
    "Aimar Sher": "艾马尔·谢尔",
    "Ibrahim Bayesh": "易卜拉欣·巴耶什",
    "Zidane Iqbal": "齐达内·伊克巴尔",
    "Zaid Ismail": "扎伊德·伊斯梅尔",
    "Ali Al-Hamadi": "阿里·阿尔-哈马迪",
    "Marko Farji": "马尔科·法尔吉",
    "Ali Jassim El-Aibi": "阿里·贾西姆·埃拉伊比",
    "Mohanad Ali": "莫汉纳德·阿里",
    "Hasan Abdulkareem": "哈桑·阿卜杜勒卡里姆",

    # ===== 阿富汗 (AFG) / 其他 =====
    "Abduvakhid Nematov": "阿卜杜瓦希德·涅马托夫",

    # ===== 乌兹别克斯坦 UZB 续 =====
    "Utkir Yusupov": "乌特基尔·尤苏波夫",
    "Farrukh Sayfiyev": "法鲁赫·赛菲耶夫",
    "Khodjiakbar Alijonov": "霍季阿克巴尔·阿里忠诺夫",
    "Sherzod Nasrullayev": "谢尔佐德·纳斯鲁拉耶夫",
    "Mukhammadkodir Khamraliev": "穆罕默德科迪尔·哈姆拉利耶夫",
    "Umarali Rahmonaliyev": "乌马拉利·拉赫莫纳利耶夫",
    "Azizjon Ganiev": "阿济兹容·加尼耶夫",
    "Odiljon Hamrobekov": "奥迪尔琼·哈姆罗别科夫",
    "Ibrokhim Ibrokhimov": "伊布鲁希姆·伊布鲁希莫夫",
    "Igor Sergeev": "伊戈尔·谢尔盖耶夫",
    "Alisher Odilov": "阿利舍尔·奥迪洛夫",

    # ===== 荷兰 (NED) =====
    "Bart Verbruggen": "巴尔特·费布鲁亨",
    "Robin Roefs": "罗宾·鲁夫斯",
    "Guus Til": "聚斯·蒂尔",
    "Brian Brobbey": "布莱恩·布罗比",

    # ===== 挪威 (NOR) =====
    "Egil Selvik": "埃吉尔·塞尔维克",
    "Sander Tangvik": "桑德·坦维克",
    "Leo Østigård": "莱奥·厄斯蒂高",
    "Henrik Falchener": "亨里克·法尔谢纳",
    "Sondre Langås": "宋德朗·朗格斯",
    "Fredrik André Björkan": "弗雷德里克·安德烈·比约尔坎",
    "David Wolfe": "戴维·沃尔夫",
    "Patrick Berg": "帕特里克·贝格",
    "Fredrik Aursnes": "弗雷德里克·奥尔斯内斯",
    "Kristian Thorstvedt": "克里斯蒂安·托尔斯泰特",
    "Thelo Aasgaard": "特洛·奥斯高",
    "Antonio Nusa": "安东尼奥·努萨",
    "Oscar Bobb": "奥斯卡·博布",
    "Andreas Schjelderup": "安德烈亚斯·谢尔德鲁普",

    # ===== 苏格兰 (SCO) =====
    "Craig Gordon": "Craig Gordon",
    "Liam Kelly": "Liam Kelly",
    "Jack Hendry": "Jack Hendry",
    "Anthony Ralston": "Anthony Ralston",
    "John Souttar": "John Souttar",
    "Scott McKenna": "Scott McKenna",
    "Aaron Hickey": "Aaron Hickey",
    "Nathan Patterson": "Nathan Patterson",
    "Lewis Ferguson": "Lewis Ferguson",
    "John McGinn": "John McGinn",
    "Billy Gilmour": "Billy Gilmour",
    "Ben Doak": "Ben Doak",
    "Findlay Curtis": "Findlay Curtis",
    "Lyndon Dykes": "Lyndon Dykes",
    "Lawrence Shankland": "Lawrence Shankland",

    # ===== 库拉索 (CUW) =====
    "Eloy Room": "埃洛伊·鲁姆",
    "Tyrick Bodak": "蒂里克·博达克",
    "Riechedly Bazoer": "里歇德利·巴佐尔",
    "Juriën Gaari": "于里恩·加里",
    "Shurandy Sambo": "舒兰迪·桑博",
    "Ar'jany Martha": "阿尔贾尼·玛莎",
    "Livano Comenencia": "利瓦诺·科梅嫩西亚",
    "Deveron Fonville": "德韦龙·方维尔",
    "Tyrese Noslin": "泰雷斯·诺斯林",
    "Kevin Felida": "凯文·费利达",
    "Tahith Chong": "塔希思·钟",
    "Sontje Hansen": "森特耶·汉森",
    "Jearl Margaritha": "杰尔·马格里塔",
    "Jeremy Antonisse": "杰雷米·安东尼斯",
    "Brandley Kuwas": "布兰德利·库瓦斯",
}

def main():
    with open(FILE, 'r', encoding='utf-8') as f:
        content = f.read()

    count = 0
    for eng, cn in TRANSLATIONS.items():
        old = f'"{eng}": "{eng}"'
        new = f'"{eng}": "{cn}"'
        if old in content:
            content = content.replace(old, new)
            count += 1
        else:
            # 可能已经有中文译名或格式不同，跳过
            pass

    with open(FILE, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f'成功翻译 {count} 条')
    
    # 统计剩余未翻译
    entries = re.findall(r'"([^"]+)": "([^"]+)"', content)
    translated = sum(1 for _, v in entries if re.search(r'[\u4e00-\u9fff]', v))
    total = len(entries)
    print(f'总计: {total}, 已翻译: {translated} ({translated/total*100:.1f}%), 未翻译: {total-translated}')

if __name__ == '__main__':
    main()
