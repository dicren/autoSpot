"""City data for the Play Store screenshots.

One entry per screenshot locale: the time zone the emulator runs in, the two
vehicles the user supposedly owns, and six places they park at. Street names and
localities are written in the locale's language and script, because the card and
the history show them verbatim.

Coordinates are real, so the map tiles behind each screenshot are the city the
listing is written for.
"""

CITIES = {
    "en-US": {
        "timezone": "America/New_York",
        "vehicles": [
            ("My car", "Toyota Corolla", "F4:8C:50:11:2A:01"),
            ("City car", "VW Golf", "F4:8C:50:11:2A:02"),
        ],
        "places": [
            {"lat": 40.72330, "lon": -74.00210, "street": "Broadway 112", "locality": "New York"},
            {"lat": 40.73000, "lon": -74.00270, "street": "Bleecker Street 45", "locality": "New York"},
            {"lat": 40.74100, "lon": -74.00400, "street": "West 23rd Street 150", "locality": "New York"},
            {"lat": 40.75490, "lon": -73.98400, "street": "West 42nd Street 88", "locality": "New York"},
            {"lat": 40.71270, "lon": -74.00600, "street": "Fulton Street 120", "locality": "New York"},
            {"lat": 40.68920, "lon": -73.99000, "street": "Atlantic Avenue 300", "locality": "Brooklyn"},
        ],
    },
    "en-GB": {
        "timezone": "Europe/London",
        "vehicles": [
            ("My car", "Ford Fiesta", "F4:8C:50:11:2B:01"),
            ("City car", "Mini Cooper", "F4:8C:50:11:2B:02"),
        ],
        "places": [
            {"lat": 51.51340, "lon": -0.13630, "street": "Great Marlborough Street 24", "locality": "London"},
            {"lat": 51.51940, "lon": -0.12700, "street": "Marchmont Street 62", "locality": "London"},
            {"lat": 51.49950, "lon": -0.12450, "street": "Lambeth Palace Road 10", "locality": "London"},
            {"lat": 51.53080, "lon": -0.12370, "street": "King's Cross Road 90", "locality": "London"},
            {"lat": 51.54160, "lon": -0.14640, "street": "Camden High Street 210", "locality": "London"},
            {"lat": 51.49700, "lon": -0.17600, "street": "Kensington High Street 88", "locality": "London"},
        ],
    },
    "es": {
        "timezone": "Europe/Madrid",
        "vehicles": [
            ("Mi coche", "Seat León", "F4:8C:50:11:2C:01"),
            ("Coche de ciudad", "Fiat 500", "F4:8C:50:11:2C:02"),
        ],
        "places": [
            {"lat": 40.41680, "lon": -3.70380, "street": "Calle Mayor 28", "locality": "Madrid"},
            {"lat": 40.42530, "lon": -3.70630, "street": "Calle de Bailén 12", "locality": "Madrid"},
            {"lat": 40.41550, "lon": -3.69800, "street": "Calle de Atocha 45", "locality": "Madrid"},
            {"lat": 40.43000, "lon": -3.69800, "street": "Calle de Alcalá 120", "locality": "Madrid"},
            {"lat": 40.40500, "lon": -3.69200, "street": "Paseo del Prado 22", "locality": "Madrid"},
            {"lat": 40.42000, "lon": -3.68500, "street": "Calle de Goya 60", "locality": "Madrid"},
        ],
    },
    "es-419": {
        "timezone": "America/Mexico_City",
        "vehicles": [
            ("Mi carro", "Nissan Versa", "F4:8C:50:11:2D:01"),
            ("Carro de ciudad", "Chevrolet Aveo", "F4:8C:50:11:2D:02"),
        ],
        "places": [
            {"lat": 19.43260, "lon": -99.13320, "street": "Avenida Juárez 60", "locality": "Ciudad de México"},
            {"lat": 19.42600, "lon": -99.16600, "street": "Avenida Álvaro Obregón 120", "locality": "Ciudad de México"},
            {"lat": 19.41900, "lon": -99.16200, "street": "Calle de Durango 180", "locality": "Ciudad de México"},
            {"lat": 19.40400, "lon": -99.16900, "street": "Avenida Insurgentes Sur 400", "locality": "Ciudad de México"},
            {"lat": 19.43700, "lon": -99.14200, "street": "Avenida Hidalgo 45", "locality": "Ciudad de México"},
            {"lat": 19.41100, "lon": -99.17300, "street": "Avenida Sonora 90", "locality": "Ciudad de México"},
        ],
    },
    "de": {
        "timezone": "Europe/Berlin",
        "vehicles": [
            ("Mein Auto", "VW Golf", "F4:8C:50:11:2E:01"),
            ("Zweitwagen", "Opel Corsa", "F4:8C:50:11:2E:02"),
        ],
        "places": [
            {"lat": 52.52000, "lon": 13.40500, "street": "Alexanderplatz 5", "locality": "Berlin"},
            {"lat": 52.50100, "lon": 13.42000, "street": "Oranienstraße 40", "locality": "Berlin"},
            {"lat": 52.53000, "lon": 13.38700, "street": "Invalidenstraße 120", "locality": "Berlin"},
            {"lat": 52.50900, "lon": 13.43000, "street": "Holzmarktstraße 25", "locality": "Berlin"},
            {"lat": 52.49300, "lon": 13.37800, "street": "Mehringdamm 55", "locality": "Berlin"},
            {"lat": 52.52700, "lon": 13.34200, "street": "Turmstraße 30", "locality": "Berlin"},
        ],
    },
    "fr": {
        "timezone": "Europe/Paris",
        "vehicles": [
            ("Ma voiture", "Renault Clio", "F4:8C:50:11:2F:01"),
            ("Voiture de ville", "Peugeot 208", "F4:8C:50:11:2F:02"),
        ],
        "places": [
            {"lat": 48.86000, "lon": 2.35200, "street": "Rue de Rivoli 99", "locality": "Paris"},
            {"lat": 48.85300, "lon": 2.34990, "street": "Boulevard Saint-Germain 120", "locality": "Paris"},
            {"lat": 48.86600, "lon": 2.34400, "street": "Rue de Turbigo 45", "locality": "Paris"},
            {"lat": 48.87200, "lon": 2.33100, "street": "Boulevard Haussmann 60", "locality": "Paris"},
            {"lat": 48.84500, "lon": 2.34700, "street": "Rue Mouffetard 80", "locality": "Paris"},
            {"lat": 48.85600, "lon": 2.29800, "street": "Avenue de Suffren 30", "locality": "Paris"},
        ],
    },
    "it": {
        "timezone": "Europe/Rome",
        "vehicles": [
            ("La mia auto", "Fiat Panda", "F4:8C:50:11:30:01"),
            ("Auto cittadina", "Lancia Ypsilon", "F4:8C:50:11:30:02"),
        ],
        "places": [
            {"lat": 41.89900, "lon": 12.47300, "street": "Via del Corso 180", "locality": "Roma"},
            {"lat": 41.89600, "lon": 12.48200, "street": "Via Nazionale 90", "locality": "Roma"},
            {"lat": 41.91000, "lon": 12.47600, "street": "Via Cola di Rienzo 200", "locality": "Roma"},
            {"lat": 41.88900, "lon": 12.49200, "street": "Via Labicana 40", "locality": "Roma"},
            {"lat": 41.87700, "lon": 12.48000, "street": "Via Ostiense 120", "locality": "Roma"},
            {"lat": 41.91800, "lon": 12.49500, "street": "Viale Liegi 45", "locality": "Roma"},
        ],
    },
    "ja": {
        "timezone": "Asia/Tokyo",
        "vehicles": [
            ("私の車", "トヨタ プリウス", "F4:8C:50:11:31:01"),
            ("街の車", "ホンダ N-BOX", "F4:8C:50:11:31:02"),
        ],
        "places": [
            {"lat": 35.68120, "lon": 139.76710, "street": "丸の内1丁目", "locality": "千代田区"},
            {"lat": 35.65950, "lon": 139.70050, "street": "渋谷2丁目", "locality": "渋谷区"},
            {"lat": 35.69380, "lon": 139.70340, "street": "新宿3丁目", "locality": "新宿区"},
            {"lat": 35.67170, "lon": 139.76500, "street": "銀座4丁目", "locality": "中央区"},
            {"lat": 35.71400, "lon": 139.79600, "street": "浅草1丁目", "locality": "台東区"},
            {"lat": 35.64800, "lon": 139.71000, "street": "恵比寿1丁目", "locality": "渋谷区"},
        ],
    },
    "ko": {
        "timezone": "Asia/Seoul",
        "vehicles": [
            ("내 차", "현대 아반떼", "F4:8C:50:11:32:01"),
            ("도시 차", "기아 모닝", "F4:8C:50:11:32:02"),
        ],
        "places": [
            {"lat": 37.56650, "lon": 126.97800, "street": "세종대로 110", "locality": "서울"},
            {"lat": 37.56360, "lon": 126.98200, "street": "명동길 26", "locality": "서울"},
            {"lat": 37.55630, "lon": 126.97200, "street": "소공로 50", "locality": "서울"},
            {"lat": 37.54440, "lon": 127.05600, "street": "성수이로 60", "locality": "서울"},
            {"lat": 37.52190, "lon": 126.92400, "street": "여의대로 100", "locality": "서울"},
            {"lat": 37.51720, "lon": 127.02000, "street": "강남대로 400", "locality": "서울"},
        ],
    },
    "ru": {
        "timezone": "Europe/Moscow",
        "vehicles": [
            ("Моя машина", "Kia Rio", "F4:8C:50:11:33:01"),
            ("Городская машина", "Lada Vesta", "F4:8C:50:11:33:02"),
        ],
        "places": [
            {"lat": 55.75580, "lon": 37.61730, "street": "Тверская улица 12", "locality": "Москва"},
            {"lat": 55.74100, "lon": 37.62600, "street": "Пятницкая улица 45", "locality": "Москва"},
            {"lat": 55.73000, "lon": 37.60100, "street": "улица Льва Толстого 30", "locality": "Москва"},
            {"lat": 55.77100, "lon": 37.59600, "street": "улица Красная Пресня 90", "locality": "Москва"},
            {"lat": 55.70100, "lon": 37.63000, "street": "Дубининская улица 55", "locality": "Москва"},
            {"lat": 55.78000, "lon": 37.65000, "street": "улица Гиляровского 15", "locality": "Москва"},
        ],
    },
    "zh": {
        "timezone": "Asia/Shanghai",
        "vehicles": [
            ("我的车", "大众 朗逸", "F4:8C:50:11:34:01"),
            ("城市用车", "比亚迪 海豚", "F4:8C:50:11:34:02"),
        ],
        "places": [
            {"lat": 31.23400, "lon": 121.47500, "street": "南京东路 300 号", "locality": "上海"},
            {"lat": 31.22600, "lon": 121.44600, "street": "淮海中路 800 号", "locality": "上海"},
            {"lat": 31.22000, "lon": 121.48200, "street": "陆家嘴环路 1000 号", "locality": "上海"},
            {"lat": 31.20700, "lon": 121.43700, "street": "虹桥路 1200 号", "locality": "上海"},
            {"lat": 31.24400, "lon": 121.48900, "street": "四川北路 150 号", "locality": "上海"},
            {"lat": 31.19600, "lon": 121.44900, "street": "衡山路 40 号", "locality": "上海"},
        ],
    },
}

# The order the batch runs in: the two English variants first as the pilot, then
# the rest in descending Play Store market size.
LOCALE_ORDER = ["en-US", "en-GB", "es", "es-419", "de", "fr", "it", "ja", "ko", "ru", "zh"]
