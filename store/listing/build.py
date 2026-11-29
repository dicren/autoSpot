#!/usr/bin/env python3
"""Source of truth for the Play Store listing copy, and its validator.

Writes one folder per locale under `store/listing/`:

    title.txt              max  30 characters
    short_description.txt  max  80
    full_description.txt   max 4000
    changelog.txt          max 500   ("What's new" for the current version)

Run after editing anything here:

    python3 store/listing/build.py

It refuses to write if a field is over its limit, so a copy change cannot break
the upload at the last minute. The Play Console language for each folder is in
`PLAY_LANGUAGE`.
"""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent

# Play Console language code for each folder, in the order the console shows them.
PLAY_LANGUAGE = {
    "en-US": "en-US",
    "en-GB": "en-GB",
    "es": "es-ES",
    "es-419": "es-419",
    "de": "de-DE",
    "fr": "fr-FR",
    "it": "it-IT",
    "ja": "ja-JP",
    "ko": "ko-KR",
    "ru": "ru-RU",
    "zh": "zh-CN",
}

LIMITS = {
    "title": 30,
    "short_description": 80,
    "full_description": 4000,
    "changelog": 500,
}

CHANGELOG_EN = """• First public release."""

CHANGELOG_ES = """• Primera versión pública."""

COPY: dict[str, dict[str, str]] = {}

COPY["en-US"] = {
    "title": "AutoSpot: find your parked car",
    "short_description": "Saves your parking spot automatically when your car's Bluetooth disconnects.",
    "full_description": """Never circle the block again.

AutoSpot saves where you parked the moment your car's Bluetooth disconnects. Walk away; the spot is already on the map, with its street name.

HOW IT WORKS
1. Pair your car once, inside the app.
2. Drive, park, switch off.
3. When the Bluetooth connection drops, AutoSpot saves the exact spot.

WHAT YOU GET
• The spot on the map, with its street and how long ago you parked
• One tap opens Google Maps with directions back to the car
• A history of every spot, with a calendar to jump to that day two weeks ago
• Every spot on a single map, for one car or for all of them
• Statistics: spots saved, best streak, the hours and weekdays you park most, and the places you come back to
• Several vehicles, each with its own Bluetooth device
• Share a spot with whoever is picking up the car
• A home screen shortcut straight to "navigate to my car"
• Street and town names filled in automatically, in your language

YOUR DATA STAYS YOURS
No account, no sign-up, no ads, no analytics. Your vehicles, spots and addresses live on your phone. If you turn on Android backup, they are copied to your own Google account, encrypted by the system; we never see them.
AutoSpot runs no server. For a spot, the app only sends its coordinate, to your device's geocoding service so it can return a street name. The map itself is served by Google, as in any map app.

PERMISSIONS, AND WHY
• Location: to record the spot. "Allow all the time" is what lets AutoSpot save with the app closed.
• Nearby devices (Bluetooth): to notice the moment you disconnect from the car.
• Notifications: to tell you a spot was saved, or that saving failed.

LANGUAGES
English (US and UK), Spanish (Spain and Latin America), German, French, Italian, Japanese, Korean, Russian and Chinese.

AutoSpot is open source: no trackers, no advertising SDKs, nothing to sign up for.""",
    "changelog": CHANGELOG_EN,
}

COPY["en-GB"] = {
    "title": "AutoSpot: find your parked car",
    "short_description": "Saves your parking space automatically when your car's Bluetooth disconnects.",
    "full_description": """Never circle the car park again.

AutoSpot saves where you parked the moment your car's Bluetooth disconnects. Walk away; the space is already on the map, with its street name.

HOW IT WORKS
1. Pair your car once, inside the app.
2. Drive, park, switch off.
3. When the Bluetooth connection drops, AutoSpot saves the exact space.

WHAT YOU GET
• The space on the map, with its street and how long ago you parked
• One tap opens Google Maps with directions back to the car
• A history of every space, with a calendar to jump to that day two weeks ago
• Every space on a single map, for one car or for all of them
• Statistics: spaces saved, best streak, the hours and weekdays you park most, and the places you come back to
• Several vehicles, each with its own Bluetooth device
• Share a space with whoever is picking up the car
• A home screen shortcut straight to "navigate to my car"
• Street and town names filled in automatically, in your language

YOUR DATA STAYS YOURS
No account, no sign-up, no ads, no analytics. Your vehicles, spaces and addresses live on your phone. If you turn on Android backup, they are copied to your own Google account, encrypted by the system; we never see them.
AutoSpot runs no server. For a space, the app only sends its coordinate, to your device's geocoding service so it can return a street name. The map itself is served by Google, as in any map app.

PERMISSIONS, AND WHY
• Location: to record the space. "Allow all the time" is what lets AutoSpot save with the app closed.
• Nearby devices (Bluetooth): to notice the moment you disconnect from the car.
• Notifications: to tell you a space was saved, or that saving failed.

LANGUAGES
English (US and UK), Spanish (Spain and Latin America), German, French, Italian, Japanese, Korean, Russian and Chinese.

AutoSpot is open source: no trackers, no advertising SDKs, nothing to sign up for.""",
    "changelog": CHANGELOG_EN,
}

COPY["es"] = {
    "title": "AutoSpot: encuentra tu coche",
    "short_description": "Guarda tu plaza automáticamente al desconectar el Bluetooth del coche.",
    "full_description": """No vuelvas a dar vueltas a la manzana.

AutoSpot guarda dónde has aparcado en el momento en que se desconecta el Bluetooth del coche. Te alejas y la plaza ya está en el mapa, con el nombre de la calle.

CÓMO FUNCIONA
1. Empareja tu coche una vez, dentro de la app.
2. Conduce, aparca, apaga el motor.
3. Cuando cae la conexión Bluetooth, AutoSpot guarda la plaza exacta.

QUÉ TE LLEVAS
• La plaza en el mapa, con su calle y el tiempo que hace que aparcaste
• Un toque abre Google Maps con la ruta de vuelta al coche
• El historial de todas las plazas, con calendario para saltar al día de hace dos semanas
• Todas las plazas en un solo mapa, de un coche o de todos
• Estadísticas: plazas guardadas, mejor racha, las horas y los días en que más aparcas y los sitios a los que vuelves
• Varios coches, cada uno con su dispositivo Bluetooth
• Comparte una plaza con quien vaya a recoger el coche
• Un acceso directo en la pantalla de inicio que lleva a «ir a mi coche»
• Calles y localidades rellenadas solas, en tu idioma

TUS DATOS SON TUYOS
Sin cuenta, sin registro, sin anuncios y sin analítica. Tus coches, tus plazas y sus direcciones viven en tu teléfono. Si activas la copia de seguridad de Android, se copian a tu propia cuenta de Google, cifradas por el sistema; nosotros no las vemos nunca.
AutoSpot no tiene servidor. De una plaza, la app solo envía su coordenada, al servicio de geocodificación de tu dispositivo para que devuelva el nombre de la calle. El mapa lo sirve Google, como en cualquier app con mapas.

PERMISOS Y PARA QUÉ
• Ubicación: para registrar la plaza. «Permitir todo el tiempo» es lo que deja a AutoSpot guardar con la app cerrada.
• Dispositivos cercanos (Bluetooth): para detectar el momento en que te desconectas del coche.
• Notificaciones: para avisarte de que una plaza se ha guardado, o de que el guardado falló.

IDIOMAS
Inglés (EE. UU. y R. U.), español (España y Latinoamérica), alemán, francés, italiano, japonés, coreano, ruso y chino.

AutoSpot es código abierto: sin rastreadores, sin SDK de publicidad y sin nada que registrar.""",
    "changelog": CHANGELOG_ES,
}

COPY["es-419"] = {
    "title": "AutoSpot: encuentra tu carro",
    "short_description": "Guarda tu lugar automáticamente al desconectar el Bluetooth del carro.",
    "full_description": """No vuelvas a dar vueltas a la manzana.

AutoSpot guarda dónde estacionaste en el momento en que se desconecta el Bluetooth del carro. Te alejas y el lugar ya está en el mapa, con el nombre de la calle.

CÓMO FUNCIONA
1. Vincula tu carro una vez, dentro de la app.
2. Maneja, estaciona, apaga el motor.
3. Cuando se corta la conexión Bluetooth, AutoSpot guarda el lugar exacto.

QUÉ TE LLEVAS
• El lugar en el mapa, con su calle y el tiempo que hace que estacionaste
• Un toque abre Google Maps con la ruta de regreso al carro
• El historial de todos los lugares, con calendario para saltar al día de hace dos semanas
• Todos los lugares en un solo mapa, de un carro o de todos
• Estadísticas: lugares guardados, mejor racha, las horas y los días en que más estacionas y los sitios a los que vuelves
• Varios carros, cada uno con su dispositivo Bluetooth
• Comparte un lugar con quien vaya a recoger el carro
• Un acceso directo en la pantalla de inicio que lleva a «ir a mi carro»
• Calles y localidades rellenadas solas, en tu idioma

TUS DATOS SON TUYOS
Sin cuenta, sin registro, sin anuncios y sin analítica. Tus carros, tus lugares y sus direcciones viven en tu teléfono. Si activas la copia de seguridad de Android, se copian a tu propia cuenta de Google, cifradas por el sistema; nosotros no las vemos nunca.
AutoSpot no tiene servidor. De un lugar, la app solo envía su coordenada, al servicio de geocodificación de tu dispositivo para que devuelva el nombre de la calle. El mapa lo sirve Google, como en cualquier app de mapas.

PERMISOS Y PARA QUÉ
• Ubicación: para registrar el lugar. «Permitir todo el tiempo» es lo que deja a AutoSpot guardar con la app cerrada.
• Dispositivos cercanos (Bluetooth): para detectar el momento en que te desconectas del carro.
• Notificaciones: para avisarte de que un lugar se guardó, o de que el guardado falló.

IDIOMAS
Inglés (EE. UU. y R. U.), español (España y Latinoamérica), alemán, francés, italiano, japonés, coreano, ruso y chino.

AutoSpot es código abierto: sin rastreadores, sin SDK de publicidad y sin nada que registrar.""",
    "changelog": CHANGELOG_ES,
}

COPY["de"] = {
    "title": "AutoSpot: Auto wiederfinden",
    "short_description": "Speichert den Parkplatz automatisch beim Trennen der Auto-Bluetooth.",
    "full_description": """Nie wieder um den Block fahren.

AutoSpot speichert, wo du geparkt hast, in dem Moment, in dem die Bluetooth-Verbindung zum Auto abbricht. Du gehst weg – und der Parkplatz liegt schon auf der Karte, mit Straßennamen.

SO FUNKTIONIERT ES
1. Auto einmal in der App koppeln.
2. Fahren, parken, Motor aus.
3. Wenn die Bluetooth-Verbindung abbricht, speichert AutoSpot den genauen Platz.

DAS BEKOMMST DU
• Den Parkplatz auf der Karte, mit Straße und der Zeit seit dem Parken
• Ein Tipp öffnet Google Maps mit der Route zurück zum Auto
• Den Verlauf aller Parkplätze, mit Kalender für den Tag vor zwei Wochen
• Alle Parkplätze auf einer Karte, für ein Auto oder für alle
• Statistik: gespeicherte Plätze, beste Serie, die Stunden und Wochentage mit den meisten Parkvorgängen und die Orte, an die du zurückkommst
• Mehrere Fahrzeuge, jedes mit seinem eigenen Bluetooth-Gerät
• Einen Parkplatz teilen, mit wem auch immer das Auto abholt
• Eine Verknüpfung auf dem Startbildschirm direkt zu „Zu meinem Auto“
• Straßen und Orte automatisch ergänzt, in deiner Sprache

DEINE DATEN BLEIBEN DEINE
Kein Konto, keine Anmeldung, keine Werbung, keine Analyse. Deine Fahrzeuge, Parkplätze und Adressen bleiben auf deinem Telefon. Wenn du das Android-Backup aktivierst, werden sie in dein eigenes Google-Konto kopiert und vom System verschlüsselt; wir sehen sie nie.
AutoSpot hat keinen Server. Von einem Parkplatz sendet die App nur seine Koordinate an den Geocoder deines Geräts, damit er einen Straßennamen zurückgibt. Die Karte selbst liefert Google, wie in jeder Karten-App.

BERECHTIGUNGEN UND WOZU
• Standort: um den Platz zu speichern. „Immer erlauben“ ist nötig, damit AutoSpot auch bei geschlossener App speichern kann.
• Geräte in der Nähe (Bluetooth): um den Moment zu erkennen, in dem du dich vom Auto trennst.
• Benachrichtigungen: um dir zu sagen, dass ein Platz gespeichert wurde – oder dass es fehlgeschlagen ist.

SPRACHEN
Englisch (USA und UK), Spanisch (Spanien und Lateinamerika), Deutsch, Französisch, Italienisch, Japanisch, Koreanisch, Russisch und Chinesisch.

AutoSpot ist Open Source: keine Tracker, keine Werbe-SDKs, keine Anmeldung.""",
    "changelog": """• Erste öffentliche Version.""",
}

COPY["fr"] = {
    "title": "AutoSpot : où est ma voiture ?",
    "short_description": "Enregistre votre place automatiquement à la déconnexion du Bluetooth.",
    "full_description": """Ne tournez plus pour trouver une place.

AutoSpot enregistre où vous vous êtes garé à l'instant où le Bluetooth de la voiture se déconnecte. Vous partez : la place est déjà sur la carte, avec le nom de la rue.

COMMENT ÇA MARCHE
1. Associez votre voiture une fois, dans l'application.
2. Roulez, garez-vous, coupez le moteur.
3. Quand la connexion Bluetooth tombe, AutoSpot enregistre la place exacte.

CE QUE VOUS OBTENEZ
• La place sur la carte, avec sa rue et le temps depuis lequel vous êtes garé
• Un appui ouvre Google Maps avec l'itinéraire retour
• L'historique de toutes les places, avec un calendrier pour revenir au jour d'il y a deux semaines
• Toutes les places sur une seule carte, pour une voiture ou pour toutes
• Des statistiques : places enregistrées, meilleure série, les heures et les jours où vous vous garez le plus, et les lieux où vous revenez
• Plusieurs véhicules, chacun avec son propre appareil Bluetooth
• Le partage d'une place avec la personne qui récupère la voiture
• Un raccourci sur l'écran d'accueil vers « aller à ma voiture »
• Les rues et les villes remplies automatiquement, dans votre langue

VOS DONNÉES RESTENT À VOUS
Sans compte, sans inscription, sans publicité, sans analyse. Vos véhicules, vos places et leurs adresses restent sur votre téléphone. Si vous activez la sauvegarde Android, elles sont copiées dans votre propre compte Google, chiffrées par le système ; nous ne les voyons jamais.
AutoSpot n'a aucun serveur. D'une place, l'application n'envoie que sa coordonnée au service de géocodage de votre appareil pour obtenir un nom de rue. La carte, elle, est fournie par Google, comme dans toute application de cartes.

AUTORISATIONS ET POURQUOI
• Localisation : pour enregistrer la place. « Autoriser tout le temps » permet à AutoSpot d'enregistrer application fermée.
• Appareils à proximité (Bluetooth) : pour repérer l'instant où vous quittez la voiture.
• Notifications : pour vous dire qu'une place a été enregistrée, ou que l'enregistrement a échoué.

LANGUES
Anglais (États-Unis et Royaume-Uni), espagnol (Espagne et Amérique latine), allemand, français, italien, japonais, coréen, russe et chinois.

AutoSpot est open source : aucun traqueur, aucun SDK publicitaire, rien à souscrire.""",
    "changelog": """• Première version publique.""",
}

COPY["it"] = {
    "title": "AutoSpot: ritrova la tua auto",
    "short_description": "Salva il parcheggio automaticamente quando si scollega il Bluetooth.",
    "full_description": """Non girare più intorno all'isolato.

AutoSpot ricorda dove hai parcheggiato nel momento in cui il Bluetooth dell'auto si scollega. Te ne vai e il posto è già sulla mappa, con il nome della via.

COME FUNZIONA
1. Associa l'auto una volta, dentro l'app.
2. Guida, parcheggia, spegni il motore.
3. Quando la connessione Bluetooth cade, AutoSpot salva il posto esatto.

COSA OTTIENI
• Il posto sulla mappa, con la via e da quanto tempo hai parcheggiato
• Un tocco apre Google Maps con il percorso per tornare all'auto
• La cronologia di tutti i posti, con un calendario per saltare al giorno di due settimane fa
• Tutti i posti su un'unica mappa, di un'auto o di tutte
• Statistiche: posti salvati, serie migliore, le ore e i giorni in cui parcheggi di più e i luoghi in cui torni
• Più veicoli, ognuno con il suo dispositivo Bluetooth
• Condividi un posto con chi va a riprendere l'auto
• Una scorciatoia nella schermata Home che porta a «vai alla mia auto»
• Vie e città compilate da sole, nella tua lingua

I TUOI DATI RESTANO TUOI
Nessun account, nessuna registrazione, nessuna pubblicità, nessuna analisi. I tuoi veicoli, i posti e gli indirizzi restano sul telefono. Se attivi il backup di Android vengono copiati nel tuo account Google, cifrati dal sistema; noi non li vediamo mai.
AutoSpot non ha server. Di un posto, l'app invia solo la sua coordinata al servizio di geocodifica del dispositivo per ottenere il nome della via. La mappa, invece, è fornita da Google, come in qualsiasi app di mappe.

PERMESSI E PERCHÉ
• Posizione: per registrare il posto. «Consenti sempre» è ciò che permette ad AutoSpot di salvare con l'app chiusa.
• Dispositivi nelle vicinanze (Bluetooth): per accorgersi del momento in cui ti allontani dall'auto.
• Notifiche: per dirti che un posto è stato salvato, o che il salvataggio non è riuscito.

LINGUE
Inglese (USA e Regno Unito), spagnolo (Spagna e America Latina), tedesco, francese, italiano, giapponese, coreano, russo e cinese.

AutoSpot è open source: nessun tracker, nessun SDK pubblicitario, niente da registrare.""",
    "changelog": """• Prima versione pubblica.""",
}

COPY["ja"] = {
    "title": "AutoSpot：駐車位置を自動保存",
    "short_description": "車のBluetoothが切れると駐車位置を自動で保存。アカウント不要、広告なし。",
    "full_description": """駐車場をぐるぐる探すのは、もう終わり。

AutoSpot は、車の Bluetooth が切れた瞬間に「どこに停めたか」を保存します。歩き出したときには、もう地図の上に駐車位置と通りの名前があります。

使い方
1. アプリで車を一度ペアリングします。
2. 走って、停めて、エンジンを切ります。
3. Bluetooth の接続が切れると、AutoSpot が正確な位置を保存します。

できること
• 地図上の駐車位置、通り名、停めてからの時間
• ワンタップで Google マップが開き、車までのルートを案内
• すべての駐車履歴。カレンダーで2週間前の日にもジャンプできます
• 1台でも全部でも、すべての駐車位置を1枚の地図に
• 統計：保存した回数、最長連続日数、よく停める時間帯と曜日、何度も戻る場所
• 複数の車を、それぞれの Bluetooth 機器と一緒に管理
• 車を取りに行く人と駐車位置を共有
• ホーム画面のショートカットから「車へ向かう」へ直行
• 通り名と市区町村を自動で補完（表示は端末の言語）

データはあなたのもの
アカウント不要、登録不要、広告なし、解析なし。車、駐車位置、住所はすべて端末の中にあります。Android のバックアップを有効にすると、システムが暗号化してあなた自身の Google アカウントに保存します。開発者が見ることはありません。
AutoSpot にサーバーはありません。駐車位置について外部に送るのは、通り名を取得するためにジオコーディングサービスへ送る座標だけです。地図そのものは、ほかの地図アプリと同様に Google が配信します。

権限とその理由
• 位置情報：駐車位置を記録するため。「常に許可」にすると、アプリを閉じていても保存できます。
• 付近のデバイス（Bluetooth）：車との接続が切れた瞬間を検知するため。
• 通知：保存できたこと、または保存に失敗したことを知らせるため。

対応言語
英語（米国・英国）、スペイン語（スペイン・ラテンアメリカ）、ドイツ語、フランス語、イタリア語、日本語、韓国語、ロシア語、中国語。

AutoSpot はオープンソースです。トラッカーも広告 SDK もなく、登録するものは何もありません。""",
    "changelog": """• 最初の公開版です。""",
}

COPY["ko"] = {
    "title": "AutoSpot: 주차 위치 자동 저장",
    "short_description": "차량 블루투스가 끊기면 주차 위치를 자동 저장. 계정도 광고도 없습니다.",
    "full_description": """주차 자리를 찾아 다시 돌지 마세요.

AutoSpot은 차량 블루투스가 끊기는 순간 주차한 위치를 저장합니다. 걸어가면 이미 지도 위에 주차 위치와 도로명이 표시되어 있습니다.

사용 방법
1. 앱에서 차량을 한 번 페어링합니다.
2. 운전하고, 주차하고, 시동을 끕니다.
3. 블루투스 연결이 끊기면 AutoSpot이 정확한 위치를 저장합니다.

제공 기능
• 지도 위의 주차 위치, 도로명, 주차한 지 얼마나 지났는지
• 한 번만 누르면 Google 지도가 열리고 차량까지 길 안내
• 모든 주차 기록. 달력으로 2주 전 그날로 바로 이동
• 한 대든 전부든, 모든 주차 위치를 한 장의 지도에
• 통계: 저장 횟수, 최장 연속 기록, 가장 자주 주차하는 시간대와 요일, 다시 찾는 장소
• 차량 여러 대, 각자의 블루투스 기기와 함께
• 차를 가지러 가는 사람과 주차 위치 공유
• 홈 화면 바로가기로 ‘내 차로 가기’에 바로 접근
• 도로명과 지역명 자동 입력(기기 언어로 표시)

데이터는 당신의 것입니다
계정도, 가입도, 광고도, 분석도 없습니다. 차량과 주차 위치, 주소는 모두 휴대폰 안에 있습니다. Android 백업을 켜면 시스템이 암호화해 당신의 Google 계정에 복사하며, 개발자는 볼 수 없습니다.
AutoSpot에는 서버가 없습니다. 주차 위치에 대해 외부로 보내는 것은 도로명을 받기 위해 지오코딩 서비스로 보내는 좌표뿐입니다. 지도 자체는 다른 지도 앱과 마찬가지로 Google이 제공합니다.

권한과 이유
• 위치: 주차 위치를 기록하기 위해. ‘항상 허용’이면 앱을 닫아도 저장됩니다.
• 주변 기기(블루투스): 차량과 연결이 끊기는 순간을 감지하기 위해.
• 알림: 저장되었는지, 저장에 실패했는지 알려드리기 위해.

지원 언어
영어(미국·영국), 스페인어(스페인·중남미), 독일어, 프랑스어, 이탈리아어, 일본어, 한국어, 러시아어, 중국어.

AutoSpot은 오픈 소스입니다. 추적기도, 광고 SDK도, 가입할 것도 없습니다.""",
    "changelog": """• 첫 공개 버전입니다.""",
}

COPY["ru"] = {
    "title": "AutoSpot: найти свою машину",
    "short_description": "Сохраняет место парковки, когда отключается Bluetooth автомобиля.",
    "full_description": """Больше не ищите парковку по кругу.

AutoSpot сохраняет место, где вы припарковались, в момент отключения Bluetooth от автомобиля. Вы уходите — а место уже на карте, с названием улицы.

КАК ЭТО РАБОТАЕТ
1. Один раз подключите автомобиль в приложении.
2. Доедьте, припаркуйтесь, заглушите двигатель.
3. Когда соединение Bluetooth пропадает, AutoSpot сохраняет точное место.

ЧТО ВЫ ПОЛУЧАЕТЕ
• Место на карте, с улицей и временем с момента парковки
• Одно нажатие открывает Google Карты с маршрутом обратно к машине
• Историю всех мест, с календарём, чтобы вернуться к нужному дню две недели назад
• Все места на одной карте — для одной машины или для всех
• Статистику: сколько мест сохранено, лучшая серия, часы и дни, когда вы паркуетесь чаще, и места, куда вы возвращаетесь
• Несколько автомобилей, у каждого своё Bluetooth-устройство
• Отправку места тому, кто заберёт машину
• Ярлык на главном экране сразу к «проложить маршрут к машине»
• Улицы и города подставляются автоматически, на вашем языке

ВАШИ ДАННЫЕ ОСТАЮТСЯ ВАШИМИ
Без аккаунта, без регистрации, без рекламы и без аналитики. Машины, места и адреса хранятся в телефоне. Если включено резервное копирование Android, они копируются в ваш собственный аккаунт Google и шифруются системой; мы их не видим.
У AutoSpot нет сервера. Из данных о месте наружу уходит только его координата — в геокодер устройства, чтобы получить название улицы. Саму карту предоставляет Google, как и в любом картографическом приложении.

РАЗРЕШЕНИЯ И ЗАЧЕМ ОНИ
• Местоположение: чтобы записать место. «Разрешить всегда» нужно, чтобы AutoSpot сохранял при закрытом приложении.
• Устройства рядом (Bluetooth): чтобы заметить момент отключения от машины.
• Уведомления: чтобы сообщить, что место сохранено или что сохранение не удалось.

ЯЗЫКИ
Английский (США и Великобритания), испанский (Испания и Латинская Америка), немецкий, французский, итальянский, японский, корейский, русский и китайский.

AutoSpot — открытый код: без трекеров, без рекламных SDK и без регистрации.""",
    "changelog": """• Первая публичная версия.""",
}

COPY["zh"] = {
    "title": "AutoSpot：自动保存停车位置",
    "short_description": "车辆蓝牙断开时自动保存停车位置。无需账号，没有广告，不做追踪。",
    "full_description": """再也不用绕着停车场找车位。

AutoSpot 会在车辆蓝牙断开的那一刻，保存你停车的位置。你走开时，车位已经在图上，还带着街道名称。

使用方法
1. 在应用里配对一次你的车。
2. 开车、停车、熄火。
3. 蓝牙连接断开时，AutoSpot 会保存准确的位置。

主要功能
• 地图上的车位，显示街道和已停多久
• 轻点一下打开 Google 地图，导航回到车旁
• 全部停车记录，配合日历可跳到两周前的某一天
• 一辆车或所有车的车位，都放在同一张地图上
• 统计：保存次数、最长连续天数、最常停车的时段和星期，以及你反复去的地方
• 多辆车，每辆对应自己的蓝牙设备
• 把车位分享给来取车的人
• 主屏幕快捷方式，直达「前往我的车」
• 街道和城市自动补全，使用你的语言

数据属于你
无需账号、无需注册、无广告、无统计分析。车辆、车位和地址都在你的手机里。如果开启 Android 备份，系统会加密后复制到你自己的 Google 账号，我们永远看不到。
AutoSpot 没有服务器。对于车位，应用只向外发送它的坐标，交给设备的地址解析服务以换取街道名称。地图本身由 Google 提供，和任何地图应用一样。

权限说明
• 位置：记录车位。「始终允许」才能让 AutoSpot 在应用关闭时也保存。
• 附近的设备（蓝牙）：检测你与车辆断开的那一刻。
• 通知：告诉你车位已保存，或保存失败。

支持语言
英语（美国、英国）、西班牙语（西班牙、拉丁美洲）、德语、法语、意大利语、日语、韩语、俄语和中文。

AutoSpot 是开源软件：没有跟踪器，没有广告 SDK，也没有任何需要注册的东西。""",
    "changelog": """• 首个公开版本。""",
}


def main() -> None:
    problems: list[str] = []
    for locale, fields in COPY.items():
        folder = ROOT / locale
        folder.mkdir(parents=True, exist_ok=True)
        for name, limit in LIMITS.items():
            text = fields[name].strip() + "\n"
            length = len(text.strip())
            if length > limit:
                problems.append(f"{locale}/{name}: {length} > {limit}")
            (folder / f"{name}.txt").write_text(text, encoding="utf-8")
            print(f"{locale:7} {name:19} {length:5}/{limit}")

    if problems:
        raise SystemExit("Over the limit:\n  " + "\n  ".join(problems))

    missing = set(PLAY_LANGUAGE) ^ set(COPY)
    if missing:
        raise SystemExit(f"Locales out of sync with PLAY_LANGUAGE: {sorted(missing)}")
    print(f"\n{len(COPY)} locales written.")


if __name__ == "__main__":
    main()
