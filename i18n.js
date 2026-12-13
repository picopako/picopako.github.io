// The static page doubles as the Simplified Chinese translation.
const simplified = {
  hall: '飞入悬着蜡烛的学院大礼堂',
  dragon: '火龙从林间轨道上空掠过',
  rainbow: '红色卡丁车穿过彩虹拱门',
  drift: '驶向甜甜圈环绕的弯道'
};
const texts = document.querySelectorAll('[data-text]');
const labels = document.querySelectorAll('[data-label]');
const images = document.querySelectorAll('[data-alt]');
for (const el of texts) simplified[el.dataset.text] = el.textContent;
for (const el of labels) simplified[el.dataset.label] = el.getAttribute('aria-label');
for (const el of images) simplified[el.dataset.alt] = el.alt;

const messages = {
  'zh-CN': simplified,
  'zh-TW': {
    language: '語言', auto: '跟隨系統', guide: '遊玩指南', github: 'GitHub 組織首頁',
    title: '全空間遊戲廳', tagline: 'PICO 頭戴裝置和電腦都能玩，免安裝。',
    all: '所有遊戲', view: '顯示方式', grid: '格狀檢視', list: '清單檢視',
    play: '開始遊戲', source: '原始碼', fantasy: '奇幻冒險', racing: '賽車競速',
    coaster: '霍格華茲魔法雲霄飛車', rallyName: '糖果拉力賽',
    coasterDesc: '搭上魔法列車，穿越禁忌森林、掠過黑湖，沿著高架軌道衝進城堡。全程約 20 分鐘，可從 42 個場景中任選一站出發。',
    rallyDesc: '雙手握拳，像轉方向盤一樣駕駛卡丁車。穿過彩虹拱門，在甜甜圈彎道甩尾加速，搶先衝過終點。',
    footer: '由玩家社群維護，與 PICO 官方無隸屬關係。',
    guideIntro: '在 PICO Space Pro 的瀏覽器開啟本頁，坐穩並面向前方。選好遊戲後，依提示允許進入全空間，就能轉頭環顧四周。',
    rideHelp: '點選「開始旅程」或選擇起點。低頭看控制台，用白點對準按鈕後捏合手指，即可暫停、調速或切換場景。',
    desktop: '電腦', ridePC: '拖曳滑鼠環視，按空白鍵暫停，左右方向鍵快轉或倒轉。',
    raceHelp: '點選「開始比賽」並允許手部追蹤。雙拳在胸前平舉半秒即可起步。轉動雙拳控制方向，鬆開任一隻手煞車。',
    racePC: '用方向鍵駕駛，空白鍵甩尾，也可以用螢幕按鈕操作。',
    close: '關閉', prev: '上一張', next: '下一張', coasterShots: '查看霍格華茲魔法雲霄飛車截圖', rallyShots: '查看糖果拉力賽截圖',
    hero: 'PICO Space Pro 概念圖，鏡面映出城堡與糖果賽道',
    castle: '沿鐵軌駛向霍格華茲城堡', hall: '飛入燭光搖曳的大禮堂', dragon: '火龍從林間軌道上空掠過',
    rally: '六輛卡丁車從糖果城堡旁出發', rainbow: '紅色卡丁車穿過彩虹拱門', drift: '駛向甜甜圈環繞的彎道'
  },
  en: {
    language: 'Language', auto: 'Use system language', guide: 'How to play', github: 'PicoPako on GitHub',
    title: 'VR Arcade', tagline: 'Play in your browser on a PICO headset or computer. No installation needed.',
    all: 'All games', view: 'Layout', grid: 'Grid view', list: 'List view',
    play: 'Play now', source: 'Source code', fantasy: 'Fantasy adventure', racing: 'Racing',
    coaster: 'Hogwarts Roller Coaster', rallyName: 'Bonbon Rally',
    coasterDesc: 'Ride a magical train through the Forbidden Forest, skim the Black Lake and race into the castle. Start anywhere along the 20-minute ride with 42 scenes to choose from.',
    rallyDesc: 'Make two fists and steer your kart like you’re holding a wheel. Race through rainbow arches and drift around doughnut bends to boost past your rivals.',
    footer: 'A community project independent of PICO.',
    guideIntro: 'Open this page in the PICO Space Pro browser. Sit facing forward, choose a game and allow immersive mode when prompted. Turn your head to look around.',
    rideHelp: 'Select Start ride (开始旅程) or choose a scene. Look down at the console, aim the white dot at a button and pinch to pause, change speed or skip to another scene.',
    desktop: 'Computer', ridePC: 'Drag to look around. Press Space to pause and use the left and right arrows to skip back or ahead.',
    raceHelp: 'Select Start race (开始比赛) and allow hand tracking. Hold both fists level at chest height for half a second to start. Turn them like a steering wheel and open either hand to brake.',
    racePC: 'Use the arrow keys to drive and Space to drift, or use the on-screen controls.',
    close: 'Close', prev: 'Previous image', next: 'Next image', coasterShots: 'View Hogwarts Roller Coaster screenshots', rallyShots: 'View Bonbon Rally screenshots',
    hero: 'PICO Space Pro concept art with a castle and a candy racetrack reflected in the visor',
    castle: 'Approaching Hogwarts Castle by rail', hall: 'Flying into the candlelit Great Hall', dragon: 'A dragon swoops over the forest track',
    rally: 'Six karts at the starting line beside a candy castle', rainbow: 'A red kart passes through rainbow arches', drift: 'Approaching a bend lined with doughnuts'
  },
  fr: {
    language: 'Langue', auto: 'Langue du système', guide: 'Comment jouer', github: 'PicoPako sur GitHub',
    title: 'Arcade VR', tagline: 'Jouez dans le navigateur de votre casque PICO ou de votre ordinateur, sans installation.',
    all: 'Tous les jeux', view: 'Affichage', grid: 'Grille', list: 'Liste',
    play: 'Jouer', source: 'Code source', fantasy: 'Aventure fantastique', racing: 'Course',
    coaster: 'Les montagnes russes de Poudlard', rallyName: 'Bonbon Rally',
    coasterDesc: 'Traversez la Forêt interdite en train magique, frôlez le lac Noir et foncez vers le château. Choisissez votre point de départ parmi les 42 scènes de ce trajet de 20 minutes.',
    rallyDesc: 'Fermez les poings et tournez un volant imaginaire pour piloter votre kart. Passez sous les arcs-en-ciel et dérapez entre les donuts pour prendre de la vitesse.',
    footer: 'Un projet communautaire indépendant de PICO.',
    guideIntro: 'Ouvrez cette page dans le navigateur du PICO Space Pro. Asseyez-vous en regardant droit devant vous, choisissez un jeu et autorisez le mode immersif. Tournez la tête pour regarder autour de vous.',
    rideHelp: 'Lancez le trajet (开始旅程) ou choisissez une scène. Regardez la console en bas, visez un bouton avec le point blanc et pincez les doigts pour faire une pause, régler la vitesse ou changer de scène.',
    desktop: 'Ordinateur', ridePC: 'Faites glisser la souris pour regarder autour de vous. Espace met le jeu en pause, les flèches gauche et droite permettent de reculer ou d’avancer.',
    raceHelp: 'Lancez la course (开始比赛) et autorisez le suivi des mains. Gardez les poings à la même hauteur devant la poitrine pendant une demi-seconde. Tournez comme avec un volant et ouvrez une main pour freiner.',
    racePC: 'Utilisez les flèches pour conduire et la barre d’espace pour déraper, ou les commandes à l’écran.',
    close: 'Fermer', prev: 'Image précédente', next: 'Image suivante', coasterShots: 'Voir les captures des montagnes russes de Poudlard', rallyShots: 'Voir les captures de Bonbon Rally',
    hero: 'Illustration du PICO Space Pro dont la visière reflète un château et un circuit de bonbons',
    castle: 'Arrivée au château de Poudlard par les rails', hall: 'Vol dans la Grande Salle éclairée aux bougies', dragon: 'Un dragon survole la voie en forêt',
    rally: 'Six karts au départ près du château de bonbons', rainbow: 'Un kart rouge passe sous les arcs-en-ciel', drift: 'Un virage bordé de donuts'
  },
  ja: {
    language: '言語', auto: 'システム設定に合わせる', guide: '遊び方', github: 'PicoPako の GitHub ページ',
    title: 'VRアーケード', tagline: 'PICO ヘッドセットやパソコンのブラウザで、インストールせずに遊べます。',
    all: 'すべてのゲーム', view: '表示方法', grid: 'グリッド表示', list: 'リスト表示',
    play: 'プレイ', source: 'ソースコード', fantasy: 'アドベンチャー', racing: 'レース',
    coaster: 'ホグワーツ・ジェットコースター', rallyName: 'ボンボンラリー',
    coasterDesc: '魔法の列車で禁じられた森を抜け、黒い湖の水面すれすれを走り、お城へ突入。約20分のコースは、全42シーンのどこからでも出発できます。',
    rallyDesc: '両手を握り、ハンドルを回すようにカートを操作。虹のアーチをくぐり、ドーナツの並ぶカーブでドリフトを決めて、一気に加速しよう。',
    footer: 'PICO 公式とは独立したコミュニティプロジェクトです。',
    guideIntro: 'PICO Space Pro のブラウザでこのページを開き、正面を向いて座ります。ゲームを選び、案内に従って没入モードを許可すると、頭を動かして周囲を見渡せます。',
    rideHelp: '「开始旅程」で出発するか、好きなシーンを選びます。手元の操作パネルのボタンに白い点を合わせ、指をつまむと一時停止や速度調整、シーンの切り替えができます。',
    desktop: 'パソコン', ridePC: 'ドラッグで視点を移動。スペースキーで一時停止、左右の矢印キーで巻き戻し・早送りができます。',
    raceHelp: '「开始比赛」を選び、ハンドトラッキングを許可します。両手を握って胸の前で高さをそろえ、0.5秒間キープすると発進。ハンドルを回すように操作し、片手を開くとブレーキがかかります。',
    racePC: '矢印キーで運転、スペースキーでドリフト。画面上のボタンでも操作できます。',
    close: '閉じる', prev: '前の画像', next: '次の画像', coasterShots: 'ホグワーツ・ジェットコースターの画像を見る', rallyShots: 'ボンボンラリーの画像を見る',
    hero: 'バイザーに城とお菓子のサーキットが映る PICO Space Pro のイメージ図',
    castle: '線路を走ってホグワーツ城に向かう', hall: 'ろうそくの灯る大広間に飛び込む', dragon: '森の線路の上を飛ぶドラゴン',
    rally: 'お菓子の城のそばから出発する6台のカート', rainbow: '虹のアーチをくぐる赤いカート', drift: 'ドーナツが並ぶカーブに向かう'
  },
  de: {
    language: 'Sprache', auto: 'Systemsprache', guide: 'Spielanleitung', github: 'PicoPako auf GitHub',
    title: 'VR-Arcade', tagline: 'Spiele direkt im Browser auf deinem PICO-Headset oder Computer. Keine Installation nötig.',
    all: 'Alle Spiele', view: 'Ansicht', grid: 'Rasteransicht', list: 'Listenansicht',
    play: 'Spielen', source: 'Quellcode', fantasy: 'Fantasy-Abenteuer', racing: 'Rennspiel',
    coaster: 'Hogwarts-Achterbahn', rallyName: 'Bonbon Rally',
    coasterDesc: 'Fahre mit dem magischen Zug durch den Verbotenen Wald, gleite über den Schwarzen See und rase ins Schloss. Steig an einer von 42 Stationen der rund 20-minütigen Fahrt ein.',
    rallyDesc: 'Balle beide Hände zu Fäusten und lenke dein Kart wie mit einem Lenkrad. Fahr unter Regenbögen hindurch und drifte zwischen Donuts durch die Kurven, um Tempo zu gewinnen.',
    footer: 'Ein unabhängiges Community-Projekt ohne Verbindung zu PICO.',
    guideIntro: 'Öffne diese Seite im Browser deines PICO Space Pro. Setz dich hin und schau geradeaus. Wähle ein Spiel und erlaube den immersiven Modus. Bewege den Kopf, um dich umzusehen.',
    rideHelp: 'Starte die Fahrt (开始旅程) oder wähle eine Szene. Schau auf das Bedienfeld vor dir. Richte den weißen Punkt auf eine Taste und führe Daumen und Zeigefinger zusammen, um zu pausieren, das Tempo zu ändern oder die Szene zu wechseln.',
    desktop: 'Computer', ridePC: 'Ziehe mit der Maus, um dich umzusehen. Mit der Leertaste pausierst du, mit den Pfeiltasten links und rechts springst du zurück oder vor.',
    raceHelp: 'Starte das Rennen (开始比赛) und erlaube das Handtracking. Halte beide Fäuste eine halbe Sekunde auf gleicher Höhe vor der Brust. Drehe sie wie ein Lenkrad und öffne zum Bremsen eine Hand.',
    racePC: 'Fahre mit den Pfeiltasten und drifte mit der Leertaste oder nutze die Tasten auf dem Bildschirm.',
    close: 'Schließen', prev: 'Vorheriges Bild', next: 'Nächstes Bild', coasterShots: 'Bilder der Hogwarts-Achterbahn ansehen', rallyShots: 'Bilder von Bonbon Rally ansehen',
    hero: 'Konzeptbild der PICO Space Pro mit Schloss und Bonbonrennstrecke im Visier',
    castle: 'Auf Schienen zum Schloss Hogwarts', hall: 'Flug durch die Große Halle im Kerzenlicht', dragon: 'Ein Drache fliegt über die Gleise im Wald',
    rally: 'Sechs Karts starten neben dem Bonbonschloss', rainbow: 'Ein rotes Kart fährt unter Regenbögen hindurch', drift: 'Eine von Donuts gesäumte Kurve'
  },
  es: {
    language: 'Idioma', auto: 'Idioma del sistema', guide: 'Cómo jugar', github: 'PicoPako en GitHub',
    title: 'Arcade VR', tagline: 'Juega desde el navegador de tu visor PICO o de tu ordenador sin instalar nada.',
    all: 'Todos los juegos', view: 'Vista', grid: 'Cuadrícula', list: 'Lista',
    play: 'Jugar', source: 'Código fuente', fantasy: 'Aventura fantástica', racing: 'Carreras',
    coaster: 'Montaña rusa de Hogwarts', rallyName: 'Bonbon Rally',
    coasterDesc: 'Sube al tren mágico, atraviesa el Bosque Prohibido, roza el lago Negro y entra a toda velocidad en el castillo. Puedes empezar en cualquiera de las 42 escenas del recorrido de unos 20 minutos.',
    rallyDesc: 'Cierra los puños y gira como si sujetaras un volante. Pasa bajo los arcos de colores y derrapa en las curvas entre rosquillas para ganar velocidad y llegar primero a la meta.',
    footer: 'Un proyecto de la comunidad independiente de PICO.',
    guideIntro: 'Abre esta página en el navegador de PICO Space Pro. Siéntate mirando al frente, elige un juego y permite el modo inmersivo cuando se te solicite. Gira la cabeza para mirar a tu alrededor.',
    rideHelp: 'Inicia el viaje (开始旅程) o elige una escena. Mira hacia abajo, apunta con el punto blanco a un botón del panel y junta el pulgar y el índice para pausar, cambiar la velocidad o pasar a otra escena.',
    desktop: 'Ordenador', ridePC: 'Arrastra el ratón para mirar alrededor. Pulsa la barra espaciadora para pausar y las flechas izquierda y derecha para retroceder o avanzar.',
    raceHelp: 'Inicia la carrera (开始比赛) y permite el seguimiento de manos. Mantén ambos puños a la altura del pecho durante medio segundo. Gíralos como un volante y abre una mano para frenar.',
    racePC: 'Conduce con las flechas y derrapa con la barra espaciadora o usa los botones de la pantalla.',
    close: 'Cerrar', prev: 'Imagen anterior', next: 'Imagen siguiente', coasterShots: 'Ver capturas de Montaña rusa de Hogwarts', rallyShots: 'Ver capturas de Bonbon Rally',
    hero: 'Ilustración de PICO Space Pro con un castillo y un circuito de dulces reflejados en el visor',
    castle: 'Llegada al castillo de Hogwarts sobre raíles', hall: 'Vuelo por el Gran Comedor iluminado con velas', dragon: 'Un dragón sobrevuela las vías del bosque',
    rally: 'Seis karts en la salida junto al castillo de dulces', rainbow: 'Un kart rojo pasa bajo los arcos de colores', drift: 'Una curva rodeada de rosquillas'
  },
  ko: {
    language: '언어', auto: '시스템 언어 사용', guide: '플레이 방법', github: 'PicoPako GitHub 페이지',
    title: 'VR 오락실', tagline: 'PICO 헤드셋이나 PC에서 설치 없이 브라우저로 바로 즐기세요.',
    all: '전체 게임', view: '보기 방식', grid: '격자 보기', list: '목록 보기',
    play: '게임 시작', source: '소스 코드', fantasy: '판타지 모험', racing: '레이싱',
    coaster: '호그와트 마법 롤러코스터', rallyName: '봉봉 랠리',
    coasterDesc: '마법 열차를 타고 금지된 숲을 지나 검은 호수 위를 스치듯 달려 성으로 들어가세요. 약 20분 동안 이어지는 42개 장면 중 원하는 곳에서 출발할 수 있어요.',
    rallyDesc: '두 주먹을 쥐고 운전대를 돌리듯 카트를 조종하세요. 무지개 아치를 지나 도넛이 늘어선 커브에서 드리프트로 속도를 높여 가장 먼저 결승선을 통과하세요.',
    footer: 'PICO와 독립적으로 운영되는 커뮤니티 프로젝트입니다.',
    guideIntro: 'PICO Space Pro 브라우저에서 이 페이지를 여세요. 정면을 바라보고 앉아 게임을 선택한 후 안내에 따라 몰입 모드를 허용하세요. 고개를 돌려 주변을 둘러볼 수 있어요.',
    rideHelp: '여행 시작(开始旅程)을 누르거나 원하는 장면을 선택하세요. 아래쪽 조작 패널의 버튼에 흰 점을 맞추고 엄지와 검지를 모으면 일시 정지, 속도 조절, 장면 전환이 가능해요.',
    desktop: 'PC', ridePC: '마우스를 드래그해 주변을 둘러보세요. 스페이스바로 일시 정지하고 좌우 방향키로 앞뒤로 이동할 수 있어요.',
    raceHelp: '레이스 시작(开始比赛)을 누르고 손 추적을 허용하세요. 두 주먹을 가슴 앞에 같은 높이로 0.5초간 유지하면 출발해요. 운전대를 돌리듯 방향을 바꾸고 한 손을 펴서 제동하세요.',
    racePC: '방향키로 운전하고 스페이스바로 드리프트하세요. 화면 버튼도 사용할 수 있어요.',
    close: '닫기', prev: '이전 이미지', next: '다음 이미지', coasterShots: '호그와트 마법 롤러코스터 스크린샷 보기', rallyShots: '봉봉 랠리 스크린샷 보기',
    hero: '바이저에 성과 사탕 레이싱 트랙이 비치는 PICO Space Pro 콘셉트 이미지',
    castle: '선로를 따라 호그와트 성으로 향하는 열차', hall: '촛불이 떠 있는 대연회장으로 진입하는 모습', dragon: '숲속 선로 위를 나는 용',
    rally: '사탕 성 옆에서 출발하는 카트 여섯 대', rainbow: '무지개 아치를 통과하는 빨간 카트', drift: '도넛이 늘어선 커브'
  }
};

// Game card copy follows the existing eight-locale catalogue.
const portMessages = {
  "zh-CN": {
    "draftNotice": "版本预览：带「待上线」标记的项目还没有公开页面。",
    "draftPlay": "待上线",
    "desktopCapture": "桌面浏览器截图",
    "hardwareTest": "头显待验收",
    "newPortsHelp": "按游戏页的说明操作。新适配尚未完成头显真机验收。",
    "mossmereName": "苔泽镇 · Mossmere",
    "mossmereGenre": "微缩城镇",
    "mossmereDesc": "俯瞰逐渐长大的奇幻小镇，观察居民和街道。全空间可转动桌景、暂停或继续时间。",
    "mossmere": "俯瞰有水道和建筑的苔泽镇",
    "mossmereShots": "查看截图：苔泽镇 · Mossmere",
    "open-shanshuiName": "Open 山水",
    "open-shanshuiGenre": "水墨观景",
    "open-shanshuiDesc": "在水墨山峦间自由飞行，或进入全空间，从固定观景点环顾层叠群山。",
    "open-shanshui": "墨色与淡彩交叠的山峦",
    "open-shanshuiShots": "查看截图：Open 山水",
    "sprite-stack-driveName": "像素叠层驾驶",
    "sprite-stack-driveGenre": "漂移驾驶",
    "sprite-stack-driveDesc": "驾驶像素小车穿过霓虹街和草甸。全空间是一座立体微缩赛道：捏住「前进」，横移手掌即可转向。",
    "sprite-stack-drive": "红色像素小车在草甸里行驶",
    "sprite-stack-driveShots": "查看截图：像素叠层驾驶",
    "keycap-courier-xrName": "键帽信使 XR",
    "keycap-courier-xrGenre": "平台跳跃",
    "keycap-courier-xrDesc": "跳过悬浮键帽、收集光点。全空间可以用同一只手捏合双箭头切换奔跑，再捏金色键跳跃。",
    "keycap-courier-xr": "一系列悬浮键帽构成跳跃路线",
    "keycap-courier-xrShots": "查看截图：键帽信使 XR",
    "stillwater-aquariumName": "静水鱼缸",
    "stillwater-aquariumGenre": "水族观赏",
    "stillwater-aquariumDesc": "放慢脚步，看鱼群穿过水草。轻点鱼缸让鱼群散开，水面泛起涟漪。",
    "stillwater-aquarium": "水草、石块和鱼群构成的鱼缸景观",
    "stillwater-aquariumShots": "查看截图：静水鱼缸",
    "citadel-downhillName": "城堡速降 · Bellows XR",
    "citadel-downhillGenre": "山地自行车",
    "citadel-downhillDesc": "沿 Bellows 赛道冲下山坡，穿过石拱。全空间捏合踩踏、倾斜双手转向；首版包含一条 410 米原版赛道。",
    "citadel-downhill": "石拱和松林之间的山地车下坡赛道",
    "citadel-downhillShots": "查看截图：城堡速降"
  },
  "zh-TW": {
    "draftNotice": "版本預覽：標為「待上線」的作品尚無公開頁面。",
    "draftPlay": "待上線",
    "desktopCapture": "桌面瀏覽器截圖",
    "hardwareTest": "待頭戴裝置驗收",
    "newPortsHelp": "請依遊戲頁上的指示操作。新的適配尚未經頭戴裝置實測。",
    "mossmereName": "苔澤鎮 · Mossmere",
    "mossmereGenre": "微縮城鎮",
    "mossmereDesc": "俯瞰逐漸成長的奇幻小鎮，觀察居民與街道。在全空間可轉動桌景、暫停或繼續時間。",
    "mossmere": "俯瞰有水道與建築的苔澤鎮",
    "mossmereShots": "查看截圖：苔澤鎮 · Mossmere",
    "open-shanshuiName": "Open 山水",
    "open-shanshuiGenre": "水墨觀景",
    "open-shanshuiDesc": "在水墨山巒間自由飛行，或進入全空間，從固定觀景點環顧層疊群山。",
    "open-shanshui": "墨色與淡彩交疊的山巒",
    "open-shanshuiShots": "查看截圖：Open 山水",
    "sprite-stack-driveName": "像素疊層駕駛",
    "sprite-stack-driveGenre": "甩尾駕駛",
    "sprite-stack-driveDesc": "駕駛像素小車穿過霓虹街與草甸。全空間是一座立體微縮賽道：捏住「前進」，橫移手掌即可轉向。",
    "sprite-stack-drive": "紅色像素小車在草甸上行駛",
    "sprite-stack-driveShots": "查看截圖：像素疊層駕駛",
    "keycap-courier-xrName": "鍵帽信使 XR",
    "keycap-courier-xrGenre": "平台跳躍",
    "keycap-courier-xrDesc": "跳過漂浮鍵帽、收集光點。全空間可用同一隻手捏合雙箭頭切換奔跑，再捏金色鍵跳躍。",
    "keycap-courier-xr": "一連串漂浮鍵帽構成跳躍路線",
    "keycap-courier-xrShots": "查看截圖：鍵帽信使 XR",
    "stillwater-aquariumName": "靜水魚缸",
    "stillwater-aquariumGenre": "水族觀賞",
    "stillwater-aquariumDesc": "放慢腳步，看魚群穿過水草。輕點魚缸讓魚群散開，水面泛起漣漪。",
    "stillwater-aquarium": "水草、石塊與魚群構成的魚缸景觀",
    "stillwater-aquariumShots": "查看截圖：靜水魚缸",
    "citadel-downhillName": "城堡速降 · Bellows XR",
    "citadel-downhillGenre": "登山單車",
    "citadel-downhillDesc": "沿 Bellows 賽道衝下山坡，穿過石拱。全空間用捏合踩踏、傾斜雙手轉向；首版包含一條 410 公尺原版賽道。",
    "citadel-downhill": "石拱和松林之間的登山單車下坡賽道",
    "citadel-downhillShots": "查看截圖：城堡速降"
  },
  "en": {
    "draftNotice": "Release preview: projects marked pending do not have public pages yet.",
    "draftPlay": "Pending release",
    "desktopCapture": "Desktop browser capture",
    "hardwareTest": "Headset test pending",
    "newPortsHelp": "Follow each game's own controls. The new adaptations have not yet been tested on a headset.",
    "mossmereName": "Mossmere",
    "mossmereGenre": "Miniature town",
    "mossmereDesc": "Watch a small fantasy town grow. In Full Space, rotate the tabletop view and pause or resume the simulation.",
    "mossmere": "Mossmere's buildings and waterways from above",
    "mossmereShots": "View screenshot: Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "Ink landscape",
    "open-shanshuiDesc": "Fly through layers of ink-painted mountains, or look around from fixed scenic viewpoints in Full Space.",
    "open-shanshui": "Mountains layered in ink and pale washes",
    "open-shanshuiShots": "View screenshot: Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "Drift driving",
    "sprite-stack-driveDesc": "Drift a pixel car through neon streets and meadows. In Full Space, pinch Forward and move your hand sideways to steer the car around the 3D miniature track.",
    "sprite-stack-drive": "A red pixel-art car driving through a meadow",
    "sprite-stack-driveShots": "View screenshot: Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "Platformer",
    "keycap-courier-xrDesc": "Jump across floating keycaps and collect sparks. In Full Space, pinch the double arrow to toggle running, then pinch the gold key to jump with the same hand.",
    "keycap-courier-xr": "Floating keycaps forming a platforming course",
    "keycap-courier-xrShots": "View screenshot: Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "Aquarium",
    "stillwater-aquariumDesc": "Watch fish swim through aquatic plants. Tap the tank to scatter the school and send ripples across the water.",
    "stillwater-aquarium": "An aquarium with fish, stones and aquatic plants",
    "stillwater-aquariumShots": "View screenshot: Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "Downhill biking",
    "citadel-downhillDesc": "Ride through stone arches on the Bellows trail. In Full Space, pinch to pedal and tilt both hands to steer. This edition includes one original 410 m trail.",
    "citadel-downhill": "A downhill bike trail among stone arches and pines",
    "citadel-downhillShots": "View screenshot: Citadel Downhill"
  },
  "fr": {
    "draftNotice": "Aperçu de publication : les projets signalés ne sont pas encore en ligne.",
    "draftPlay": "Publication à venir",
    "desktopCapture": "Capture sur ordinateur",
    "hardwareTest": "Essai sur casque à faire",
    "newPortsHelp": "Suivez les commandes indiquées sur chaque page. Les nouvelles adaptations n’ont pas encore été testées sur un casque.",
    "mossmereName": "Mossmere",
    "mossmereGenre": "Ville miniature",
    "mossmereDesc": "Observez une petite ville fantastique grandir. En mode immersif, faites tourner le décor et suspendez ou reprenez la simulation.",
    "mossmere": "Bâtiments et cours d’eau de Mossmere vus du ciel",
    "mossmereShots": "Voir la capture : Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "Paysage à l’encre",
    "open-shanshuiDesc": "Volez entre les montagnes peintes à l’encre ou contemplez-les depuis des points de vue fixes en immersion.",
    "open-shanshui": "Montagnes peintes à l’encre et au lavis",
    "open-shanshuiShots": "Voir la capture : Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "Conduite et drift",
    "sprite-stack-driveDesc": "Faites déraper une voiture pixelisée dans les rues au néon et les prairies. En immersion, pincez la commande d’avance, puis déplacez la main latéralement pour tourner sur le circuit miniature en 3D.",
    "sprite-stack-drive": "Une voiture rouge en pixel art traverse une prairie",
    "sprite-stack-driveShots": "Voir la capture : Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "Jeu de plateforme",
    "keycap-courier-xrDesc": "Sautez de touche en touche et collectez les étincelles. En immersion, pincez la double flèche pour activer ou arrêter la course, puis la touche dorée pour sauter de la même main.",
    "keycap-courier-xr": "Des touches flottantes forment un parcours",
    "keycap-courier-xrShots": "Voir la capture : Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "Aquarium",
    "stillwater-aquariumDesc": "Observez les poissons entre les plantes aquatiques. Touchez la vitre pour disperser le banc et faire onduler l’eau.",
    "stillwater-aquarium": "Un aquarium avec poissons, pierres et plantes aquatiques",
    "stillwater-aquariumShots": "Voir la capture : Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "VTT de descente",
    "citadel-downhillDesc": "Dévalez Bellows sous les arches de pierre. En plein espace, pincez pour pédaler et inclinez les deux mains pour tourner. Cette édition inclut une piste originale de 410 m.",
    "citadel-downhill": "Une piste de VTT entre arches de pierre et pins",
    "citadel-downhillShots": "Voir la capture : Citadel Downhill"
  },
  "ja": {
    "draftNotice": "公開前のプレビューです。「公開待ち」の作品はまだ公開されていません。",
    "draftPlay": "公開待ち",
    "desktopCapture": "ブラウザのスクリーンショット",
    "hardwareTest": "実機確認待ち",
    "newPortsHelp": "操作方法は各作品のページをご覧ください。新しい移植版はまだヘッドセット実機で確認していません。",
    "mossmereName": "Mossmere",
    "mossmereGenre": "ミニチュアの町",
    "mossmereDesc": "小さなファンタジーの町が育つ様子を観察。全空間ではジオラマを回転させ、時間を止めたり再開したりできます。",
    "mossmere": "建物と水路のある Mossmere を見下ろす",
    "mossmereShots": "スクリーンショットを見る：Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "水墨の風景",
    "open-shanshuiDesc": "水墨画のような山並みを飛び回るか、全空間の定点から風景を眺めましょう。",
    "open-shanshui": "墨と淡い色で描かれた幾重もの山",
    "open-shanshuiShots": "スクリーンショットを見る：Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "ドリフト走行",
    "sprite-stack-driveDesc": "ピクセルアートの車でネオン街や草原をドリフト。全空間では「前進」をつまみ、手を左右に動かして立体のミニコースを走れます。",
    "sprite-stack-drive": "草原を走る赤いピクセルアートの車",
    "sprite-stack-driveShots": "スクリーンショットを見る：Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "プラットフォームゲーム",
    "keycap-courier-xrDesc": "浮かぶキーを飛び移って光を集めましょう。全空間では同じ手で二重矢印をつまんで走り、金色のキーをつまんでジャンプできます。",
    "keycap-courier-xr": "浮かぶキーが連なるジャンプコース",
    "keycap-courier-xrShots": "スクリーンショットを見る：Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "アクアリウム",
    "stillwater-aquariumDesc": "水草の間を泳ぐ魚をゆっくり観察。水槽に触れると魚が散り、水面に波紋が広がります。",
    "stillwater-aquarium": "魚や石、水草が見える水槽",
    "stillwater-aquariumShots": "スクリーンショットを見る：Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "ダウンヒル MTB",
    "citadel-downhillDesc": "石のアーチを抜けて Bellows の坂を下ろう。フルスペースではピンチでペダルをこぎ、両手を傾けて旋回。原作の 410 m コースを1本収録。",
    "citadel-downhill": "石のアーチと松林に囲まれた下りコース",
    "citadel-downhillShots": "スクリーンショットを見る：Citadel Downhill"
  },
  "de": {
    "draftNotice": "Veröffentlichungsvorschau: Markierte Projekte haben noch keine öffentliche Seite.",
    "draftPlay": "Noch nicht veröffentlicht",
    "desktopCapture": "Aufnahme im Desktop-Browser",
    "hardwareTest": "Headset-Test steht aus",
    "newPortsHelp": "Die Steuerung steht auf jeder Spielseite. Die neuen Adaptionen wurden noch nicht auf dem Headset getestet.",
    "mossmereName": "Mossmere",
    "mossmereGenre": "Miniaturstadt",
    "mossmereDesc": "Beobachte, wie eine kleine Fantasiestadt wächst. Im immersiven Modus kannst du das Diorama drehen und die Simulation pausieren oder fortsetzen.",
    "mossmere": "Mossmeres Gebäude und Wasserläufe von oben",
    "mossmereShots": "Bild ansehen: Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "Tuschelandschaft",
    "open-shanshuiDesc": "Fliege durch mit Tusche gemalte Berge oder genieße die Aussicht im immersiven Modus von festen Standpunkten.",
    "open-shanshui": "Bergschichten in Tusche und sanften Farben",
    "open-shanshuiShots": "Bild ansehen: Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "Drift-Spiel",
    "sprite-stack-driveDesc": "Drifte mit dem Pixelauto durch Neonstraßen und Wiesen. Im immersiven Modus hältst du „Vorwärts“ mit einer Pinch-Geste und bewegst die Hand seitlich, um auf der 3D-Miniaturstrecke zu lenken.",
    "sprite-stack-drive": "Ein rotes Pixelauto fährt über eine Wiese",
    "sprite-stack-driveShots": "Bild ansehen: Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "Jump ’n’ Run",
    "keycap-courier-xrDesc": "Springe über schwebende Tastenkappen und sammle Funken. Im immersiven Modus schaltest du den Lauf per Pinch am Doppelpfeil ein oder aus und springst mit derselben Hand über die goldene Taste.",
    "keycap-courier-xr": "Schwebende Tastenkappen bilden einen Parcours",
    "keycap-courier-xrShots": "Bild ansehen: Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "Aquarium",
    "stillwater-aquariumDesc": "Sieh den Fischen zwischen Wasserpflanzen zu. Tippe das Becken an, um den Schwarm aufzuscheuchen und Wellen auszulösen.",
    "stillwater-aquarium": "Aquarium mit Fischen, Steinen und Wasserpflanzen",
    "stillwater-aquariumShots": "Bild ansehen: Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "Downhill-Mountainbike",
    "citadel-downhillDesc": "Fahre auf der Bellows-Strecke durch Steinbögen. Im Vollraum trittst du per Pinch und lenkst durch Neigen beider Hände. Enthält eine 410 m lange Originalstrecke.",
    "citadel-downhill": "Eine Abfahrtsstrecke zwischen Steinbögen und Kiefern",
    "citadel-downhillShots": "Bild ansehen: Citadel Downhill"
  },
  "es": {
    "draftNotice": "Vista previa: los proyectos marcados como pendientes aún no tienen página pública.",
    "draftPlay": "Publicación pendiente",
    "desktopCapture": "Captura del navegador de escritorio",
    "hardwareTest": "Pendiente de probar en el visor",
    "newPortsHelp": "Sigue los controles de cada página. Las adaptaciones nuevas aún no se han probado con un visor.",
    "mossmereName": "Mossmere",
    "mossmereGenre": "Pueblo en miniatura",
    "mossmereDesc": "Observa cómo crece un pequeño pueblo fantástico. En modo inmersivo, gira el diorama y pausa o reanuda la simulación.",
    "mossmere": "Edificios y canales de Mossmere vistos desde arriba",
    "mossmereShots": "Ver captura: Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "Paisaje a tinta",
    "open-shanshuiDesc": "Vuela entre montañas pintadas a tinta o disfruta del paisaje desde miradores fijos en modo inmersivo.",
    "open-shanshui": "Capas de montañas dibujadas con tinta y colores suaves",
    "open-shanshuiShots": "Ver captura: Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "Conducción con derrapes",
    "sprite-stack-driveDesc": "Derrapa con un coche de píxeles por calles de neón y prados. En modo inmersivo, mantén el gesto de pinza sobre Avanzar y mueve la mano hacia los lados para girar en el circuito en miniatura 3D.",
    "sprite-stack-drive": "Un coche rojo de píxeles atraviesa un prado",
    "sprite-stack-driveShots": "Ver captura: Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "Plataformas",
    "keycap-courier-xrDesc": "Salta de tecla en tecla y recoge chispas. En modo inmersivo, activa o detén la carrera con un gesto de pinza sobre la flecha doble y salta con la tecla dorada usando la misma mano.",
    "keycap-courier-xr": "Un circuito de plataformas formado por teclas flotantes",
    "keycap-courier-xrShots": "Ver captura: Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "Acuario",
    "stillwater-aquariumDesc": "Mira a los peces nadar entre plantas acuáticas. Toca el acuario para dispersar el banco y crear ondas en el agua.",
    "stillwater-aquarium": "Acuario con peces, rocas y plantas acuáticas",
    "stillwater-aquariumShots": "Ver captura: Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "Ciclismo de descenso",
    "citadel-downhillDesc": "Baja por Bellows entre arcos de piedra. En espacio completo, pellizca para pedalear e inclina ambas manos para girar. Incluye una pista original de 410 m.",
    "citadel-downhill": "Una pista de descenso entre arcos de piedra y pinos",
    "citadel-downhillShots": "Ver captura: Citadel Downhill"
  },
  "ko": {
    "draftNotice": "출시 미리보기입니다. 출시 대기 표시가 있는 작품은 아직 공개되지 않았습니다.",
    "draftPlay": "출시 대기",
    "desktopCapture": "데스크톱 브라우저 캡처",
    "hardwareTest": "헤드셋 실기 확인 대기",
    "newPortsHelp": "각 작품 페이지의 조작법을 참고하세요. 새 이식판은 아직 헤드셋 실기 테스트를 거치지 않았습니다.",
    "mossmereName": "Mossmere",
    "mossmereGenre": "미니어처 마을",
    "mossmereDesc": "작은 판타지 마을이 자라는 모습을 지켜보세요. 전체 공간에서는 디오라마를 돌리고 시뮬레이션을 멈추거나 다시 시작할 수 있습니다.",
    "mossmere": "위에서 내려다본 Mossmere의 건물과 수로",
    "mossmereShots": "스크린샷 보기: Mossmere",
    "open-shanshuiName": "Open Shanshui",
    "open-shanshuiGenre": "수묵 풍경",
    "open-shanshuiDesc": "수묵화 속 산 사이를 날거나, 전체 공간의 고정된 전망대에서 풍경을 감상하세요.",
    "open-shanshui": "먹과 옅은 색으로 그린 겹겹의 산",
    "open-shanshuiShots": "스크린샷 보기: Open Shanshui",
    "sprite-stack-driveName": "Sprite Stack Drive",
    "sprite-stack-driveGenre": "드리프트 주행",
    "sprite-stack-driveDesc": "픽셀 자동차로 네온 거리와 초원을 달리세요. 전체 공간의 입체 미니어처 트랙에서는 전진 버튼을 집은 채 손을 좌우로 움직여 방향을 바꿀 수 있습니다.",
    "sprite-stack-drive": "초원을 달리는 빨간 픽셀 자동차",
    "sprite-stack-driveShots": "스크린샷 보기: Sprite Stack Drive",
    "keycap-courier-xrName": "Keycap Courier XR",
    "keycap-courier-xrGenre": "플랫포머",
    "keycap-courier-xrDesc": "떠 있는 키캡을 뛰어넘어 빛을 모으세요. 전체 공간에서는 같은 손으로 이중 화살표를 집어 달리기를 전환하고 금색 키를 집어 점프할 수 있습니다.",
    "keycap-courier-xr": "공중에 떠 있는 키캡 발판 코스",
    "keycap-courier-xrShots": "스크린샷 보기: Keycap Courier XR",
    "stillwater-aquariumName": "Stillwater Aquarium",
    "stillwater-aquariumGenre": "수족관",
    "stillwater-aquariumDesc": "수초 사이를 헤엄치는 물고기를 관찰하세요. 수조를 터치하면 물고기가 흩어지고 물결이 퍼집니다.",
    "stillwater-aquarium": "물고기, 돌, 수초가 있는 수족관",
    "stillwater-aquariumShots": "스크린샷 보기: Stillwater Aquarium",
    "citadel-downhillName": "Citadel Downhill · Bellows XR",
    "citadel-downhillGenre": "다운힐 자전거",
    "citadel-downhillDesc": "돌 아치를 지나 Bellows 코스를 달리세요. 전체 공간에서 손가락을 모아 페달을 밟고 두 손을 기울여 조향합니다. 원작의 410m 코스 하나를 담았습니다.",
    "citadel-downhill": "돌 아치와 소나무 사이의 다운힐 코스",
    "citadel-downhillShots": "스크린샷 보기: Citadel Downhill"
  }
};
for (const locale of Object.keys(portMessages)) Object.assign(messages[locale], portMessages[locale]);

const picker = document.querySelector('#language');
const preferenceKey = 'picopako.language';
let language;

function systemLanguage() {
  for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const [base, ...parts] = tag.toLowerCase().split('-');
    if (base === 'zh') {
      if (parts.includes('hans')) return 'zh-CN';
      return parts.some(part => ['hant', 'tw', 'hk', 'mo'].includes(part)) ? 'zh-TW' : 'zh-CN';
    }
    if (Object.hasOwn(messages, base)) return base;
  }
  return 'en';
}

function languageName(code) {
  return picker.querySelector('option[value="' + code + '"]').textContent;
}

function translate() {
  const system = systemLanguage();
  language = picker.value === 'auto' ? system : picker.value;
  const copy = messages[language];
  document.documentElement.lang = language;
  document.title = 'PicoPako · PICO Space Pro ' + copy.title;
  document.querySelector('meta[name="description"]').content = copy.tagline + ' ' + copy.coaster + ' · ' + copy.rallyName;
  for (const el of texts) el.textContent = copy[el.dataset.text];
  for (const el of images) el.alt = copy[el.dataset.alt];
  for (const el of labels) {
    const value = copy[el.dataset.label];
    el.setAttribute('aria-label', value);
    if (el.hasAttribute('title')) el.title = value;
  }
  picker.parentElement.querySelector('span').textContent = languageName(language);
  picker.options[0].textContent = copy.auto + ' (' + languageName(system) + ')';
}

try {
  const saved = localStorage.getItem(preferenceKey);
  if (Object.hasOwn(messages, saved)) picker.value = saved;
} catch { /* Browser storage may be disabled. */ }
picker.onchange = () => {
  translate();
  try {
    if (picker.value === 'auto') localStorage.removeItem(preferenceKey);
    else localStorage.setItem(preferenceKey, picker.value);
  } catch { /* The selection still works for this visit. */ }
};
window.addEventListener('languagechange', translate);
translate();
picker.parentElement.hidden = false;
