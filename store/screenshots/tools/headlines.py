"""Headline copy for the Play Store screenshots.

Each entry is (eyebrow, headline). A word wrapped in *asterisks* is painted in
the brand lime, so a headline gets one accent without a second markup language.
The six screens are always in the same order:

    1 map      saved automatically
    2 history  every spot, one swipe away
    3 calendar your parking, day by day
    4 stats    see where you park most
    5 vehicles one app, every car
    6 welcome  no accounts, no tracking
"""

COPY = {
    "en-US": [
        ("Auto save", "Park. Walk away. *It’s saved.*"),
        ("History", "Every spot, one swipe away."),
        ("Calendar", "Your parking, *day by day.*"),
        ("Statistics", "See where you park most."),
        ("Vehicles", "One app, *every car.*"),
        ("Welcome", "No accounts. *No tracking.*"),
    ],
    "en-GB": [
        ("Auto save", "Park. Walk away. *It’s saved.*"),
        ("History", "Every space, one swipe away."),
        ("Calendar", "Your parking, *day by day.*"),
        ("Statistics", "See where you park most."),
        ("Vehicles", "One app, *every car.*"),
        ("Welcome", "No accounts. *No tracking.*"),
    ],
    "es": [
        ("Guardado automático", "Aparca. Camina. *Está guardado.*"),
        ("Historial", "Cada plaza, *a un gesto.*"),
        ("Calendario", "Tu aparcamiento, *día a día.*"),
        ("Estadísticas", "Descubre dónde *aparcas más.*"),
        ("Vehículos", "Una app, *todos tus coches.*"),
        ("Bienvenida", "Sin cuentas. *Sin rastreo.*"),
    ],
    "es-419": [
        ("Guardado automático", "Estaciona. Camina. *Está guardado.*"),
        ("Historial", "Cada lugar, *a un gesto.*"),
        ("Calendario", "Tu estacionamiento, *día a día.*"),
        ("Estadísticas", "Descubre dónde *estacionas más.*"),
        ("Vehículos", "Una app, *todos tus carros.*"),
        ("Bienvenida", "Sin cuentas. *Sin rastreo.*"),
    ],
    "de": [
        ("Automatisch speichern", "Parken. Weggehen. *Gespeichert.*"),
        ("Verlauf", "Jeder Parkplatz, *eine Wischbewegung.*"),
        ("Kalender", "Dein Parken, *Tag für Tag.*"),
        ("Statistik", "Sieh, wo du am *meisten parkst.*"),
        ("Fahrzeuge", "Eine App, *alle Autos.*"),
        ("Willkommen", "Keine Konten. *Kein Tracking.*"),
    ],
    "fr": [
        ("Sauvegarde auto", "Garez. Partez. *C’est enregistré.*"),
        ("Historique", "Chaque place, *à un geste.*"),
        ("Calendrier", "Votre stationnement, *jour après jour.*"),
        ("Statistiques", "Voyez où vous *vous garez le plus.*"),
        ("Véhicules", "Une app, *toutes vos voitures.*"),
        ("Bienvenue", "Sans compte. *Sans suivi.*"),
    ],
    "it": [
        ("Salvataggio auto", "Parcheggia. Vai. *È salvato.*"),
        ("Cronologia", "Ogni posto, *uno swipe.*"),
        ("Calendario", "Il tuo parcheggio, *giorno per giorno.*"),
        ("Statistiche", "Scopri dove *parcheggi di più.*"),
        ("Veicoli", "Un’app, *tutte le auto.*"),
        ("Benvenuto", "Nessun account. *Nessun tracciamento.*"),
    ],
    "ja": [
        ("自動保存", "駐車して、歩き出す。*保存は自動。*"),
        ("履歴", "すべての駐車場所を、*スワイプひとつで。*"),
        ("カレンダー", "駐車履歴を、*日ごとに。*"),
        ("統計", "よく停める場所が*わかる。*"),
        ("車両", "1つのアプリで、*すべての車を。*"),
        ("はじめに", "アカウント不要。*追跡なし。*"),
    ],
    "ko": [
        ("자동 저장", "주차하고, 걸어가세요. *자동 저장.*"),
        ("기록", "모든 주차 위치를 *한 번의 스와이프로.*"),
        ("캘린더", "주차 기록을 *날짜별로.*"),
        ("통계", "가장 자주 주차하는 곳을 *확인하세요.*"),
        ("차량", "하나의 앱으로 *모든 차를.*"),
        ("시작하기", "계정도, *추적도 없습니다.*"),
    ],
    "ru": [
        ("Автосохранение", "Припарковались. Ушли. *Сохранено.*"),
        ("История", "Каждое место — *одним свайпом.*"),
        ("Календарь", "Ваши парковки *по дням.*"),
        ("Статистика", "Смотрите, где вы *паркуетесь чаще.*"),
        ("Автомобили", "Одно приложение — *все машины.*"),
        ("Знакомство", "Без аккаунтов. *Без слежки.*"),
    ],
    "zh": [
        ("自动保存", "停车，走开，*已保存。*"),
        ("历史", "每次停车，*轻轻一滑。*"),
        ("日历", "停车记录，*按天查看。*"),
        ("统计", "看看你最常*停在哪里。*"),
        ("车辆", "一个应用，*管理所有车辆。*"),
        ("欢迎", "无需账户，*不做追踪。*"),
    ],
}

# Headline size per locale; CJK needs a little less to keep two lines.
HEADLINE_SIZE = {
    "en-US": 64,
    "en-GB": 64,
    "es": 60,
    "es-419": 58,
    "de": 56,
    "fr": 56,
    "it": 58,
    "ja": 58,
    "ko": 56,
    "ru": 56,
    "zh": 60,
}

# Font family per locale: the CJK families carry the right glyph shapes.
FONT = {
    "ja": "Noto Sans CJK JP",
    "ko": "Noto Sans CJK KR",
    "zh": "Noto Sans CJK SC",
}
DEFAULT_FONT = "Noto Sans"

SCREEN_ORDER = ["01-map", "02-history", "03-calendar", "04-stats", "05-vehicles", "06-onboarding"]
