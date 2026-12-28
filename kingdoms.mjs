// Age of Kingdoms: independent settlements, dynamic wars, soft protectorates,
// kingdom armies, heraldic flags, and the full-screen political map.

export const KINGDOM_NAMES = [
  ["Флиниган", "Flinigan"], ["Вальден", "Walden"], ["Кейрн", "Kairn"], ["Остер", "Oster"],
  ["Бранден", "Branden"], ["Морейн", "Moraine"], ["Торвальд", "Torvald"], ["Вестмар", "Westmar"],
  ["Альдер", "Alder"], ["Ровен", "Rowen"], ["Греймор", "Greymore"], ["Корвин", "Corvin"],
  ["Сторм", "Storm"], ["Дарен", "Daren"], ["Харт", "Hart"], ["Сольвей", "Solvay"],
  ["Кальдер", "Calder"], ["Тарн", "Tarn"], ["Веймар", "Weimar"], ["Лорен", "Loren"],
  ["Хальстен", "Halsten"], ["Берген", "Bergen"], ["Эштон", "Ashton"], ["Морден", "Morden"],
  ["Дорн", "Dorn"], ["Кастель", "Castel"], ["Верден", "Verden"], ["Ривен", "Riven"],
  ["Сорен", "Soren"], ["Гаррик", "Garrick"], ["Норден", "Norden"], ["Фалькон", "Falcon"],
  ["Арден", "Arden"], ["Бретон", "Breton"], ["Линден", "Linden"], ["Марвен", "Marven"],
  ["Орен", "Oren"], ["Сейбл", "Sable"], ["Тейлор", "Taylor"], ["Вандер", "Vander"],
  ["Ульрих", "Ulrich"], ["Хейвен", "Haven"], ["Зольден", "Zolden"], ["Крейг", "Craig"],
  ["Балмор", "Balmor"], ["Даск", "Dusk"], ["Ирвин", "Irwin"], ["Кельвин", "Kelvin"],
  ["Люцерн", "Lucerne"], ["Меридан", "Meridan"], ["Новак", "Novak"], ["Орлов", "Orlov"],
  ["Прайс", "Price"], ["Равен", "Raven"], ["Сталь", "Stahl"], ["Томас", "Thomas"],
  ["Фаррен", "Farren"], ["Шторм", "Shtorm"], ["Эйден", "Aiden"], ["Ярвик", "Yarvik"],
  ["Авалон", "Avalon"], ["Аверин", "Averin"], ["Агнар", "Agnar"], ["Адрик", "Adric"],
  ["Айвен", "Iven"], ["Аларик", "Alaric"], ["Албан", "Alban"], ["Альбион", "Albion"],
  ["Альвар", "Alvar"], ["Альдор", "Aldor"], ["Альмар", "Almar"], ["Альтен", "Alten"],
  ["Амбер", "Amber"], ["Амброз", "Ambrose"], ["Анвин", "Anwin"], ["Андер", "Ander"],
  ["Андор", "Andor"], ["Анжу", "Anjou"], ["Ансельм", "Anselm"], ["Антор", "Antor"],
  ["Арвальд", "Arvald"], ["Аргон", "Argon"], ["Арлан", "Arlan"], ["Арлон", "Arlon"],
  ["Армор", "Armor"], ["Арнольд", "Arnold"], ["Артур", "Arthur"], ["Аскан", "Askan"],
  ["Астор", "Astor"], ["Астрид", "Astrid"], ["Атлан", "Atlan"], ["Аурен", "Auren"],
  ["Баден", "Baden"], ["Байрон", "Byron"], ["Балдер", "Balder"], ["Балтон", "Balton"],
  ["Бангор", "Bangor"], ["Барден", "Barden"], ["Барнет", "Barnet"], ["Барон", "Baron"],
  ["Бастиан", "Bastian"], ["Белград", "Belgrad"], ["Белмонт", "Belmont"], ["Белфорт", "Belfort"],
  ["Бервик", "Berwick"], ["Бернар", "Bernar"], ["Бертон", "Berton"], ["Биркен", "Birken"],
  ["Блейн", "Blaine"], ["Болдуин", "Baldwin"], ["Болтон", "Bolton"], ["Бордер", "Border"],
  ["Борин", "Borin"], ["Борланд", "Borland"], ["Босвел", "Boswell"], ["Бравен", "Braven"],
  ["Бранд", "Brand"], ["Бреден", "Breden"], ["Бремен", "Bremen"], ["Брент", "Brent"],
  ["Бриггс", "Briggs"], ["Бридон", "Bridon"], ["Брион", "Brion"], ["Броган", "Brogan"],
  ["Брок", "Brock"], ["Брон", "Bron"], ["Бруно", "Bruno"], ["Брюгге", "Bruges"],
  ["Валент", "Valent"], ["Валери", "Valery"], ["Валмор", "Valmor"], ["Валтор", "Valtor"],
  ["Варвик", "Warwick"], ["Варден", "Warden"], ["Варин", "Varin"], ["Варна", "Varna"],
  ["Вега", "Vega"], ["Велен", "Velen"], ["Велмар", "Velmar"], ["Велтон", "Velton"],
  ["Венед", "Vened"], ["Вермонт", "Vermont"], ["Вернон", "Vernon"], ["Верон", "Veron"],
  ["Вестер", "Wester"], ["Виборг", "Viborg"], ["Виктор", "Victor"], ["Вильден", "Wilden"],
  ["Виндер", "Winder"], ["Винзор", "Windsor"], ["Вирен", "Viren"], ["Вискар", "Viskar"],
  ["Волден", "Wolden"], ["Волмар", "Volmar"], ["Ворден", "Worden"], ["Ворен", "Voren"],
  ["Гавейн", "Gawain"], ["Гален", "Galen"], ["Галлар", "Gallar"], ["Галтон", "Galton"],
  ["Гамбург", "Hamburg"], ["Ганза", "Hansa"], ["Гарден", "Garden"], ["Гарлен", "Garlen"],
  ["Гарнет", "Garnet"], ["Гарон", "Garon"], ["Гартон", "Garton"], ["Гастон", "Gaston"],
  ["Гельдер", "Gelder"], ["Генрих", "Henrik"], ["Гент", "Ghent"], ["Герман", "Herman"],
  ["Гидеон", "Gideon"], ["Гилберт", "Gilbert"], ["Глазго", "Glasgow"], ["Гленн", "Glenn"],
  ["Годвин", "Godwin"], ["Голден", "Golden"], ["Гордон", "Gordon"], ["Горен", "Goren"],
  ["Готард", "Gotthard"], ["Грант", "Grant"], ["Грегор", "Gregor"], ["Грей", "Grey"],
  ["Грейсон", "Grayson"], ["Грим", "Grim"], ["Гросс", "Gross"], ["Густав", "Gustav"],
  ["Даллас", "Dallas"], ["Далтон", "Dalton"], ["Дамир", "Damir"], ["Данбар", "Dunbar"],
  ["Данвер", "Danver"], ["Данкан", "Duncan"], ["Данте", "Dante"], ["Дарвин", "Darwin"],
  ["Дарион", "Darion"], ["Дарлен", "Darlen"], ["Дармонт", "Darmont"], ["Девон", "Devon"],
  ["Дельмар", "Delmar"], ["Денвер", "Denver"], ["Дерби", "Derby"], ["Дерик", "Derrick"],
  ["Джерси", "Jersey"], ["Довер", "Dover"], ["Долмар", "Dolmar"], ["Доминик", "Dominic"],
  ["Дональд", "Donald"], ["Дорсет", "Dorset"], ["Дортон", "Dorton"], ["Драган", "Dragan"],
  ["Дрейк", "Drake"], ["Дрезден", "Dresden"], ["Дублин", "Dublin"], ["Дюран", "Duran"],
  ["Зальц", "Salz"], ["Зандер", "Zander"], ["Зигфрид", "Siegfried"], ["Зоран", "Zoran"],
  ["Ивейн", "Ywain"], ["Ивор", "Ivor"], ["Идрик", "Idric"], ["Ильмар", "Ilmar"],
  ["Ингвар", "Ingvar"], ["Ингрид", "Ingrid"], ["Инсбрук", "Innsbruck"], ["Иоганн", "Johann"],
  ["Истар", "Istar"], ["Йорен", "Yoren"], ["Йорик", "Yorick"], ["Йорк", "York"],
  ["Кавен", "Caven"], ["Кадир", "Kadir"], ["Казимир", "Casimir"], ["Кайзер", "Kaiser"],
  ["Кайлен", "Kaelen"], ["Калеб", "Caleb"], ["Каллен", "Callen"], ["Камбер", "Camber"],
  ["Камелот", "Camelot"], ["Кантон", "Canton"], ["Карден", "Carden"], ["Карлайл", "Carlisle"],
  ["Карлов", "Karlov"], ["Кармар", "Karmar"], ["Карстен", "Karsten"], ["Картер", "Carter"],
  ["Каспар", "Kaspar"], ["Кассиан", "Cassian"], ["Кедрин", "Cedrin"], ["Кейден", "Cayden"],
  ["Келли", "Kelly"], ["Келмор", "Kelmor"], ["Келтон", "Kelton"], ["Кембридж", "Cambridge"],
  ["Кендалл", "Kendall"], ["Кеннет", "Kenneth"], ["Кент", "Kent"], ["Кервин", "Kerwin"],
  ["Керн", "Kern"], ["Кестрел", "Kestrel"], ["Киллиан", "Killian"], ["Кингсли", "Kingsley"],
  ["Киран", "Kieran"], ["Кларенс", "Clarence"], ["Клауд", "Claude"], ["Клермон", "Clermont"],
  ["Клифтон", "Clifton"], ["Кобленц", "Koblenz"], ["Кобург", "Coburg"], ["Кольмар", "Colmar"],
  ["Конрад", "Konrad"], ["Корби", "Corby"], ["Корделл", "Cordell"], ["Кордон", "Cordon"],
  ["Корнел", "Cornel"], ["Корсар", "Corsar"], ["Кортен", "Korten"], ["Краков", "Krakow"],
  ["Крамер", "Kramer"], ["Кресент", "Crescent"], ["Кристен", "Kristen"], ["Кромвел", "Cromwell"],
  ["Кронос", "Kronos"], ["Кроули", "Crowley"], ["Курланд", "Kurland"], ["Кэмерон", "Cameron"],
  ["Лавен", "Laven"], ["Лазарь", "Lazar"], ["Лайон", "Lyon"], ["Ландер", "Lander"],
  ["Ланкаст", "Lancast"], ["Лансель", "Lancel"], ["Ларсен", "Larsen"], ["Лауренц", "Laurenz"],
  ["Леандр", "Leander"], ["Леви", "Levi"], ["Лестер", "Lester"], ["Ливер", "Liver"],
  ["Лидс", "Leeds"], ["Лимар", "Limar"], ["Линкольн", "Lincoln"], ["Лион", "Lion"],
  ["Логан", "Logan"], ["Локвуд", "Lockwood"], ["Ломар", "Lomar"], ["Лондон", "London"],
  ["Лордэн", "Lorden"], ["Лотар", "Lothar"], ["Лука", "Luka"], ["Любек", "Lubeck"],
  ["Людвиг", "Ludwig"], ["Люксем", "Luxem"], ["Магнус", "Magnus"], ["Майнц", "Mainz"],
  ["Малверн", "Malvern"], ["Малкольм", "Malcolm"], ["Мальборк", "Malbork"], ["Мангейм", "Mannheim"],
  ["Мандер", "Mander"], ["Марбург", "Marburg"], ["Мардон", "Mardon"], ["Марион", "Marion"],
  ["Маркус", "Marcus"], ["Марлоу", "Marlowe"], ["Марсель", "Marseille"], ["Мартен", "Marten"],
  ["Маршал", "Marshal"], ["Матиас", "Mathias"], ["Мелборн", "Melborn"], ["Мелвин", "Melvin"],
  ["Мерлин", "Merlin"], ["Мерсер", "Mercer"], ["Мертон", "Merton"], ["Милан", "Milan"],
  ["Милтон", "Milton"], ["Миран", "Miran"], ["Монблан", "Montblan"], ["Монро", "Monroe"],
  ["Монфор", "Montfort"], ["Моравия", "Moravia"], ["Морган", "Morgan"], ["Морланд", "Morland"],
  ["Моррис", "Morris"], ["Мортон", "Morton"], ["Мюнстер", "Munster"], ["Наварра", "Navarra"],
  ["Нанси", "Nancy"], ["Нант", "Nantes"], ["Нарва", "Narva"], ["Нардон", "Nardon"],
  ["Нассау", "Nassau"], ["Невилл", "Neville"], ["Нельсон", "Nelson"], ["Нестор", "Nestor"],
  ["Николас", "Nicholas"], ["Нильсен", "Nielsen"], ["Норберт", "Norbert"], ["Норвич", "Norwich"],
  ["Норман", "Norman"], ["Нортон", "Norton"], ["Норфолк", "Norfolk"], ["Ньюпорт", "Newport"],
  ["Оберон", "Oberon"], ["Оден", "Oden"], ["Оксфорд", "Oxford"], ["Олаф", "Olaf"],
  ["Олбан", "Olban"], ["Олден", "Olden"], ["Оливер", "Oliver"], ["Олмер", "Olmer"],
  ["Олтон", "Olton"], ["Омар", "Omar"], ["Онслоу", "Onslow"], ["Оранж", "Orange"],
  ["Орвик", "Orvik"], ["Орлан", "Orlan"], ["Орлеан", "Orleans"], ["Ормонд", "Ormond"],
  ["Осборн", "Osborn"], ["Освальд", "Oswald"], ["Оскар", "Oscar"], ["Осрик", "Osric"],
  ["Остин", "Austin"], ["Остранд", "Ostrand"], ["Отто", "Otto"], ["Палмер", "Palmer"],
  ["Паркер", "Parker"], ["Парма", "Parma"], ["Пассау", "Passau"], ["Патрик", "Patrick"],
  ["Пембрук", "Pembroke"], ["Перси", "Percy"], ["Перт", "Perth"], ["Пикард", "Picard"],
  ["Плимут", "Plymouth"], ["Портер", "Porter"], ["Прага", "Prague"], ["Престон", "Preston"],
  ["Прованс", "Provence"], ["Пруссия", "Prussia"], ["Рагнар", "Ragnar"], ["Радмир", "Radmir"],
  ["Радомир", "Radomir"], ["Райдер", "Ryder"], ["Райлен", "Rylen"], ["Раймонд", "Raymond"],
  ["Райнер", "Rainer"], ["Ральф", "Ralph"], ["Рамсей", "Ramsay"], ["Рандаль", "Randal"],
  ["Ратбор", "Ratbor"], ["Реген", "Regen"], ["Регина", "Regina"], ["Редвуд", "Redwood"],
  ["Редклиф", "Redcliff"], ["Редмонд", "Redmond"], ["Рейвен", "Rayven"], ["Реймс", "Reims"],
  ["Рейнард", "Reynard"], ["Рейнолд", "Reynold"], ["Рейхен", "Reichen"], ["Рембран", "Rembran"],
  ["Ренар", "Renar"], ["Ренвик", "Renwick"], ["Рендел", "Rendel"], ["Ренн", "Rennes"],
  ["Рига", "Riga"], ["Риддик", "Riddick"], ["Ричмонд", "Richmond"], ["Ричард", "Richard"],
  ["Роберт", "Robert"], ["Роган", "Rogan"], ["Родерик", "Roderick"], ["Роджер", "Roger"],
  ["Роланд", "Roland"], ["Рольф", "Rolf"], ["Роман", "Roman"], ["Ромео", "Romeo"],
  ["Рональд", "Ronald"], ["Росвел", "Roswell"], ["Росток", "Rostock"], ["Рочест", "Rochest"],
  ["Руан", "Rouen"], ["Рубен", "Ruben"], ["Рудольф", "Rudolf"], ["Руперт", "Rupert"],
  ["Руслан", "Ruslan"], ["Рутгер", "Rutger"], ["Савойя", "Savoy"], ["Саксон", "Saxon"],
  ["Салерно", "Salerno"], ["Салмон", "Salmon"], ["Саммер", "Summer"], ["Сандер", "Sander"],
  ["Сандор", "Sandor"], ["Санфорд", "Sanford"], ["Саргон", "Sargon"], ["Сассекс", "Sussex"],
  ["Свен", "Sven"], ["Северин", "Severin"], ["Седрик", "Cedric"], ["Селвин", "Selwyn"],
  ["Селдон", "Seldon"], ["Селтик", "Celtic"], ["Сенека", "Seneca"], ["Сигурд", "Sigurd"],
  ["Сидней", "Sidney"], ["Сиена", "Siena"], ["Сильван", "Sylvan"], ["Симон", "Simon"],
  ["Синклер", "Sinclair"], ["Скотт", "Scott"], ["Слейтер", "Slater"], ["Солбер", "Solber"],
  ["Солден", "Solden"], ["Солмар", "Solmar"], ["Сомерс", "Somers"], ["Сорель", "Sorel"],
  ["Спенсер", "Spencer"], ["Стаффор", "Staffor"], ["Стенли", "Stanley"], ["Стефан", "Stefan"],
  ["Стирлин", "Stirlin"], ["Стоктон", "Stockton"], ["Стоун", "Stone"], ["Страсб", "Strasb"],
  ["Стюарт", "Stuart"], ["Суррей", "Surrey"], ["Сэндвич", "Sandwich"], ["Табор", "Tabor"],
  ["Тайвин", "Tywin"], ["Тайлер", "Tyler"], ["Тайрон", "Tyrone"], ["Талбот", "Talbot"],
  ["Таллин", "Tallinn"], ["Талмар", "Talmar"], ["Танкред", "Tancred"], ["Тарвик", "Tarvik"],
  ["Тардис", "Tardis"], ["Тарлен", "Tarlen"], ["Тармонт", "Tarmont"], ["Тартар", "Tartar"],
  ["Тевтон", "Teuton"], ["Теодор", "Theodor"], ["Теорис", "Theoris"], ["Тироль", "Tyrol"],
  ["Тобиас", "Tobias"], ["Толедо", "Toledo"], ["Томсон", "Thomson"], ["Торбин", "Torbin"],
  ["Торгау", "Torgau"], ["Торден", "Torden"], ["Торин", "Thorin"], ["Торн", "Thorn"],
  ["Торнтон", "Thornton"], ["Торстен", "Torsten"], ["Травис", "Travis"], ["Трент", "Trent"],
  ["Тревор", "Trevor"], ["Трир", "Trier"], ["Тристан", "Tristan"], ["Тулуза", "Toulouse"],
  ["Турин", "Turin"], ["Тюдор", "Tudor"], ["Тюринг", "Thuring"], ["Уайт", "White"],
  ["Уилсон", "Wilson"], ["Уилтон", "Wilton"], ["Уиндем", "Wyndham"], ["Уинстон", "Winston"],
  ["Уинтер", "Winter"], ["Уиррал", "Wirral"], ["Ульстер", "Ulster"], ["Умбрия", "Umbria"],
  ["Уолтер", "Walter"], ["Уолтон", "Walton"], ["Уоррен", "Warren"], ["Уотер", "Water"],
  ["Урбино", "Urbino"], ["Утрехт", "Utrecht"], ["Уэссекс", "Wessex"], ["Фабиан", "Fabian"],
  ["Фалмер", "Falmer"], ["Фалмут", "Falmouth"], ["Фалтон", "Falton"], ["Фармер", "Farmer"],
  ["Фарн", "Farn"], ["Феликс", "Felix"], ["Фенвик", "Fenwick"], ["Фентон", "Fenton"],
  ["Фердина", "Ferdina"], ["Фернан", "Fernan"], ["Феррара", "Ferrara"], ["Филипп", "Philip"],
  ["Финли", "Finley"], ["Финн", "Finn"], ["Фишер", "Fisher"], ["Фландр", "Flander"],
  ["Флеминг", "Fleming"], ["Флетчер", "Fletcher"], ["Флинт", "Flint"], ["Флорен", "Floren"],
  ["Фолкнер", "Faulkner"], ["Фолькер", "Volker"], ["Форд", "Ford"], ["Форман", "Forman"],
  ["Форстер", "Forster"], ["Фостер", "Foster"], ["Франк", "Frank"], ["Фрейзер", "Fraser"],
  ["Фрейя", "Freya"], ["Фридрих", "Friedrich"], ["Фризия", "Frisia"], ["Фримонт", "Fremont"],
  ["Фултон", "Fulton"], ["Хаген", "Hagen"], ["Хадсон", "Hudson"], ["Хайленд", "Highland"],
  ["Хайнрих", "Heinrich"], ["Халбер", "Halber"], ["Халден", "Halden"], ["Халл", "Hall"],
  ["Халмар", "Halmar"], ["Хальвор", "Halvor"], ["Хаммер", "Hammer"], ["Ханно", "Hanno"],
  ["Хантер", "Hunter"], ["Харбор", "Harbor"], ["Харви", "Harvey"], ["Харден", "Harden"],
  ["Харди", "Hardy"], ["Харлан", "Harlan"], ["Харлоу", "Harlow"], ["Хармон", "Harmon"],
  ["Харпер", "Harper"], ["Харрис", "Harris"], ["Харроу", "Harrow"], ["Хартфор", "Hartfor"],
  ["Хастинг", "Hasting"], ["Хедвига", "Hedwig"], ["Хейден", "Hayden"], ["Хейл", "Hale"],
  ["Хектор", "Hector"], ["Хелль", "Hell"], ["Хелм", "Helm"], ["Хендон", "Hendon"],
  ["Херберт", "Herbert"], ["Херфорд", "Herford"], ["Хессен", "Hessen"], ["Хильде", "Hilde"],
  ["Ховард", "Howard"], ["Хоган", "Hogan"], ["Холден", "Holden"], ["Холланд", "Holland"],
  ["Холмс", "Holmes"], ["Холт", "Holt"], ["Хорват", "Horvat"], ["Хорн", "Horn"],
  ["Хортон", "Horton"], ["Хьюберт", "Hubert"], ["Хьюго", "Hugo"], ["Цвикау", "Zwickau"],
  ["Цезарь", "Caesar"], ["Целль", "Zell"], ["Цербст", "Zerbst"], ["Циттау", "Zittau"],
  ["Цюрих", "Zurich"], ["Чарльз", "Charles"], ["Честер", "Chester"], ["Швабия", "Swabia"],
  ["Шверин", "Schwerin"], ["Шеффилд", "Sheffield"], ["Шлезвиг", "Schleswig"], ["Шпайер", "Speyer"],
  ["Штайн", "Stein"], ["Штирия", "Styria"], ["Штраус", "Strauss"], ["Штутг", "Stuttg"],
  ["Эбер", "Eber"], ["Эвальд", "Ewald"], ["Эван", "Evan"], ["Эверест", "Everest"],
  ["Эверин", "Everin"], ["Эгберт", "Egbert"], ["Эдгар", "Edgar"], ["Эдвин", "Edwin"],
  ["Эдинб", "Edinb"], ["Эдмонд", "Edmond"], ["Эдуард", "Edward"], ["Эйвар", "Eivar"],
  ["Эйнар", "Einar"], ["Эйрик", "Eirik"], ["Эйр", "Ayr"], ["Экхарт", "Eckhart"],
  ["Элвин", "Elwin"], ["Элден", "Elden"], ["Элдрик", "Eldric"], ["Элиас", "Elias"],
  ["Элиот", "Eliot"], ["Эллард", "Ellard"], ["Эллис", "Ellis"], ["Элмар", "Elmar"],
  ["Элтон", "Elton"], ["Эльба", "Elba"], ["Эльзас", "Alsace"], ["Эмерик", "Emeric"],
  ["Эмиль", "Emil"], ["Эммерих", "Emmerich"], ["Энгель", "Engel"], ["Эндер", "Ender"],
  ["Эндрю", "Andrew"], ["Энрис", "Enris"], ["Энфилд", "Enfield"], ["Эрвин", "Erwin"],
  ["Эрден", "Erden"], ["Эрик", "Erik"], ["Эрланг", "Erlang"], ["Эрнест", "Ernest"],
  ["Эрфурт", "Erfurt"], ["Эссекс", "Essex"], ["Эстер", "Ester"], ["Этвуд", "Atwood"],
  ["Этель", "Ethel"], ["Эшби", "Ashby"], ["Эшленд", "Ashland"], ["Эшфорд", "Ashford"],
  ["Юбер", "Huber"], ["Юлиан", "Julian"], ["Юлиус", "Julius"], ["Юрген", "Jurgen"],
  ["Юстиан", "Justian"], ["Ютланд", "Jutland"], ["Якоб", "Jakob"], ["Янсен", "Jansen"],
  ["Ярден", "Yarden"], ["Ярл", "Yarl"], ["Ярослав", "Yaroslav"], ["Яромир", "Yaromir"],
];

// Single-word royal syllable generator (fallback once the curated pool is exhausted).
const NAME_HEADS = [
  ["Ал", "Al"], ["Ар", "Ar"], ["Бал", "Bal"], ["Бел", "Bel"], ["Бер", "Ber"],
  ["Бор", "Bor"], ["Бран", "Bran"], ["Вал", "Val"], ["Вар", "Var"], ["Вел", "Vel"],
  ["Вер", "Ver"], ["Вил", "Vil"], ["Вол", "Vol"], ["Вор", "Vor"], ["Гал", "Gal"],
  ["Гар", "Gar"], ["Гел", "Gel"], ["Гор", "Gor"], ["Грен", "Gren"], ["Дал", "Dal"],
  ["Дар", "Dar"], ["Дел", "Del"], ["Дор", "Dor"], ["Зол", "Zol"], ["Ил", "Il"],
  ["Кал", "Kal"], ["Кар", "Kar"], ["Кел", "Kel"], ["Кор", "Kor"], ["Лан", "Lan"],
  ["Лео", "Leo"], ["Лор", "Lor"], ["Мал", "Mal"], ["Мар", "Mar"], ["Мел", "Mel"],
  ["Мор", "Mor"], ["Нор", "Nor"], ["Ор", "Or"], ["Ос", "Os"], ["Ран", "Ran"],
  ["Рей", "Rey"], ["Рен", "Ren"], ["Ров", "Rov"], ["Сал", "Sal"], ["Сар", "Sar"],
  ["Сел", "Sel"], ["Сол", "Sol"], ["Тал", "Tal"], ["Тар", "Tar"], ["Тор", "Tor"],
  ["Фал", "Fal"], ["Фен", "Fen"], ["Хал", "Hal"], ["Хар", "Har"], ["Эл", "El"],
  ["Эр", "Er"], ["Яр", "Yar"],
];
const NAME_TAILS = [
  ["ден", "den"], ["мар", "mar"], ["вик", "vik"], ["борг", "borg"], ["лен", "len"],
  ["мир", "mir"], ["гор", "gor"], ["вальд", "vald"], ["монт", "mont"], ["форт", "fort"],
  ["вин", "vin"], ["тон", "ton"], ["гар", "gar"], ["лон", "lon"], ["дор", "dor"],
  ["мор", "mor"], ["ран", "ran"], ["вен", "ven"], ["сар", "sar"], ["дер", "der"],
  ["тен", "ten"], ["лин", "lin"], ["сен", "sen"], ["вер", "ver"], ["рон", "ron"],
  ["бург", "burg"], ["ланд", "land"], ["стен", "sten"], ["дар", "dar"], ["нор", "nor"],
  ["рик", "ric"], ["гард", "gard"],
];

function euphonicJoin(head, tail) {
  const hEn = head[1].toLowerCase();
  const tEn = tail[1].toLowerCase();
  if (hEn.at(-1) === tEn[0]) return false; // avoid doubled consonant at seam
  if (hEn.length >= 2 && tEn.startsWith(hEn.slice(0, 2))) return false; // avoid echo (Bor+borg, Mar+mar)
  if (hEn.length >= 2 && tEn.includes(hEn)) return false;
  if (hEn.length + tEn.length > 10) return false;
  return true;
}

export function pickKingdomName(g, rollFn) {
  ensureKingdomState(g);
  const used = new Set(g.usedKingdomNames);
  for (const k of g.kingdoms || []) {
    if (k?.name?.en) used.add(k.name.en);
  }
  const pool = KINGDOM_NAMES.filter(([, en]) => !used.has(en));
  let picked = null;
  if (pool.length) {
    picked = pool[rollFn(g, 0, pool.length - 1)];
  } else {
    // Try random euphonic single-word combinations before scanning all pairs
    for (let tries = 0; tries < 120; tries++) {
      const h = NAME_HEADS[rollFn(g, 0, NAME_HEADS.length - 1)];
      const t = NAME_TAILS[rollFn(g, 0, NAME_TAILS.length - 1)];
      if (!euphonicJoin(h, t)) continue;
      const en = h[1] + t[1];
      if (!used.has(en)) {
        picked = [h[0] + t[0], en];
        break;
      }
    }
    if (!picked) {
      outer: for (const h of NAME_HEADS) {
        for (const t of NAME_TAILS) {
          if (!euphonicJoin(h, t)) continue;
          const en = h[1] + t[1];
          if (!used.has(en)) {
            picked = [h[0] + t[0], en];
            break outer;
          }
        }
      }
    }
    if (!picked) {
      const base = KINGDOM_NAMES[rollFn(g, 0, KINGDOM_NAMES.length - 1)];
      picked = [base[0] + " " + g.nextKingdom, base[1] + " " + g.nextKingdom];
    }
  }
  if (!g.usedKingdomNames.includes(picked[1])) g.usedKingdomNames.push(picked[1]);
  return { ru: picked[0], en: picked[1] };
}

// 40 perceptually separated, vivid border/territory colors (avoiding player gold #efc76c).
export const PALETTE = [
  ["#3b82f6", "#1d4ed8"], // cobalt
  ["#ef4444", "#b91c1c"], // crimson
  ["#10b981", "#047857"], // emerald
  ["#a855f7", "#7e22ce"], // royal violet
  ["#06b6d4", "#0e7490"], // cyan
  ["#ec4899", "#be185d"], // rose
  ["#84cc16", "#4d7c0f"], // lime
  ["#f97316", "#c2410c"], // orange
  ["#6366f1", "#4338ca"], // indigo
  ["#14b8a6", "#0f766e"], // teal
  ["#fb7185", "#be123c"], // coral
  ["#38bdf8", "#0369a1"], // sky
  ["#c084fc", "#6b21a8"], // orchid
  ["#4ade80", "#15803d"], // jade
  ["#f43f5e", "#9f1239"], // ruby
  ["#22d3ee", "#0891b2"], // aqua
  ["#e879f9", "#a21caf"], // fuchsia
  ["#a3e635", "#65a30d"], // chartreuse
  ["#fb923c", "#9a3412"], // tangerine
  ["#818cf8", "#3730a3"], // periwinkle
  ["#2dd4bf", "#115e59"], // turquoise
  ["#f472b6", "#9d174d"], // flamingo
  ["#60a5fa", "#1e40af"], // azure
  ["#34d399", "#065f46"], // mint
  ["#d946ef", "#86198f"], // magenta
  ["#bef264", "#4d7c0f"], // spring lime
  ["#fdba74", "#c2410c"], // apricot
  ["#93c5fd", "#2563eb"], // ice blue
  ["#fda4af", "#e11d48"], // blush
  ["#86efac", "#166534"], // meadow
  ["#c4b5fd", "#5b21b6"], // lavender
  ["#67e8f9", "#155e75"], // glacier
  ["#f87171", "#991b1b"], // vermilion
  ["#a78bfa", "#4c1d95"], // amethyst
  ["#5eead4", "#0f766e"], // seafoam
  ["#f0abfc", "#701a75"], // lilac
  ["#7dd3fc", "#075985"], // cerulean
  ["#fca5a5", "#b91c1c"], // salmon
  ["#d8b4fe", "#6b21a8"], // wisteria
  ["#99f6e4", "#115e59"], // celadon
];

const hexToRgb = (hex) => {
  if (typeof hex !== "string" || hex.length < 7) return [128, 128, 128];
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Redmean perceptual color distance (0..~765)
function colorDist(rgbA, rgbB) {
  const rMean = (rgbA[0] + rgbB[0]) / 2;
  const dr = rgbA[0] - rgbB[0];
  const dg = rgbA[1] - rgbB[1];
  const db = rgbA[2] - rgbB[2];
  return Math.sqrt(
    ((2 + rMean / 256) * dr * dr) +
    (4 * dg * dg) +
    ((2 + (255 - rMean) / 256) * db * db),
  );
}

const PALETTE_RGB = PALETTE.map(([hex]) => hexToRgb(hex));

export function pickKingdomColor(g, pos, excludeId = -1) {
  const living = (g.kingdoms || []).filter((k) => k.id !== excludeId && k.color);
  if (!living.length) return PALETTE[0];

  const usedCount = new Array(PALETTE.length).fill(0);
  const byHex = new Map(PALETTE.map(([hex], i) => [hex.toLowerCase(), i]));
  for (const k of living) {
    const ix = byHex.get((k.color || "").toLowerCase());
    if (ix !== undefined) usedCount[ix]++;
  }

  // Compute nearest city distance from pos for each living kingdom
  const minDistByFac = new Map();
  if (pos) {
    for (const s of g.sites || []) {
      if (s.type !== "city" || !(s.factionId > 0) || s.factionId === excludeId) continue;
      const d = Math.abs(s.x - pos.x) + Math.abs(s.y - pos.y);
      const prev = minDistByFac.get(s.factionId);
      if (prev === undefined || d < prev) minDistByFac.set(s.factionId, d);
    }
  }

  const neighbors = [];
  for (const k of living) {
    const d = minDistByFac.get(k.id);
    if (d !== undefined && d <= 40) {
      neighbors.push({ rgb: hexToRgb(k.color), dist: d });
    }
  }

  const minUsed = Math.min(...usedCount);
  let bestIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < PALETTE.length; i++) {
    const rgb = PALETTE_RGB[i];
    // Strongly prefer globally unused colors (zero duplicates up to 40 realms)
    let score = -(usedCount[i] - minUsed) * 1000;
    if (neighbors.length) {
      let minWeighted = Infinity;
      let sumWeighted = 0;
      for (const nb of neighbors) {
        const cd = colorDist(rgb, nb.rgb);
        // Closer neighbors matter much more (weight 2.0 at d<=14, 1.0 at d=40)
        const proximity = nb.dist <= 16 ? 2.0 : 1.0 + (40 - nb.dist) / 24;
        const effective = cd / proximity;
        if (effective < minWeighted) minWeighted = effective;
        sumWeighted += effective;
      }
      score += minWeighted * 3 + (sumWeighted / neighbors.length) * 0.35;
    } else {
      // No close neighbors: maximize distance to all living kingdoms
      let minAll = Infinity;
      for (const k of living) {
        const cd = colorDist(rgb, hexToRgb(k.color));
        if (cd < minAll) minAll = cd;
      }
      score += Number.isFinite(minAll) ? minAll : 0;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return PALETTE[bestIdx];
}

// One-time upgrade for older saves (16-color sequential palette) so all existing kingdoms get distinct neighbor-aware colors.
export function rebalanceKingdomColors(g) {
  if (!g || g.paletteVersion >= 2) return false;
  ensureKingdomState(g);
  const list = g.kingdoms || [];
  if (!list.length) {
    g.paletteVersion = 2;
    return false;
  }
  const centroids = new Map();
  const pops = new Map();
  for (const s of g.sites || []) {
    if (s.type !== "city" || !(s.factionId > 0)) continue;
    const wt = Math.max(1, s.humans || 1);
    const cur = centroids.get(s.factionId) || { sx: 0, sy: 0, w: 0 };
    cur.sx += s.x * wt;
    cur.sy += s.y * wt;
    cur.w += wt;
    centroids.set(s.factionId, cur);
    pops.set(s.factionId, (pops.get(s.factionId) || 0) + (s.humans || 0));
  }
  const ordered = [...list].sort((a, b) => (pops.get(b.id) || 0) - (pops.get(a.id) || 0) || a.id - b.id);
  for (const k of ordered) {
    k.color = "";
    k.colorDark = "";
  }
  for (const k of ordered) {
    const ct = centroids.get(k.id);
    const pos = ct && ct.w > 0 ? { x: ct.sx / ct.w, y: ct.sy / ct.w } : null;
    const pal = pickKingdomColor(g, pos, k.id);
    k.color = pal[0];
    k.colorDark = pal[1];
  }
  g.paletteVersion = 2;
  return true;
}

// Road milestones simulating an organic AI road builder (up to radius 8 by day 200).
export const ROAD_MILESTONES = [5, 10, 20, 30, 50, 100, 150, 200];

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function ensureKingdomState(g) {
  if (!Array.isArray(g.kingdoms)) g.kingdoms = [];
  if (!Array.isArray(g.armies)) g.armies = [];
  if (!Number.isInteger(g.nextKingdom) || g.nextKingdom < 1) g.nextKingdom = 1;
  if (!Number.isInteger(g.nextArmy) || g.nextArmy < 1) g.nextArmy = 1;
  if (!Array.isArray(g.usedKingdomNames)) g.usedKingdomNames = [];
  if (g.coalitionTargetId === undefined) g.coalitionTargetId = null;
  if (g.kingdoms.length) {
    const have = new Set(g.usedKingdomNames);
    for (const k of g.kingdoms) {
      if (k.id === g.hegemonId) k.wasHegemon = true;
      if (k.wasHegemon && !k.wars.includes(0)) setWar(g, k.id, 0, true);
      if (k?.name?.en && !have.has(k.name.en)) {
        have.add(k.name.en);
        g.usedKingdomNames.push(k.name.en);
      }
    }
  } else if (g.paletteVersion == null) {
    g.paletteVersion = 2;
  }
}

// Creation appends to the list, defeat and world changes replace it.
const kingdomIndexes = new WeakMap();
export function kingdomById(g, id) {
  const list = g?.kingdoms;
  if (!(id > 0) || !list?.length) return null;
  let index = kingdomIndexes.get(list);
  if (!index || index.size !== list.length) {
    index = new Map(list.map((k, i) => [k.id, i]));
    kingdomIndexes.set(list, index);
  }
  const k = list[index.get(id)];
  if (k?.id === id) return k;
  const i = list.findIndex(v => v.id === id);
  if (i < 0) return null;
  index.set(id, i);
  return list[i];
}

export const factionCities = (g, factionId) =>
  (g?.sites || []).filter(
    (s) => s.type === "city" && (s.factionId || 0) === factionId,
  );

export const factionPop = (g, factionId) =>
  factionCities(g, factionId).reduce((a, c) => a + (c.humans || 0), 0);

export const factionSmiths = (g, factionId) =>
  factionCities(g, factionId).reduce(
    (a, c) => a + (c.resourseLevel?.ore || 0),
    0,
  );

export const factionArmies = (g, factionId) =>
  (g?.armies || []).filter((a) => a.factionId === factionId);

export const factionArmyPower = (g, factionId) =>
  factionArmies(g, factionId).reduce((s, a) => s + Math.max(0, a.level || 0), 0);

export function kingdomTier(pop) {
  if (pop >= 10000) return 3; // Empire
  if (pop >= 1500) return 2; // Kingdom
  if (pop >= 300) return 1; // Free City
  return 0; // Free Settlement
}

export function kingdomCityStage(c, _factionTotalPop = 0) {
  const lv = Object.values(c?.resourseLevel || {}).reduce((a, b) => a + b, 0);
  const pop = c?.humans || 0;
  if (lv >= 250 || pop >= 4000) return 5;
  if (lv >= 150 || pop >= 2000) return 4;
  if (lv >= 80 || pop >= 900) return 3;
  if (lv >= 45 || pop >= 350) return 2;
  if (lv >= 15 || pop >= 120) return 1;
  return 0;
}

export function kingdomCitySprite(c, terrain = 0) {
  const lv = Object.values(c?.resourseLevel || {}).reduce((a, b) => a + b, 0);
  const pop = c?.humans || 0;
  const stage = kingdomCityStage(c);
  const biome =
    terrain === 1 || terrain === 2
      ? "wood"
      : terrain === 4
        ? "stone"
        : terrain === 3 || terrain === 5
          ? "water"
          : "classic";
  if (biome === "classic") {
    if (stage === 0) return { sheet: "mid", cell: 0, scale: 0.68 };
    if (stage === 1) {
      return lv < 30 && pop < 230
        ? { sheet: "classic", cell: 0, scale: 0.78 }
        : { sheet: "mid", cell: 1, scale: 0.85 };
    }
    if (stage === 2) {
      const alt = ((c?.id || 0) + (c?.x || 0) * 3 + (c?.y || 0) * 7) & 1;
      return alt
        ? { sheet: "mid", cell: 2, scale: 0.91 }
        : { sheet: "classic", cell: 1, scale: 0.91 };
    }
    if (stage === 3) return { sheet: "classic", cell: 2, scale: 0.99 };
    if (stage === 4) return { sheet: "mid", cell: 3, scale: 1.07 };
    return { sheet: "classic", cell: 3, scale: 1.16 };
  }
  if (stage === 0) {
    return biome === "wood"
      ? { sheet: "mid", cell: 0, scale: 0.68 }
      : { sheet: biome, cell: 0, scale: 0.72 };
  }
  if (stage === 1) return { sheet: biome, cell: 0, scale: 0.8 };
  if (stage === 2) return { sheet: biome, cell: 1, scale: 0.91 };
  if (stage === 3) return { sheet: biome, cell: 2, scale: 1.0 };
  if (stage === 4) return { sheet: biome, cell: 2, scale: 1.07 };
  return { sheet: biome, cell: 3, scale: 1.16 };
}

export function kingdomTitle(g, k, lang = "ru", population) {
  if (!k) return "";
  const pop = population ?? factionPop(g, k.id);
  const tier = kingdomTier(pop);
  const prefixes = [
    ["Свободное поселение ", "Free Settlement of "],
    ["Свободный город ", "Free City of "],
    ["Королевство ", "Kingdom of "],
    ["Империя ", "Empire of "],
  ];
  return prefixes[tier][lang === "ru" ? 0 : 1] + (k.name?.[lang] || k.name?.ru || "#" + k.id);
}

export function isHegemon(g, id) {
  return !!(g && id > 0 && (id === g.hegemonId || kingdomById(g, id)?.wasHegemon));
}

export function isAtWar(g, aId, bId) {
  if (aId === bId) return false;
  if (aId > 0) {
    const ka = kingdomById(g, aId);
    if (ka?.wars?.includes(bId)) return true;
  }
  if (bId > 0) {
    const kb = kingdomById(g, bId);
    if (kb?.wars?.includes(aId)) return true;
  }
  return false;
}

export const unfinishedBattle = g => !!g.battle || !!(g.groupBattle && !g.groupBattle.finishedDefeat);

export function setWar(g, aId, bId, active, deferExpel = false) {
  if (aId === bId) return false;
  if (!active && (aId === 0 || bId === 0) &&
      (unfinishedBattle(g) || isHegemon(g, aId || bId))) return false;
  const ka = aId > 0 ? kingdomById(g, aId) : null;
  const kb = bId > 0 ? kingdomById(g, bId) : null;
  let changed = false;
  if (active) {
    if (ka && !ka.wars.includes(bId)) {
      ka.wars.push(bId);
      changed = true;
    }
    if (kb && !kb.wars.includes(aId)) {
      kb.wars.push(aId);
      changed = true;
    }
    if (changed && !deferExpel) expelHostileArmiesFromCities(g);
  } else {
    if (ka && ka.wars.includes(bId)) {
      ka.wars = ka.wars.filter((x) => x !== bId);
      changed = true;
    }
    if (kb && kb.wars.includes(aId)) {
      kb.wars = kb.wars.filter((x) => x !== aId);
      changed = true;
    }
  }
  return changed;
}

export function expelHostileArmiesFromCities(g) {
  if (!g?.armies?.length || !g?.sites?.length) return;
  const size = g.size || 100;
  const activeBattleId =
    (g.battle?.isArmy && g.battle.enemyId) ||
    (g.groupBattle?.isArmy && !g.groupBattle.finishedDefeat && g.groupBattle.enemyId) ||
    0;
  const cityByTile = new Map();
  const citiesByFac = new Map();
  for (const s of g.sites) {
    if (s.type !== "city" || !(s.humans > 0)) continue;
    cityByTile.set((s.y - 1) * size + (s.x - 1), s);
    const fid = s.factionId || 0;
    let arr = citiesByFac.get(fid);
    if (!arr) { arr = []; citiesByFac.set(fid, arr); }
    arr.push(s);
  }
  if (!cityByTile.size) return;
  const warMap = new Map();
  for (const k of g.kingdoms || []) warMap.set(k.id, new Set(k.wars || []));
  const fastWar = (a, b) => a !== b && ((a > 0 && !!warMap.get(a)?.has(b)) || (b > 0 && !!warMap.get(b)?.has(a)));
  const isHostile = (fid, x, y) => {
    if (x < 1 || y < 1 || x > size || y > size) return false;
    const s = cityByTile.get((y - 1) * size + (x - 1));
    return !!(s && fastWar(fid, s.factionId || 0));
  };
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  for (const a of g.armies) {
    if (a.level <= 0 || a.defense || a.id === activeBattleId) continue;
    if (!isHostile(a.factionId, a.x, a.y)) continue;
    const ownCities = citiesByFac.get(a.factionId) || [];
    const home = ownCities.length
      ? ownCities.reduce((b, c) => (!b || dist(a, c) < dist(a, b) ? c : b), null)
      : null;
    const seen = new Set([a.y * size + a.x]);
    let frontier = [{ x: a.x, y: a.y }];
    let dest = null;
    while (frontier.length && !dest) {
      const next = [];
      const candidates = [];
      for (const cur of frontier) {
        for (const [dx, dy] of STEPS) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const key = ny * size + nx;
          if (seen.has(key)) continue;
          seen.add(key);
          const pt = { x: nx, y: ny };
          if (!isHostile(a.factionId, nx, ny)) {
            candidates.push(pt);
          } else {
            next.push(pt);
          }
        }
      }
      if (candidates.length) {
        if (home) candidates.sort((p1, p2) => dist(p1, home) - dist(p2, home));
        dest = candidates[0];
      } else {
        frontier = next;
      }
    }
    if (dest) {
      a.x = dest.x;
      a.y = dest.y;
    }
  }
}

export function armyAt(g, pos) {
  if (!pos || pos.plane === 1) return null;
  return (g?.armies || []).find((a) => a.x === pos.x && a.y === pos.y) || null;
}

export function hostileArmyAt(g, pos) {
  if (!pos || pos.plane === 1) return null;
  return (
    (g?.armies || []).find(
      (a) => a.x === pos.x && a.y === pos.y && isAtWar(g, a.factionId, 0),
    ) || null
  );
}

export function potentialDraft(g, factionId, origin = null, radius = 10) {
  const towns = factionCities(g, factionId);
  const pool = origin
    ? towns.filter(
        (c) => Math.abs(c.x - origin.x) + Math.abs(c.y - origin.y) <= radius,
      )
    : towns;
  const totalPop = pool.reduce((a, c) => a + (c.humans || 0), 0);
  const draft = Math.floor(totalPop * 0.1);
  const base = Math.floor(draft / 20);
  if (base < 1) return { draft: 0, base: 0, bonus: 0, power: 0, cities: pool };
  const smiths = factionSmiths(g, factionId);
  const bonus = Math.min(base, Math.floor(smiths / 10));
  return { draft, base, bonus, power: base + bonus, cities: pool };
}
export function cityDefenseDraft(g, city) {
  if (!city || !(city.factionId > 0) || (city.humans || 0) < 2)
    return { draft: 0, base: 0, bonus: 0, power: 0 };
  const draft = Math.min(city.humans - 1, Math.floor(city.humans * 0.5));
  const base = Math.floor(draft / 20);
  if (base < 1) return { draft: 0, base: 0, bonus: 0, power: 0 };
  const smiths = factionSmiths(g, city.factionId);
  const bonus = Math.min(base, Math.floor(smiths / 10));
  return { draft, base, bonus, power: base + bonus };
}
export function cityGarrisonPower(g, city) {
  if (!city || !(city.factionId > 0)) return 0;
  return (g?.armies || [])
    .filter(
      (a) =>
        a.level > 0 &&
        a.factionId === city.factionId &&
        a.x === city.x &&
        a.y === city.y,
    )
    .reduce((sum, a) => sum + a.level, 0);
}
export function releaseCityDefense(g, city) {
  if (!g || !city || !(city.factionId > 0)) return;
  const hasOther = (g.sites || []).some(
    (s) => s !== city && s.type === "city" && s.factionId === city.factionId && s.humans > 0,
  );
  for (const a of g.armies || []) {
    if (!a.defense || a.cityId !== city.id) continue;
    if (hasOther) {
      delete a.defense;
      delete a.cityId;
      delete a.drafted;
      delete a.initialLevel;
    } else {
      a.level = 0;
    }
  }
}

export function syncCityDefense(g, { dissolve = true, rollFn, nearPos = null } = {}) {
  if (!g?.kingdoms?.length) return;
  ensureKingdomState(g);
  const size = g.size || 100;
  const keyOf = (x, y) => (y - 1) * size + (x - 1);
  const D1 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const warMap = new Map();
  for (const k of g.kingdoms) warMap.set(k.id, new Set(k.wars || []));
  const fastWar = (a, b) => a !== b && ((a > 0 && !!warMap.get(a)?.has(b)) || (b > 0 && !!warMap.get(b)?.has(a)));

  // Fast local path for player movement (only the 5 cells around nearPos can become newly threatened!)
  if (nearPos && !dissolve) {
    const localCities = [];
    for (const s of g.sites || []) {
      if (
        s.type === "city" &&
        s.factionId > 0 &&
        s.humans >= 40 &&
        Math.abs(s.x - nearPos.x) + Math.abs(s.y - nearPos.y) <= 1 &&
        fastWar(s.factionId, 0)
      ) {
        localCities.push(s);
      }
    }
    if (!localCities.length) return;
    const defIds = new Set();
    for (const a of g.armies) if (a.defense && a.level > 0) defIds.add(a.cityId);
    const localByFac = new Map();
    for (const c of localCities) {
      if (defIds.has(c.id)) continue;
      let arr = localByFac.get(c.factionId);
      if (!arr) { arr = []; localByFac.set(c.factionId, arr); }
      arr.push(c);
    }
    if (!localByFac.size) return;
    for (const k of g.kingdoms) {
      const list = localByFac.get(k.id);
      if (!list) continue;
      for (const c of list) {
        const def = cityDefenseDraft(g, c);
        if (def.power < 1 || c.humans - def.draft < 1) continue;
        c.humans -= def.draft;
        g.armies.push({
          id: g.nextArmy++,
          victories: 0,
          factionId: k.id,
          x: c.x,
          y: c.y,
          level: def.power,
          initialLevel: def.power,
          ai: rollFn ? rollFn(g, 1, 3) : 1 + ((g.nextArmy || 0) % 3),
          defense: true,
          cityId: c.id,
          drafted: def.draft,
        });
      }
    }
    return;
  }

  const cityByTile = new Map();
  const cityById = new Map();
  const citiesByFac = new Map();
  const smithsByFac = new Map();
  for (const s of g.sites || []) {
    if (s.type !== "city" || !(s.factionId > 0) || !(s.humans > 0)) continue;
    cityByTile.set(keyOf(s.x, s.y), s);
    cityById.set(s.id, s);
    let arr = citiesByFac.get(s.factionId);
    if (!arr) { arr = []; citiesByFac.set(s.factionId, arr); }
    arr.push(s);
    const ore = s.resourseLevel?.ore || 0;
    if (ore > 0) smithsByFac.set(s.factionId, (smithsByFac.get(s.factionId) || 0) + ore);
  }

  // Invert threat scan: O((Mobs + Armies + Parties) * 5) instead of O(Cities * (Mobs + Armies + Parties))!
  const threatenedIds = new Set();
  for (const e of (g.enemies || []).concat(g.ghosts || [])) {
    if (e.plane || e.gone || !(e.level > 0)) continue;
    for (const [dx, dy] of D1) {
      const nx = e.x + dx, ny = e.y + dy;
      if (nx < 1 || ny < 1 || nx > size || ny > size) continue;
      const c = cityByTile.get(keyOf(nx, ny));
      if (c) threatenedIds.add(c.id);
    }
  }
  for (const o of g.armies) {
    if (!(o.level > 0)) continue;
    for (const [dx, dy] of D1) {
      const nx = o.x + dx, ny = o.y + dy;
      if (nx < 1 || ny < 1 || nx > size || ny > size) continue;
      const c = cityByTile.get(keyOf(nx, ny));
      if (c && fastWar(c.factionId, o.factionId)) threatenedIds.add(c.id);
    }
  }
  for (const p of g.parties || []) {
    if (p.plane) continue;
    for (const [dx, dy] of D1) {
      const nx = p.x + dx, ny = p.y + dy;
      if (nx < 1 || ny < 1 || nx > size || ny > size) continue;
      const c = cityByTile.get(keyOf(nx, ny));
      if (c && fastWar(c.factionId, 0)) threatenedIds.add(c.id);
    }
  }

  if (dissolve) {
    for (const a of g.armies) {
      if (!a.defense || a.level <= 0) continue;
      const c = cityById.get(a.cityId);
      if (!c || c.factionId !== a.factionId) {
        if ((citiesByFac.get(a.factionId)?.length || 0) > 0) {
          delete a.defense;
          delete a.cityId;
          delete a.drafted;
          delete a.initialLevel;
        } else {
          a.level = 0;
        }
        continue;
      }
      if (!threatenedIds.has(c.id)) {
        const drafted = a.drafted ?? a.level * 20;
        let initLvl = a.initialLevel > 0 ? a.initialLevel : 0;
        if (!initLvl) {
          const base = Math.floor(drafted / 20);
          const smiths = smithsByFac.get(a.factionId) || 0;
          initLvl = Math.max(a.level, base + Math.min(base, Math.floor(smiths / 10)));
        }
        const ratio = initLvl > 0 ? Math.min(1, a.level / initLvl) : 1;
        const returned = Math.floor(drafted * ratio);
        c.humans += returned;
        a.level = 0;
      }
    }
    g.armies = g.armies.filter((a) => a.level > 0);
  }

  if (!threatenedIds.size) return;
  const defenseCityIds = new Set();
  for (const a of g.armies) if (a.defense && a.level > 0) defenseCityIds.add(a.cityId);

  for (const k of g.kingdoms) {
    const myCities = citiesByFac.get(k.id);
    if (!myCities) continue;
    const smiths = smithsByFac.get(k.id) || 0;
    for (const c of myCities) {
      if (c.humans < 40 || !threatenedIds.has(c.id) || defenseCityIds.has(c.id)) continue;
      const draft = Math.min(c.humans - 1, Math.floor(c.humans * 0.5));
      const base = Math.floor(draft / 20);
      if (base < 1) continue;
      const bonus = Math.min(base, Math.floor(smiths / 10));
      const power = base + bonus;
      if (power < 1 || c.humans - draft < 1) continue;
      c.humans -= draft;
      defenseCityIds.add(c.id);
      g.armies.push({
        id: g.nextArmy++,
        victories: 0,
        factionId: k.id,
        x: c.x,
        y: c.y,
        level: power,
        initialLevel: power,
        ai: rollFn ? rollFn(g, 1, 3) : 1 + ((g.nextArmy || 0) % 3),
        defense: true,
        cityId: c.id,
        drafted: draft,
      });
    }
  }
}

// Vector heraldic emblem renderer for Canvas (flags above towns & armies).
function drawEmblemSymbol(ctx, sym, cx, cy, r) {
  ctx.beginPath();
  switch (sym % 8) {
    case 0: // Crown
      ctx.moveTo(cx - r * 0.78, cy + r * 0.45);
      ctx.lineTo(cx - r * 0.78, cy - r * 0.28);
      ctx.lineTo(cx - r * 0.32, cy + r * 0.08);
      ctx.lineTo(cx, cy - r * 0.56);
      ctx.lineTo(cx + r * 0.32, cy + r * 0.08);
      ctx.lineTo(cx + r * 0.78, cy - r * 0.28);
      ctx.lineTo(cx + r * 0.78, cy + r * 0.45);
      ctx.closePath();
      ctx.fill();
      break;
    case 1: // Sword
      ctx.moveTo(cx, cy - r * 0.8);
      ctx.lineTo(cx + r * 0.2, cy + r * 0.2);
      ctx.lineTo(cx - r * 0.2, cy + r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - r * 0.52, cy + r * 0.18, r * 1.04, r * 0.18);
      ctx.fillRect(cx - r * 0.12, cy + r * 0.34, r * 0.24, r * 0.42);
      break;
    case 2: // Shield
      ctx.moveTo(cx, cy - r * 0.72);
      ctx.lineTo(cx + r * 0.62, cy - r * 0.42);
      ctx.quadraticCurveTo(cx + r * 0.6, cy + r * 0.38, cx, cy + r * 0.76);
      ctx.quadraticCurveTo(cx - r * 0.6, cy + r * 0.38, cx - r * 0.62, cy - r * 0.42);
      ctx.closePath();
      ctx.fill();
      break;
    case 3: // 4-point star
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const len = i % 2 === 0 ? r * 0.78 : r * 0.28;
        const px = cx + Math.cos(a) * len,
          py = cy + Math.sin(a) * len;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 4: // Cross
      ctx.fillRect(cx - r * 0.2, cy - r * 0.72, r * 0.4, r * 1.44);
      ctx.fillRect(cx - r * 0.62, cy - r * 0.22, r * 1.24, r * 0.4);
      break;
    case 5: // Tower
      ctx.fillRect(cx - r * 0.46, cy - r * 0.2, r * 0.92, r * 0.85);
      ctx.fillRect(cx - r * 0.54, cy - r * 0.58, r * 0.26, r * 0.42);
      ctx.fillRect(cx - r * 0.13, cy - r * 0.58, r * 0.26, r * 0.42);
      ctx.fillRect(cx + r * 0.28, cy - r * 0.58, r * 0.26, r * 0.42);
      break;
    case 6: // Crescent
      ctx.arc(cx - r * 0.08, cy, r * 0.65, 0.4, Math.PI * 2 - 0.4);
      ctx.arc(cx + r * 0.24, cy, r * 0.5, Math.PI * 2 - 0.55, 0.55, true);
      ctx.closePath();
      ctx.fill();
      break;
    default: // Diamond / Gem
      ctx.moveTo(cx, cy - r * 0.78);
      ctx.lineTo(cx + r * 0.58, cy);
      ctx.lineTo(cx, cy + r * 0.78);
      ctx.lineTo(cx - r * 0.58, cy);
      ctx.closePath();
      ctx.fill();
      break;
  }
}

export function drawFlag(ctx, k, x, y, size = 18) {
  if (!k) return;
  const s = Math.max(8, size);
  const w = s,
    h = s * 0.92;
  ctx.save();
  // Pole
  ctx.strokeStyle = "#e8d7b0";
  ctx.lineWidth = Math.max(1.2, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y + h * 0.68);
  ctx.lineTo(x - w * 0.5, y - h * 0.56);
  ctx.stroke();
  // Square banner body
  const bx = x - w * 0.5,
    by = y - h * 0.54;
  ctx.fillStyle = k.color || "#3b82f6";
  ctx.strokeStyle = "#fff6dc";
  ctx.lineWidth = Math.max(1, s * 0.08);
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, Math.max(1.5, s * 0.12));
  ctx.fill();
  ctx.stroke();
  // Darker diagonal half for crisp heraldry
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, Math.max(1.5, s * 0.12));
  ctx.clip();
  ctx.fillStyle = k.colorDark || "#1d4ed8";
  ctx.beginPath();
  ctx.moveTo(bx, by + h);
  ctx.lineTo(bx + w, by);
  ctx.lineTo(bx + w, by + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // 2 miniature symbols on the flag (top-left + bottom-right)
  ctx.fillStyle = "#fff9e6";
  const e0 = k.emblem?.[0] ?? 0;
  const e1 = k.emblem?.[1] ?? 1;
  if (s >= 13) {
    drawEmblemSymbol(ctx, e0, bx + w * 0.32, by + h * 0.34, s * 0.25);
    drawEmblemSymbol(ctx, e1, bx + w * 0.69, by + h * 0.68, s * 0.25);
  } else {
    drawEmblemSymbol(ctx, e0, bx + w * 0.5, by + h * 0.5, s * 0.34);
  }
  ctx.restore();
}

const SVG_ICONS = [
  '<path d="M4 16V9l4 3 4-6 4 6 4-3v7z"/>', // crown
  '<path d="M12 3l2 10h-4zM7 13h10v2H7zM11 15h2v5h-2z"/>', // sword
  '<path d="M12 3l7 3v5c0 4-3 7-7 10-4-3-7-6-7-10V6z"/>', // shield
  '<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/>', // star
  '<path d="M10 3h4v18h-4zM4 9h16v4H4z"/>', // cross
  '<path d="M6 10h12v10H6zM5 5h3v5H5zm5.5 0h3v5h-3zM16 5h3v5h-3z"/>', // tower
  '<path d="M15 4a8 8 0 1 0 0 16 6 6 0 1 1 0-16z"/>', // crescent
  '<path d="M12 2l7 10-7 10-7-10z"/>', // gem
];

export function flagSvg(k, size = 28) {
  if (!k) return "";
  const e0 = k.emblem?.[0] ?? 0;
  const e1 = k.emblem?.[1] ?? 1;
  return (
    '<svg class="kingdom-flag" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 28 28" aria-hidden="true">' +
    '<rect x="2" y="2" width="24" height="24" rx="4" fill="' +
    (k.color || "#3b82f6") +
    '" stroke="#f6e7c3" stroke-width="1.6"/>' +
    '<path d="M2 26 L26 2 L26 26 Z" fill="' +
    (k.colorDark || "#1d4ed8") +
    '" opacity="0.62"/>' +
    '<g transform="translate(2,2) scale(0.54)" fill="#fff8e0">' +
    SVG_ICONS[e0 % 8] +
    "</g>" +
    '<g transform="translate(13,13) scale(0.54)" fill="#fff8e0">' +
    SVG_ICONS[e1 % 8] +
    "</g></svg>"
  );
}

// Render the full-screen interactive Political Map showing all kingdoms,
// player territory, colored borders, city dots, war lines, and kingdom labels.
// cam = { cx, cy, scale } in world cell coordinates (1..N) & pixels-per-cell.
export function defaultPoliticalCam(g, cssW, cssH, mode = "seen") {
  const N = g.size;
  if (mode === "all") {
    return {
      cx: (N + 1) / 2,
      cy: (N + 1) / 2,
      scale: Math.max(2, Math.min((cssW - 24) / N, (cssH - 24) / N)),
    };
  }
  let minX = N,
    maxX = 1,
    minY = N,
    maxY = 1,
    any = false;
  for (let y = 1; y <= N; y++) {
    const row = (y - 1) * N;
    for (let x = 1; x <= N; x++) {
      if (!g.seen[row + x - 1]) continue;
      any = true;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!any) return defaultPoliticalCam(g, cssW, cssH, "all");
  const pad = 4;
  minX = Math.max(1, minX - pad);
  maxX = Math.min(N, maxX + pad);
  minY = Math.max(1, minY - pad);
  maxY = Math.min(N, maxY + pad);
  const spanX = Math.max(10, maxX - minX + 1);
  const spanY = Math.max(10, maxY - minY + 1);
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    scale: Math.max(3, Math.min(36, Math.min((cssW - 28) / spanX, (cssH - 28) / spanY))),
  };
}

export function influenceGrid(g) {
  const N = g.size;
  // Build faction lookup and influence ownership grid (-1 = unclaimed, 0 = player, >0 = kingdomId)
  const owner = new Int32Array(N * N).fill(-1);
  const bestD2 = new Float32Array(N * N).fill(1e9);
  const allCities = (g.sites || []).filter((s) => s.type === "city");
  const colorByFaction = new Map([[0, ["#efc76c", "#a37b2c"]]]);
  for (const k of g.kingdoms || []) {
    colorByFaction.set(k.id, [k.color, k.colorDark]);
  }
  for (const c of allCities) {
    const fid = c.factionId || 0;
    const rad = Math.max(5, Math.min(18, (c.resourseLevel?.stones || 0) + 4));
    const r2 = rad * rad;
    const y0 = Math.max(1, c.y - rad),
      y1 = Math.min(N, c.y + rad);
    const x0 = Math.max(1, c.x - rad),
      x1 = Math.min(N, c.x + rad);
    for (let y = y0; y <= y1; y++) {
      const dy = y - c.y;
      const row = (y - 1) * N;
      for (let x = x0; x <= x1; x++) {
        const dx = x - c.x;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const k = row + (x - 1);
        if (d2 < bestD2[k]) {
          bestD2[k] = d2;
          owner[k] = fid;
        }
      }
    }
  }

  return { owner, allCities, colorByFaction };
}

export const BORDER_RANGE = 5;
const borderDistance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// The build exclusion zone is a union of Manhattan diamonds. Other kingdoms
// can overlap it, regardless of the ownership colours on the political map.
export function kingdomOutline(g, id) {
  const n = g.size, path = new Path2D();
  const zone = new Uint8Array(n * n);
  let sx = 0, sy = 0, sw = 0, seenCount = 0;
  for (const city of factionCities(g, id)) {
    const cx = city.x - 1, cy = city.y - 1;
    if (g.seen[cy * n + cx]) {
      const wt = Math.max(1, city.humans || 1);
      sx += city.x * wt;
      sy += city.y * wt;
      sw += wt;
      seenCount++;
    }
    for (let dy = -BORDER_RANGE; dy <= BORDER_RANGE; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= n) continue;
      const reach = BORDER_RANGE - Math.abs(dy);
      zone.fill(1, y * n + Math.max(0, cx - reach), y * n + Math.min(n, cx + reach + 1));
    }
  }
  for (let i = 0; i < zone.length; i++) {
    if (!zone[i] || !g.seen[i]) continue;
    const x = i % n, y = Math.floor(i / n);
    if (!x || !zone[i-1]) { path.moveTo(x,y); path.lineTo(x,y+1); }
    if (x === n-1 || !zone[i+1]) { path.moveTo(x+1,y); path.lineTo(x+1,y+1); }
    if (!zone[i-n]) { path.moveTo(x,y); path.lineTo(x+1,y); }
    if (!zone[i+n]) { path.moveTo(x,y+1); path.lineTo(x+1,y+1); }
  }
  const k = kingdomById(g, id);
  return {
    id,
    path,
    color: k?.color || "#efc76c",
    name: k?.name || null,
    cx: sw > 0 ? sx / sw : 0,
    cy: sw > 0 ? sy / sw : 0,
    seenCount,
  };
}

// Political map outlines and contested tiles.
function buildFrontiers(g, owner) {
  const n = g.size, paths = new Map(), front = new Path2D(), contestedCells = [];
  const colors = new Map([[0, "#efc76c"], ...g.kingdoms.map(k => [k.id,k.color])]);
  for (let y = 1; y <= n; y++) {
    for (let x = 1; x <= n; x++) {
      const i = (y - 1) * n + x - 1, id = owner[i];
      if (id < 0 || !g.seen[i]) continue;
      const l = x-1, t = y-1, r = x, b = y;
      if (!paths.has(id)) paths.set(id, new Path2D());
      const path = paths.get(id);
      let contested = false;
      function edge(j, x1,y1,x2,y2) {
        const other = owner[j] ?? -1;
        if (id === other) return;
        path.moveTo(x1,y1);
        path.lineTo(x2,y2);
        if (other >= 0 && g.seen[j] && isAtWar(g,id,other)) contested = true;
      }
      edge(x > 1 ? i-1 : -1,l,t,l,b);
      edge(x < n ? i+1 : -1,r,t,r,b);
      edge(i-n,l,t,r,t);
      edge(i+n,l,b,r,b);
      if (contested) {
        contestedCells.push([l, t]);
        front.moveTo(l,b); front.lineTo(r,t);
        front.moveTo(l,t+.5); front.lineTo(l+.5,t);
        front.moveTo(l+.5,b); front.lineTo(r,t+.5);
      }
    }
  }
  return { paths, colors, front, contestedCells };
}
function paintFrontiers(ctx, { paths, colors, front, contestedCells }, cell, ox, oy) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(cell, cell);
  ctx.fillStyle = "#ff153f66";
  for (const [x, y] of contestedCells) ctx.fillRect(x, y, 1, 1);
  ctx.lineCap = "round";
  for (const [id,path] of paths) {
    ctx.strokeStyle = colors.get(id);
    ctx.lineWidth = 1.4 / cell;
    ctx.stroke(path);
  }
  ctx.strokeStyle = "#ff4359";
  ctx.lineWidth = Math.min(3, Math.max(1.3, cell * .13)) / cell;
  ctx.stroke(front);
  ctx.restore();
}

// Only gaps 1..3 matter. Visit earlier towns in the original pair order
// so ties keep the same label, even if a save has two towns in one cell.
function borderPairs(g, known) {
  const nearPairs = new Map(), at = new Array(g.size * g.size);
  const candidates = [];
  for (let i = 0; i < known.length; i++) {
    const a = known[i], u = a.factionId || 0;
    candidates.length = 0;
    for (let d = BORDER_RANGE + 1; d <= BORDER_RANGE + 3; d++) {
      for (let dx = -d; dx <= d; dx++) {
        const x = a.x + dx;
        if (x < 1 || x > g.size) continue;
        const dy = d - Math.abs(dx);
        const k = (a.y - 1) * g.size + x - 1;
        const above = at[k - dy * g.size], below = at[k + dy * g.size];
        if (above) candidates.push(...above);
        if (dy && below) candidates.push(...below);
      }
    }
    candidates.sort((a, b) => a - b);
    for (const j of candidates) {
      const b = known[j], v = b.factionId || 0;
      if (u === v || isAtWar(g, u, v)) continue;
      const gap = borderDistance(a, b) - BORDER_RANGE;
      const key = Math.min(u,v) + ":" + Math.max(u,v);
      if ((nearPairs.get(key)?.gap ?? 4) > gap) nearPairs.set(key,{a,b,gap});
    }
    (at[(a.y - 1) * g.size + a.x - 1] ??= []).push(i);
  }
  return nearPairs;
}

export function drawPoliticalMap(canvas, g, lang = "ru", cam = null, layers = null) {
  if (!canvas || !g) return { hotspots: [], cam: null };
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const cssW = Math.max(320, Math.floor(rect.width || 1100));
  const cssH = Math.max(320, Math.floor(rect.height || 680));
  const width = Math.round(cssW * dpr), height = Math.round(cssH * dpr);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const N = g.size;
  const view = cam || defaultPoliticalCam(g, cssW, cssH, "seen");
  const cell = view.scale;
  const mapPx = N * cell;
  const ox = cssW / 2 - (view.cx - 0.5) * cell;
  const oy = cssH / 2 - (view.cy - 0.5) * cell;

  ctx.fillStyle = "#08111f";
  ctx.fillRect(0, 0, cssW, cssH);

  layers ??= politicalLayers(g);
  const { off, known, colorByFaction, frontiers, nearPairs } = layers;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, ox, oy, mapPx, mapPx);
  ctx.strokeStyle = "#3a516c";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, mapPx, mapPx);
  ctx.restore();

  const overlay = canvas.parentElement?.querySelector(".political-fronts");
  if (overlay) {
    if (overlay.width !== width) overlay.width = width;
    if (overlay.height !== height) overlay.height = height;
    const lines = overlay.getContext("2d");
    lines.setTransform(dpr,0,0,dpr,0,0);
    lines.clearRect(0, 0, width / dpr, height / dpr);
    paintFrontiers(lines, frontiers, cell, ox, oy);
  }

  // Reproject cities and hit targets after every camera change.
  const groups = new Map();
  for (const c of known) {
    const fid = c.factionId || 0;
    const gx = ox + (c.x - 0.5) * cell;
    const gy = oy + (c.y - 0.5) * cell;
    const [col] = colorByFaction.get(fid) || ["#efc76c"];
    ctx.save();
    ctx.fillStyle = fid === 0 ? "#ffe596" : "#ffffff";
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(3, Math.min(6.5, cell * 0.42)), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    let grp = groups.get(fid);
    if (!grp) {
      grp = { fid, sx: 0, sy: 0, w: 0, best: c };
      groups.set(fid, grp);
    }
    const wt = Math.max(1, c.humans || 1);
    grp.sx += gx * wt;
    grp.sy += gy * wt;
    grp.w += wt;
    if ((c.humans || 0) > (grp.best.humans || 0)) grp.best = c;
  }

  ctx.save();
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  for (const {a,b,gap} of nearPairs.values()) {
    const x = ox + (a.x+b.x-1)*cell/2, y = oy + (a.y+b.y-1)*cell/2;
    ctx.fillStyle = "#241a0e";
    ctx.fillRect(x-11,y-9,22,18);
    ctx.fillStyle = "#ffd179";
    ctx.fillText("+" + gap,x,y+4);
  }
  ctx.restore();

  // Draw active war lines between centroids of discovered factions
  ctx.save();
  ctx.strokeStyle = "rgba(255, 86, 110, 0.78)";
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  const drawnPairs = new Set();
  for (const k of g.kingdoms || []) {
    const ga = groups.get(k.id);
    if (!ga) continue;
    for (const foeId of k.wars || []) {
      const pairKey = Math.min(k.id, foeId) + ":" + Math.max(k.id, foeId);
      if (drawnPairs.has(pairKey)) continue;
      drawnPairs.add(pairKey);
      const gb = groups.get(foeId);
      if (!gb) continue;
      ctx.beginPath();
      ctx.moveTo(ga.sx / ga.w, ga.sy / ga.w);
      ctx.lineTo(gb.sx / gb.w, gb.sy / gb.w);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Draw faction labels & return clickable hotspots
  const hotspots = [];
  for (const grp of groups.values()) {
    const cx = grp.sx / grp.w;
    let cy = grp.sy / grp.w;
    if (cx < -120 || cx > cssW + 120 || cy < -40 || cy > cssH + 40) continue;
    const k = grp.fid > 0 ? kingdomById(g, grp.fid) : null;
    const label =
      grp.fid === 0
        ? lang === "ru"
          ? "Ваше королевство"
          : "Your Realm"
        : k?.name?.[lang] || k?.name?.ru || "#" + grp.fid;
    const [col] = colorByFaction.get(grp.fid) || ["#efc76c"];
    const atWarWithPlayer = grp.fid > 0 && isAtWar(g, grp.fid, 0);
    ctx.save();
    ctx.font = '700 13px "Source Sans 3", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(label).width + 18;
    // Keep neighbouring labels and click targets separate on a zoomed-out map.
    for (let j = 0; j < 8; j++) {
      const y = cy + (j % 2 ? 1 : -1) * Math.ceil(j/2) * 28;
      if (y >= 12 && y <= cssH-12 && !hotspots.some(h =>
          Math.abs(h.x-cx) < (tw+h.w)/2 + 4 && Math.abs(h.y-y) < 27)) {
        cy = y;
        break;
      }
    }
    if (overlay) overlay.getContext("2d").clearRect(cx-tw/2,cy-12,tw,24);
    ctx.fillStyle = "rgba(10, 20, 34, 0.88)";
    ctx.strokeStyle = atWarWithPlayer ? "#ff5b77" : col;
    ctx.lineWidth = atWarWithPlayer ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy - 12, tw, 24, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = atWarWithPlayer ? "#ffd0d8" : "#f5ebd4";
    ctx.fillText(label, cx, cy + 0.5);
    ctx.restore();
    hotspots.push({
      fid: grp.fid,
      x: cx,
      y: cy,
      w: tw,
      h: 24,
      city: grp.best,
    });
  }

  return { hotspots, ox, oy, mapPx, N, cam: view, cssW, cssH, layers };
}

function politicalLayers(g) {
  const N = g.size;
  const { owner, allCities, colorByFaction } = influenceGrid(g);

  // Paint map pixel buffer cleanly onto an offscreen N×N canvas then upscale crisply
  const off = document.createElement("canvas");
  off.width = off.height = N;
  const octx = off.getContext("2d");
  const img = octx.createImageData(N, N);
  const data = img.data;
  const baseTones = [
    [54, 66, 52],
    [66, 56, 44],
    [34, 54, 46],
    [38, 58, 56],
    [58, 62, 68],
    [24, 56, 78],
  ];
  const hexRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbMap = new Map();
  for (const [fid, [col, dark]] of colorByFaction.entries()) {
    rgbMap.set(fid, [hexRgb(col), hexRgb(dark)]);
  }

  for (let y = 0; y < N; y++) {
    const row = y * N;
    for (let x = 0; x < N; x++) {
      const i = row + x;
      const p = i * 4;
      const seen = !!g.seen[i];
      if (!seen) {
        data[p] = 10;
        data[p + 1] = 18;
        data[p + 2] = 31;
        data[p + 3] = 255;
        continue;
      }
      const fid = owner[i];
      const t = baseTones[g.terrain[i]] || baseTones[0];
      if (fid < 0) {
        data[p] = t[0];
        data[p + 1] = t[1];
        data[p + 2] = t[2];
        data[p + 3] = 255;
        continue;
      }
      const isBorder =
        (x > 0 && owner[i - 1] !== fid) ||
        (x < N - 1 && owner[i + 1] !== fid) ||
        (y > 0 && owner[i - N] !== fid) ||
        (y < N - 1 && owner[i + N] !== fid);
      const [fillC] = rgbMap.get(fid) || [[180, 180, 180]];
      const blend = isBorder ? 0.92 : 0.48;
      data[p] = Math.round(t[0] * (1 - blend) + fillC[0] * blend);
      data[p + 1] = Math.round(t[1] * (1 - blend) + fillC[1] * blend);
      data[p + 2] = Math.round(t[2] * (1 - blend) + fillC[2] * blend);
      data[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const known = allCities.filter(c => g.seen[(c.y-1)*N+c.x-1]);
  return {
    off, known, colorByFaction,
    frontiers: buildFrontiers(g, owner),
    nearPairs: borderPairs(g, known),
  };
}

// ============================================================================
// DAILY KINGDOMS SIMULATION (runs at dawn when g.finished === true)
// ============================================================================
// Exact Manhattan distance to the nearest town, ignoring terrain as before.
function cityDistances(n, towns) {
  const d = new Uint16Array(n * n).fill(2 * n);
  for (const c of towns) d[(c.y - 1) * n + c.x - 1] = 0;
  for (let i = 0; i < d.length; i++) {
    if (i % n) d[i] = Math.min(d[i], d[i - 1] + 1);
    if (i >= n) d[i] = Math.min(d[i], d[i - n] + 1);
  }
  for (let i = d.length - 1; i >= 0; i--) {
    if ((i + 1) % n) d[i] = Math.min(d[i], d[i + 1] + 1);
    if (i < d.length - n) d[i] = Math.min(d[i], d[i + n] + 1);
  }
  return d;
}

export function cleanupFallen(g, note) {
  const aliveIds = new Set(
    g.sites.filter(c => c.type === "city")
      .filter((c) => (c.factionId || 0) > 0 && c.humans > 0)
      .map((c) => c.factionId),
  );
  const fallen = g.kingdoms.filter((k) => !aliveIds.has(k.id));
  if (!fallen.length) return;
  for (const f of fallen) {
    note(
      g,
      "Держава " + f.name.ru + " прекратила существование.",
      "The realm of " + f.name.en + " has fallen.",
      "siege",
    );
    g.armies = g.armies.filter((a) => a.factionId !== f.id);
    for (const other of g.kingdoms) {
      other.wars = (other.wars || []).filter((w) => w !== f.id);
    }
  }
  g.kingdoms = g.kingdoms.filter((k) => aliveIds.has(k.id));
}

export function kingdomsTurn(g, api) {
  if (!g.finished && g.epoch !== 3) return;
  ensureKingdomState(g);
  const curDay = Math.max(
    Number.isInteger(g.elapsedDays) ? g.elapsedDays : 0,
    g.epoch === 3 && Number.isInteger(g.chaosTotalDay) ? g.chaosTotalDay : (g.day || 0),
  );
  const {
    valid,
    idx,
    tile,
    distance,
    roll,
    random,
    note,
    siteAt,
    enemyAt,
    spawnEnemy,
    createKingdomCity,
    defence,
    guardianFell,
    gainExperience,
    garrison,
  } = api;

  const allCities = () => g.sites.filter((s) => s.type === "city");

  // Helper: place an AI city on pos (destroying player watchtower or ruins if present!)
  const foundAICity = (pos, factionId) => {
    const existing = siteAt(g, pos);
    if (existing?.type === "ruins") {
      g.sites = g.sites.filter((o) => o !== existing);
    } else if (existing?.type === "tower") {
      g.sites = g.sites.filter((o) => o !== existing);
      const k = kingdomById(g, factionId);
      note(
        g,
        (k ? k.name.ru : "Поселенцы") +
          " застроили вашу дозорную башню (" +
          pos.x +
          ", " +
          pos.y +
          ")!",
        (k ? k.name.en : "Settlers") +
          " built a settlement over your watchtower (" +
          pos.x +
          ", " +
          pos.y +
          ")!",
        "build",
      );
    }
    const c = createKingdomCity(g, pos, factionId);
    // Founding a settlement still obeys Veil monster spawning rules!
    spawnEnemy(g, pos, 3);
    return c;
  };

  // 1. Remove kingdoms that lost their last city to monsters before this turn
  cleanupFallen(g, note);

  const surfaceMobs = g.enemies.concat(g.ghosts || []).filter((e) => !e.plane && !e.gone && e.level > 0);
  const surfaceParties = g.parties.filter((q) => !q.plane);
  const ablePartyIds = new Set(
    (g.heroes || [])
      .filter((h) => h.groupId === 1 && h.health.damage < h.health.mainStat * 100)
      .map((h) => h.partyId),
  );
  const activeSurfaceParties = surfaceParties.filter((q) => ablePartyIds.has(q.id));
  const activeArmies = (g.armies || []).filter((a) => a.level > 0);
  const blockerCities = allCities().filter(
    (c) => !(c.factionId > 0) && c.humans > 0 && (c.blockerLevel || 0) > 0,
  );
  const isBlockerZone = (pt) => {
    for (let i = 0; i < blockerCities.length; i++) {
      const bc = blockerCities[i];
      if (distance(bc, pt) <= BORDER_RANGE + bc.blockerLevel) return true;
    }
    return false;
  };

  // 2. Spawn 1 new Free Settlement on a free Plains tile with rich >= 8 (1.6-2.0), > 5 tiles from any city
  // Blocked during Age of Chaos (epoch === 3): humanity survives only in existing realms.
  if (g.epoch !== 3) {
    const towns = allCities();
    const okOrigin = (pt) => {
      if (!valid(pt.x, pt.y, g)) return false;
      const k = idx(pt.x, pt.y, g);
      if (g.terrain[k] !== 0 || g.rich[k] < 8) return false;
      const s = siteAt(g, pt);
      if (s && s.type !== "tower" && s.type !== "ruins") return false;
      if (surfaceParties.some((q) => distance(q, pt) <= 3)) return false;
      if (surfaceMobs.some((e) => distance(e, pt) <= 3)) return false;
      if (activeArmies.some((a) => distance(a, pt) <= 3)) return false;
      if (isBlockerZone(pt)) return false;
      return towns.every((c) => distance(c, pt) > 5);
    };
    let chosen = null;
    for (let tries = 0; tries < 220; tries++) {
      const pt = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
      if (okOrigin(pt)) {
        chosen = pt;
        break;
      }
    }
    if (chosen) {
      const pickedName = pickKingdomName(g, roll);
      const kid = g.nextKingdom++;
      const pal = pickKingdomColor(g, chosen);
      const e0 = roll(g, 0, 7);
      let e1 = roll(g, 0, 7);
      if (e1 === e0) e1 = (e0 + 1) % 8;
      const k = {
        id: kid,
        name: pickedName,
        bornDay: curDay,
        color: pal[0],
        colorDark: pal[1],
        emblem: [e0, e1],
        wars: [],
        favor: 0,
        bonusRoads: 0,
        lastExpandDay: curDay,
      };
      g.kingdoms.push(k);
      foundAICity(chosen, k.id);
      if (g.seen[idx(chosen.x, chosen.y, g)]) {
        note(
          g,
          "В мире возникло Свободное поселение " + k.name.ru + ".",
          "Free Settlement of " + k.name.en + " emerged in the world.",
          "build",
        );
      }
    }
  }

  // 3. Road milestones + Expansion within each kingdom's road reach
  const siteMap = new Map();
  const citiesByFac = new Map();
  for (const s of g.sites) {
    siteMap.set(idx(s.x, s.y, g), s);
    if (s.type === "city") {
      const fid = s.factionId || 0;
      let arr = citiesByFac.get(fid);
      if (!arr) {
        arr = [];
        citiesByFac.set(fid, arr);
      }
      arr.push(s);
    }
  }
  const partySet = new Set(surfaceParties.map((q) => idx(q.x, q.y, g)));
  const mobSet = new Set(surfaceMobs.map((e) => idx(e.x, e.y, g)));
  const armySet = new Set(activeArmies.map((a) => idx(a.x, a.y, g)));
  const rep = g.reputation || 0;
  const fullSanctity = rep <= -100;
  const allHostile = rep >= 100;
  const playerCities = citiesByFac.get(0) || [];
  const tested = new Uint32Array(g.size * g.size);
  const combatBlocked = new Uint32Array(g.size * g.size);
  const combatDist = new Uint16Array(g.size * g.size);
  const COMBAT_ZONE_RADIUS = 10;
  let pass = 0;
  let combatPass = 0;
  const markCombatZone = (sx, sy, mark) => {
    const r = COMBAT_ZONE_RADIUS;
    const minX = Math.max(1, sx - r);
    const maxX = Math.min(g.size, sx + r);
    const sz = g.size;
    for (let x = minX; x <= maxX; x++) {
      const rem = r - Math.abs(x - sx);
      const minY = Math.max(1, sy - rem);
      const maxY = Math.min(sz, sy + rem);
      const xm1 = x - 1;
      for (let y = minY; y <= maxY; y++) {
        combatBlocked[(y - 1) * sz + xm1] = mark;
      }
    }
  };
  const markCombatZoneBulk = (sources, mark) => {
    const sz = g.size;
    const total = sz * sz;
    combatDist.fill(65535);
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      combatDist[(s.y - 1) * sz + (s.x - 1)] = 0;
    }
    for (let y = 0; y < sz; y++) {
      const row = y * sz;
      for (let x = 0; x < sz; x++) {
        const i = row + x;
        let v = combatDist[i];
        if (x > 0 && combatDist[i - 1] + 1 < v) v = combatDist[i - 1] + 1;
        if (y > 0 && combatDist[i - sz] + 1 < v) v = combatDist[i - sz] + 1;
        combatDist[i] = v;
      }
    }
    for (let y = sz - 1; y >= 0; y--) {
      const row = y * sz;
      for (let x = sz - 1; x >= 0; x--) {
        const i = row + x;
        let v = combatDist[i];
        if (x + 1 < sz && combatDist[i + 1] + 1 < v) v = combatDist[i + 1] + 1;
        if (y + 1 < sz && combatDist[i + sz] + 1 < v) v = combatDist[i + sz] + 1;
        combatDist[i] = v;
        if (v <= COMBAT_ZONE_RADIUS) combatBlocked[i] = mark;
      }
    }
  };

  for (const k of g.kingdoms) {
    const myCities = citiesByFac.get(k.id) || [];
    if (!myCities.length) continue;
    const age = curDay - (k.bornDay || 0);
    while (
      (k.bonusRoads || 0) < ROAD_MILESTONES.length &&
      age >= ROAD_MILESTONES[k.bonusRoads || 0]
    ) {
      // Give +1 road level to largest city of this kingdom
      const main = myCities.reduce((a, b) => (b.humans > a.humans ? b : a));
      main.resourseLevel.stones = (main.resourseLevel.stones || 0) + 1;
      k.bonusRoads = (k.bonusRoads || 0) + 1;
    }

    // Expand inside road reach once population supports another town.
    // Early core (first 3 towns): 25 pop/town so Forest & Hills are claimed right at road level 1 (day 5+).
    // Afterwards: 80 pop/town to scale organically without flooding the map.
    const popNeed = myCities.length < 3 ? myCities.length * 25 : myCities.length * 80;
    const kPop = myCities.reduce((acc, c) => acc + (c.humans || 0), 0);
    if (kPop < popNeed) continue;
    const hubs = myCities.filter((c) => (c.resourseLevel.stones || 0) >= 1);
    if (!hubs.length) continue;

    // Zoned construction: forbid building within 10 tiles of active war enemies (hostile cities, armies, player parties).
    // Peaceful regions outside the combat zone keep expanding; monsters do not halt settlement expansion.
    const hasWars = (k.wars || []).length > 0;
    let curCombatMark = 0;
    if (hasWars) {
      combatPass++;
      curCombatMark = combatPass;
      const czSources = [];
      for (const fid of k.wars) {
        const foeCities = citiesByFac.get(fid);
        if (foeCities) {
          for (const fc of foeCities) {
            if (fc.humans > 0) czSources.push(fc);
          }
        }
      }
      for (const a of activeArmies) {
        if (a.factionId !== k.id && isAtWar(g, k.id, a.factionId)) {
          czSources.push(a);
        }
      }
      if (isAtWar(g, k.id, 0)) {
        for (const q of activeSurfaceParties) czSources.push(q);
      }
      if (czSources.length >= 45) {
        markCombatZoneBulk(czSources, curCombatMark);
      } else {
        for (let i = 0; i < czSources.length; i++) {
          markCombatZone(czSources[i].x, czSources[i].y, curCombatMark);
        }
      }
    }

    const ownedBiomes = new Set();
    const bestRichByBiome = [0, 0, 0, 0, 0, 0];
    let plainsCount = 0;
    for (const c of myCities) {
      const ci = idx(c.x, c.y, g);
      const tr = g.terrain[ci];
      const rich = g.rich[ci];
      ownedBiomes.add(tr);
      if (rich > bestRichByBiome[tr]) bestRichByBiome[tr] = rich;
      if (tr === 0) plainsCount++;
    }

    // Full deterministic scan: 3x3 ring around each hub (stones >= 1), plus Manhattan radius r (stones >= 2)
    pass++;
    const distances = myCities.length >= 24 ? cityDistances(g.size, myCities) : null;
    const best = [null, null, null, null];
    const bestScore = [-Infinity, -Infinity, -Infinity, -Infinity];
    const consider = (nx, ny) => {
      if (!valid(nx, ny, g)) return;
      const ci = idx(nx, ny, g);
      if (tested[ci] === pass) return;
      tested[ci] = pass;
      if (curCombatMark && combatBlocked[ci] === curCombatMark) return;
      const s = siteMap.get(ci);
      if (s && s.type !== "tower" && s.type !== "ruins") return;
      if (partySet.has(ci) || mobSet.has(ci) || armySet.has(ci)) return;
      const pt = { x: nx, y: ny };
      if (isBlockerZone(pt)) return;
      if ((fullSanctity || k.favor >= 100) && playerCities.some((pc) => distance(pc, pt) <= BORDER_RANGE))
        return;
      let minD = distances ? distances[ci] : Infinity;
      if (!distances) {
        for (const c of myCities) {
          const d = distance(c, pt);
          if (d < minD) minD = d;
        }
      }
      const tr = g.terrain[ci];
      const rich = g.rich[ci];
      // Strict 4-tier priority:
      // 0: Core growth base — Forest (2) or Hills (1) if missing, even low yield
      // 1: Strong food — Plains (0) >= 1.4 (rich >= 7) while < 2 Plains owned
      // 2: Any biome not yet owned by this kingdom (at least 1 of each)
      // 3: Upgrade better than existing biome OR peak 2.0 (rich >= 10) OR extra food >= 1.4
      if ((!ownedBiomes.has(2) && tr === 2) || (!ownedBiomes.has(1) && tr === 1)) {
        const sc = rich * 100 - minD * 5;
        if (sc > bestScore[0]) {
          bestScore[0] = sc;
          best[0] = pt;
        }
      } else if (tr === 0 && rich >= 7 && plainsCount < 2) {
        const sc = rich * 100 - minD * 5;
        if (sc > bestScore[1]) {
          bestScore[1] = sc;
          best[1] = pt;
        }
      } else if (!ownedBiomes.has(tr)) {
        const sc = rich * 100 - minD * 5;
        if (sc > bestScore[2]) {
          bestScore[2] = sc;
          best[2] = pt;
        }
      } else if (rich > bestRichByBiome[tr] || rich >= 10 || (tr === 0 && rich >= 7)) {
        const sc =
          (rich >= 10 ? 2000 : 0) +
          (rich > bestRichByBiome[tr] ? 500 : 0) +
          rich * 100 -
          minD * 5;
        if (sc > bestScore[3]) {
          bestScore[3] = sc;
          best[3] = pt;
        }
      }
    };

    const sz = g.size;
    for (const hub of hubs) {
      const r = Math.min(12, hub.resourseLevel.stones || 0);
      const hx = hub.x, hy = hub.y;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = hx + dx;
        if (nx < 1 || nx > sz) continue;
        const xm1 = nx - 1;
        for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const ny = hy + dy;
          if (ny < 1 || ny > sz) continue;
          const ci = (ny - 1) * sz + xm1;
          if (tested[ci] !== pass) consider(nx, ny);
        }
      }
      if (r >= 2) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = hx + dx;
          if (nx < 1 || nx > sz) continue;
          const xm1 = nx - 1;
          const absDx = dx < 0 ? -dx : dx;
          const maxDy = r - absDx;
          const minY = Math.max(1, hy - maxDy);
          const maxY = Math.min(sz, hy + maxDy);
          for (let ny = minY; ny <= maxY; ny++) {
            if (absDx <= 1 && Math.abs(ny - hy) <= 1) continue;
            const ci = (ny - 1) * sz + xm1;
            if (tested[ci] !== pass) consider(nx, ny);
          }
        }
      }
    }
    const targetSpot = best[0] || best[1] || best[2] || best[3];
    if (targetSpot) {
      const nc = foundAICity(targetSpot, k.id);
      if (nc) {
        siteMap.set(idx(nc.x, nc.y, g), nc);
        myCities.push(nc);
      }
      k.lastExpandDay = curDay;
    }
  }

  // 4. Diplomacy: border check (<= 5 tiles), Soft Protectorate (2x pop between AI), War & Peace
  // Precompute per-faction city lists & bounding boxes for fast O(1) far-pair rejection
  const factionIds = [0, ...g.kingdoms.map((k) => k.id)];
  const dipCities = new Map();
  const dipBbox = new Map();
  const addToDip = (fid, c) => {
    let arr = dipCities.get(fid);
    if (!arr) {
      arr = [];
      dipCities.set(fid, arr);
      dipBbox.set(fid, { minX: c.x, maxX: c.x, minY: c.y, maxY: c.y });
    } else {
      const b = dipBbox.get(fid);
      if (c.x < b.minX) b.minX = c.x;
      if (c.x > b.maxX) b.maxX = c.x;
      if (c.y < b.minY) b.minY = c.y;
      if (c.y > b.maxY) b.maxY = c.y;
    }
    arr.push(c);
  };
  for (const s of g.sites) {
    if (s.type === "city") addToDip(s.factionId || 0, s);
  }
  const dipDistCache = new Map();
  const minFactionDist = (aId, bId) => {
    const ca = dipCities.get(aId),
      cb = dipCities.get(bId);
    if (!ca?.length || !cb?.length) return Infinity;
    const ba = dipBbox.get(aId),
      bb = dipBbox.get(bId);
    const dx = ba.maxX < bb.minX ? bb.minX - ba.maxX : bb.maxX < ba.minX ? ba.minX - bb.maxX : 0;
    const dy = ba.maxY < bb.minY ? bb.minY - ba.maxY : bb.maxY < ba.minY ? ba.minY - bb.maxY : 0;
    if (dx + dy > BORDER_RANGE) return dx + dy;
    if (ca.length * cb.length > 6000) {
      const bigId = ca.length >= cb.length ? aId : bId;
      const small = ca.length >= cb.length ? cb : ca;
      const big = ca.length >= cb.length ? ca : cb;
      let grid = dipDistCache.get(bigId);
      if (!grid) {
        grid = cityDistances(g.size, big);
        dipDistCache.set(bigId, grid);
      }
      const sz = g.size;
      let best = Infinity;
      for (let i = 0; i < small.length; i++) {
        const s = small[i];
        const d = grid[(s.y - 1) * sz + (s.x - 1)];
        if (d < best) {
          best = d;
          if (best <= BORDER_RANGE) return best;
        }
      }
      return best;
    }
    let best = Infinity;
    for (const a of ca) {
      for (const b of cb) {
        const d = borderDistance(a,b);
        if (d < best) best = d;
        if (best <= BORDER_RANGE) return best;
      }
    }
    return best;
  };

  const annexed = new Set();
  // Reputation overrides diplomacy thresholds:
  // -100%: full peace with player; +100%+: all kingdoms at war with player (normal AI-AI diplomacy & goals stay intact).
  if (fullSanctity) {
    for (const k of g.kingdoms) {
      if (k.wasHegemon) continue;
      if (!k.manualWar && !(k.favor < 0)) setWar(g, k.id, 0, false);
    }
  } else if (allHostile) {
    for (const k of g.kingdoms) {
      setWar(g, k.id, 0, true);
    }
  } else {
    // Allied kingdoms (+100% standing) automatically end non-manual border wars (e.g. inherited via protectorate)
    for (const k of g.kingdoms) {
      if (k.wasHegemon) continue;
      if (isAtWar(g, k.id, 0) && !k.manualWar && (k.favor || 0) >= 100) {
        if (setWar(g, k.id, 0, false)) {
          note(
            g,
            "Союзные узы (+100%): " +
              kingdomTitle(g, k, "ru") +
              " прекратило войну с вами.",
            "Allied standing (+100%): " +
              kingdomTitle(g, k, "en") +
              " ended its war with you.",
            "build",
          );
        }
      }
    }
  }
  const PROTECTORATE_MAX_POP = 1500;
  const EMPIRE_MIN_POP = 10000;
  const dipPopOf = (fid) =>
    (dipCities.get(fid) || []).reduce((s, c) => s + (c.humans || 0), 0);
  const minDistToList = (pt, list) => {
    let best = Infinity;
    for (const c of list) {
      const d = distance(pt, c);
      if (d < best) best = d;
    }
    return best;
  };
  const annexProtectorate = (big, small, bigPop, smallPop) => {
    const kBig = kingdomById(g, big),
      kSmall = kingdomById(g, small);
    for (const c of dipCities.get(small) || []) {
      c.factionId = big;
      addToDip(big, c);
    }
    dipCities.delete(small);
    dipBbox.delete(small);
    for (const a of factionArmies(g, small)) a.factionId = big;
    setWar(g, big, small, false);
    annexed.add(small);
    if (kBig && kSmall) {
      note(
        g,
        kSmall.name.ru +
          " вошло под протекторат державы " +
          kBig.name.ru +
          " (" +
          bigPop +
          " против " +
          smallPop +
          " жителей).",
        kSmall.name.en +
          " joined " +
          kBig.name.en +
          " as a protectorate (" +
          bigPop +
          " vs " +
          smallPop +
          " pop).",
        "build",
      );
    }
  };
  const partitionProtectorate = (small, smallPop, claimants) => {
    if (claimants.length === 1) {
      annexProtectorate(claimants[0].id, small, claimants[0].pop, smallPop);
      return;
    }
    const kSmall = kingdomById(g, small);
    const smallCities = [...(dipCities.get(small) || [])];
    const snaps = claimants.map((cl) => ({
      id: cl.id,
      pop: cl.pop,
      origCities: [...(dipCities.get(cl.id) || [])],
    }));
    const gained = new Map();
    const cityOwner = new Map();
    for (const c of smallCities) {
      let best = null,
        bestD = Infinity;
      for (const cl of snaps) {
        const d = minDistToList(c, cl.origCities);
        if (
          d < bestD ||
          (d === bestD &&
            best &&
            (cl.pop > best.pop || (cl.pop === best.pop && cl.id < best.id)))
        ) {
          bestD = d;
          best = cl;
        }
      }
      if (!best) continue;
      c.factionId = best.id;
      addToDip(best.id, c);
      gained.set(best.id, (gained.get(best.id) || 0) + 1);
      cityOwner.set(c.id, best.id);
    }
    dipCities.delete(small);
    dipBbox.delete(small);
    const winners = snaps
      .filter((cl) => (gained.get(cl.id) || 0) > 0)
      .sort(
        (a, b) =>
          (gained.get(b.id) || 0) - (gained.get(a.id) || 0) ||
          b.pop - a.pop ||
          a.id - b.id,
      );
    for (const a of factionArmies(g, small)) {
      if (a.defense && a.cityId && cityOwner.has(a.cityId)) {
        a.factionId = cityOwner.get(a.cityId);
        continue;
      }
      let bestW = winners[0] || snaps[0],
        bestD = Infinity;
      for (const w of winners) {
        const d = minDistToList(a, dipCities.get(w.id) || w.origCities);
        if (
          d < bestD ||
          (d === bestD &&
            (w.pop > bestW.pop || (w.pop === bestW.pop && w.id < bestW.id)))
        ) {
          bestD = d;
          bestW = w;
        }
      }
      if (bestW) a.factionId = bestW.id;
    }
    for (const cl of snaps) setWar(g, cl.id, small, false);
    annexed.add(small);
    if (kSmall && winners.length === 1) {
      const kWin = kingdomById(g, winners[0].id);
      if (kWin) {
        note(
          g,
          kSmall.name.ru +
            " вошло под протекторат державы " +
            kWin.name.ru +
            " (" +
            winners[0].pop +
            " против " +
            smallPop +
            " жителей).",
          kSmall.name.en +
            " joined " +
            kWin.name.en +
            " as a protectorate (" +
            winners[0].pop +
            " vs " +
            smallPop +
            " pop).",
          "build",
        );
      }
    } else if (kSmall && winners.length >= 2) {
      const partsRu = winners
        .map((w) => {
          const kw = kingdomById(g, w.id);
          return (kw?.name.ru || "#" + w.id) + " (" + gained.get(w.id) + " гор.)";
        })
        .join(", ");
      const partsEn = winners
        .map((w) => {
          const kw = kingdomById(g, w.id);
          const n = gained.get(w.id);
          return (
            (kw?.name.en || "#" + w.id) +
            " (" +
            n +
            (n === 1 ? " town)" : " towns)")
          );
        })
        .join(", ");
      note(
        g,
        kSmall.name.ru + " разделено между державами: " + partsRu + ".",
        kSmall.name.en + " was partitioned between realms: " + partsEn + ".",
        "build",
      );
    }
  };

  // 4a. Resolve all AI protectorates / partitions BEFORE border war checks
  // so every eligible claimant competes by nearest town (not by kingdom ID order)
  // and newly touching borders between winners trigger immediately on the same turn.
  {
    const aiIds = factionIds
      .filter((id) => id > 0 && (dipCities.get(id)?.length || 0) > 0)
      .sort((a, b) => dipPopOf(a) - dipPopOf(b) || a - b);
    for (const sId of aiIds) {
      if (annexed.has(sId)) continue;
      const smallCities = dipCities.get(sId);
      if (!smallCities?.length) continue;
      const smallPop = dipPopOf(sId);
      if (smallPop >= PROTECTORATE_MAX_POP) continue;
      const claimants = [];
      for (const kId of aiIds) {
        if (kId === sId || annexed.has(kId)) continue;
        if (!(dipCities.get(kId)?.length > 0)) continue;
        const bigPop = dipPopOf(kId);
        if (bigPop < Math.max(50, smallPop * 2)) continue;
        const touching = minFactionDist(kId, sId) <= BORDER_RANGE;
        const empireWar = isAtWar(g, kId, sId) && bigPop >= EMPIRE_MIN_POP;
        if (touching || empireWar) {
          claimants.push({ id: kId, pop: bigPop });
        }
      }
      if (claimants.length > 0) {
        partitionProtectorate(sId, smallPop, claimants);
      }
    }
  }

  // 4b. Anti-hegemony coalition (>60% share triggers, <40% dissolves; Variant B):
  // Checks both the Player (>60% of all map towns, min 10 towns) and AI realms (>60% of AI population, min 10,000 pop).
  // All AI kingdoms >= 1,500 pop cease infighting (even across touching borders) and unite against the dominant Empire.
  // Small realms (< 1,500 pop) are NOT pulled into distant war with the target, and normal 5-tile protectorate absorption stays active.
  const COALITION_START_SHARE = 0.6;
  const COALITION_END_SHARE = 0.4;
  const PLAYER_COALITION_MIN_CITIES = 10;
  let coalTarget = null;
  {
    const aliveAi = factionIds.filter(
      (id) => id > 0 && !annexed.has(id) && (dipCities.get(id)?.length || 0) > 0,
    );
    const playerCityCount = dipCities.get(0)?.length || 0;
    let totalAiPop = 0;
    let totalAiCities = 0;
    let topId = null,
      topPop = 0;
    for (const id of aliveAi) {
      const pop = dipPopOf(id);
      totalAiPop += pop;
      totalAiCities += dipCities.get(id)?.length || 0;
      if (pop > topPop || (pop === topPop && topId != null && id < topId)) {
        topPop = pop;
        topId = id;
      }
    }
    const totalAllCities = playerCityCount + totalAiCities;
    if (g.coalitionTargetId != null) {
      const curId = g.coalitionTargetId;
      if (curId === 0) {
        if (playerCityCount <= 0 || aliveAi.length === 0) {
          g.coalitionTargetId = null;
        } else if (totalAllCities > 0 && playerCityCount < totalAllCities * COALITION_END_SHARE) {
          note(
            g,
            "Коалиция против вашей империи распущена: ваша доля городов упала ниже 40%.",
            "The coalition against your empire has dissolved: your share of towns fell below 40%.",
            "build",
          );
          g.coalitionTargetId = null;
        }
      } else {
        const curPop =
          !annexed.has(curId) && (dipCities.get(curId)?.length || 0) > 0
            ? dipPopOf(curId)
            : 0;
        const curK = kingdomById(g, curId);
        if (!curK || curPop <= 0) {
          g.coalitionTargetId = null;
        } else if (totalAiPop > 0 && curPop < totalAiPop * COALITION_END_SHARE) {
          note(
            g,
            "Коалиция распущена: влияние державы «" +
              curK.name.ru +
              "» упало ниже 40%.",
            'The coalition has dissolved: "' +
              curK.name.en +
              '" fell below 40% of realm population.',
            "build",
          );
          g.coalitionTargetId = null;
        }
      }
    }
    if (g.coalitionTargetId == null) {
      const majorAiCount = aliveAi.filter((id) => dipPopOf(id) >= PROTECTORATE_MAX_POP).length;
      if (
        playerCityCount >= PLAYER_COALITION_MIN_CITIES &&
        totalAllCities > 0 &&
        playerCityCount > totalAllCities * COALITION_START_SHARE &&
        majorAiCount >= 2
      ) {
        g.coalitionTargetId = 0;
        note(
          g,
          "Коалиция против вашей империи! Королевства мира прекратили междоусобицы и объединились против ваших земель!",
          "Coalition against your empire! The kingdoms of the world ceased infighting and united against your realm!",
          "siege",
        );
      } else if (
        topId != null &&
        topPop >= EMPIRE_MIN_POP &&
        totalAiPop > 0 &&
        topPop > totalAiPop * COALITION_START_SHARE
      ) {
        const coalitionMemberCount = aliveAi.filter(
          (id) => id !== topId && dipPopOf(id) >= PROTECTORATE_MAX_POP,
        ).length;
        if (coalitionMemberCount >= 2) {
          g.coalitionTargetId = topId;
          const kTop = kingdomById(g, topId);
          if (kTop) {
            note(
              g,
              "Коалиция против гегемонии! Королевства мира прекратили междоусобицы и объединились против державы «" +
                kTop.name.ru +
                "»!",
              'Coalition against hegemony! The kingdoms of the world ceased infighting and united against "' +
                kTop.name.en +
                '"!',
              "siege",
            );
          }
        }
      }
    }
    coalTarget = g.coalitionTargetId;
    if (coalTarget != null) {
      const members = aliveAi.filter(
        (id) => id !== coalTarget && dipPopOf(id) >= PROTECTORATE_MAX_POP,
      );
      for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
          setWar(g, members[i], members[j], false, true);
        }
        setWar(g, members[i], coalTarget, true, true);
      }
    }
  }

  // 4c. Border wars & peace checks using post-partition borders and coalition status
  for (let i = 0; i < factionIds.length; i++) {
    const aId = factionIds[i];
    if (annexed.has(aId)) continue;
    for (let j = i + 1; j < factionIds.length; j++) {
      const bId = factionIds[j];
      if (annexed.has(aId)) break;
      if (annexed.has(bId)) continue;
      if ((aId === 0 || bId === 0) && isHegemon(g, aId || bId)) continue;
      if (fullSanctity && (aId === 0 || bId === 0)) continue;
      if (!allHostile && (aId === 0 || bId === 0)) {
        const fk = kingdomById(g, aId || bId);
        if (fk && (fk.favor || 0) >= 100) continue;
      }
      const isCoalitionAllies =
        coalTarget != null &&
        aId > 0 &&
        bId > 0 &&
        aId !== coalTarget &&
        bId !== coalTarget &&
        dipPopOf(aId) >= PROTECTORATE_MAX_POP &&
        dipPopOf(bId) >= PROTECTORATE_MAX_POP;
      if (isCoalitionAllies) continue;
      const d = minFactionDist(aId, bId);
      if (d <= BORDER_RANGE) {
        // Kingdoms (1500+), Empires, comparable AI, or AI vs Player: declare border war!
        if (!isAtWar(g, aId, bId)) {
          setWar(g, aId, bId, true, true);
          const ka = aId > 0 ? kingdomById(g, aId) : null;
          const kb = bId > 0 ? kingdomById(g, bId) : null;
          if (aId === 0 || bId === 0) {
            const foe = kb || ka;
            if (foe) {
              note(
                g,
                "Нарушены границы! " +
                  kingdomTitle(g, foe, "ru") +
                  " объявило вам войну!",
                "Borders violated! " +
                  kingdomTitle(g, foe, "en") +
                  " declared war on you!",
                "siege",
              );
            }
          } else if (ka && kb) {
            note(
              g,
              "Началась война между " + ka.name.ru + " и " + kb.name.ru + ".",
              "War broke out between " + ka.name.en + " and " + kb.name.en + ".",
              "siege",
            );
          }
        }
      } else if (isAtWar(g, aId, bId) && aId > 0 && bId > 0) {
        // AI-AI war: Empires (10k+) and active coalition wars persist beyond 5-tile border until foe falls <1500 pop or coalition dissolves.
        const popA = dipPopOf(aId),
          popB = dipPopOf(bId);
        const bigPop = Math.max(popA, popB);
        const isCoalitionWar =
          coalTarget != null &&
          ((aId === coalTarget && popB >= PROTECTORATE_MAX_POP) ||
            (bId === coalTarget && popA >= PROTECTORATE_MAX_POP));
        if (bigPop < EMPIRE_MIN_POP && !isCoalitionWar) {
          // Smaller AI-AI border conflict resolved -> peace!
          setWar(g, aId, bId, false);
        }
      } else if (isAtWar(g, aId, bId) && (aId === 0 || bId === 0)) {
        const foe = kingdomById(g, aId || bId);
        const isPlayerCoalitionWar =
          coalTarget === 0 && foe && dipPopOf(foe.id) >= PROTECTORATE_MAX_POP;
        // End border war automatically if not manually declared by player, not in Coalition vs player, rep < 100%, and border is clear
        if (foe && !foe.manualWar && !isPlayerCoalitionWar && !(foe.favor < 0) && !allHostile && d > BORDER_RANGE) {
          setWar(g, aId, bId, false);
          note(
            g,
            "Граница очищена: " +
              kingdomTitle(g, foe, "ru") +
              " прекратило войну с вами.",
            "Border cleared: " +
              kingdomTitle(g, foe, "en") +
              " ended its war with you.",
            "build",
          );
        }
      }
    }
  }
  cleanupFallen(g, note);
  expelHostileArmiesFromCities(g);

  // 5a. Last-stand defense armies (50% of threatened city + kingdom smiths)
  syncCityDefense(g, { dissolve: true, rollFn: roll });
  const surfaceMonsters = g.enemies.concat(g.ghosts || []).filter((e) => !e.plane && !e.gone && e.level > 0);

  // 5b. Draft field armies (10% regional pop / 20 + smith bonus up to 2x) at nearest city to each threat
  const THREAT_RANGE = 15;
  const nearestOf = (from, list) =>
    list.reduce(
      (a, b) => (!a || distance(from, b) < distance(from, a) ? b : a),
      null,
    );

  // Fast spatial & faction indices for Phases 5b and 6 (updated in O(1) on city loss / army spawn)
  const p6WarMap = new Map();
  for (const k of g.kingdoms) p6WarMap.set(k.id, new Set(k.wars || []));
  const fastWar = (a, b) => a !== b && ((a > 0 && !!p6WarMap.get(a)?.has(b)) || (b > 0 && !!p6WarMap.get(b)?.has(a)));
  const p6CityByTile = new Map();
  const p6CitiesByFac = new Map();
  const p6SmithsByFac = new Map();
  const p6FieldArmiesByFac = new Map();
  const p6TotalArmyPowerByFac = new Map();
  const p6AllCities = [];
  for (const s of g.sites) {
    if (s.type !== "city") continue;
    p6AllCities.push(s);
    if (s.humans > 0) p6CityByTile.set(idx(s.x, s.y, g), s);
    const fid = s.factionId || 0;
    let arr = p6CitiesByFac.get(fid);
    if (!arr) { arr = []; p6CitiesByFac.set(fid, arr); }
    arr.push(s);
    const ore = s.resourseLevel?.ore || 0;
    if (ore > 0) p6SmithsByFac.set(fid, (p6SmithsByFac.get(fid) || 0) + ore);
  }
  for (const a of g.armies) {
    if (a.level <= 0) continue;
    p6TotalArmyPowerByFac.set(a.factionId, (p6TotalArmyPowerByFac.get(a.factionId) || 0) + a.level);
    if (a.defense) continue;
    let arr = p6FieldArmiesByFac.get(a.factionId);
    if (!arr) { arr = []; p6FieldArmiesByFac.set(a.factionId, arr); }
    arr.push(a);
  }
  const p6ArmyTiles = new Map();
  const addArmyTile = (a) => {
    const k = idx(a.x, a.y, g);
    let arr = p6ArmyTiles.get(k);
    if (!arr) { arr = []; p6ArmyTiles.set(k, arr); }
    arr.push(a);
  };
  const moveArmyTile = (a, oldX, oldY) => {
    if (a.x === oldX && a.y === oldY) return;
    const ok = idx(oldX, oldY, g);
    const arr = p6ArmyTiles.get(ok);
    if (arr) {
      const ix = arr.indexOf(a);
      if (ix >= 0) arr.splice(ix, 1);
      if (!arr.length) p6ArmyTiles.delete(ok);
    }
    addArmyTile(a);
  };
  for (const a of g.armies) if (a.level > 0) addArmyTile(a);
  const p6EnemyTiles = new Map();
  for (const e of surfaceMonsters) {
    const k = idx(e.x, e.y, g);
    let arr = p6EnemyTiles.get(k);
    if (!arr) { arr = []; p6EnemyTiles.set(k, arr); }
    arr.push(e);
  }
  const p6PartyTiles = new Set(surfaceParties.map((p) => idx(p.x, p.y, g)));
  const p6ActivePartyTiles = new Set(activeSurfaceParties.map((p) => idx(p.x, p.y, g)));
  const p6MilitiaTiles = new Map();
  for (const m of g.militia || []) {
    if (!(m.level > 0)) continue;
    const k = idx(m.x, m.y, g);
    let arr = p6MilitiaTiles.get(k);
    if (!arr) { arr = []; p6MilitiaTiles.set(k, arr); }
    arr.push(m);
  }

  const hostileCityAt = (factionId, pos) => {
    const s = p6CityByTile.get(idx(pos.x, pos.y, g));
    return s && s.humans > 0 && fastWar(factionId, s.factionId || 0) ? s : null;
  };
  const p6TargetPoolCache = new Map();
  const getTargetPool = (k) => {
    let pool = p6TargetPoolCache.get(k.id);
    if (!pool) {
      const warWithPlayer = fastWar(k.id, 0);
      const hasWars = (k.wars || []).length > 0;
      const allUnits = [
        ...surfaceMonsters,
        ...g.armies.filter((o) => o.level > 0 && !o.defense && fastWar(k.id, o.factionId)),
        ...(warWithPlayer ? activeSurfaceParties : []),
      ];
      const enemyCities = hasWars
        ? p6AllCities.filter((c) => c.humans > 0 && fastWar(k.id, c.factionId || 0))
        : [];
      pool = { allUnits, enemyCities };
      p6TargetPoolCache.set(k.id, pool);
    }
    return pool;
  };
  const armyTargets = (k) => {
    const { allUnits, enemyCities } = getTargetPool(k);
    return (from) => {
      let targetUnit = null,
        unitDist = Infinity;
      for (let i = 0; i < allUnits.length; i++) {
        const u = allUnits[i];
        if (u.gone || (u.level !== undefined && u.level <= 0)) continue;
        const d = distance(from, u);
        if (d <= THREAT_RANGE && d < unitDist) {
          unitDist = d;
          targetUnit = u;
        }
      }
      let targetCity = null,
        cityDist = Infinity;
      for (let i = 0; i < enemyCities.length; i++) {
        const c = enemyCities[i];
        if (c.humans <= 0) continue;
        const d = distance(from, c);
        if (d < cityDist) {
          cityDist = d;
          targetCity = c;
        }
      }
      if (!targetUnit && !targetCity) return null;
      // Closest target wins; on equal distance, city has priority
      if (targetCity && cityDist <= unitDist) {
        return { kind: "city", target: targetCity };
      }
      return { kind: "unit", target: targetUnit };
    };
  };
  const isTileOccupied = (pt) => {
    const k = idx(pt.x, pt.y, g);
    if (p6CityByTile.has(k) || p6PartyTiles.has(k)) return true;
    const aArr = p6ArmyTiles.get(k);
    if (aArr && aArr.some((o) => o.level > 0)) return true;
    const eArr = p6EnemyTiles.get(k);
    if (eArr && eArr.some((e) => !e.gone && e.level > 0)) return true;
    const mArr = p6MilitiaTiles.get(k);
    if (mArr && mArr.some((m) => m.level > 0)) return true;
    return false;
  };
  const hasHostileUnitAt = (factionId, pt) => {
    const k = idx(pt.x, pt.y, g);
    const eArr = p6EnemyTiles.get(k);
    if (eArr && eArr.some((e) => !e.gone && e.level > 0)) return true;
    const aArr = p6ArmyTiles.get(k);
    if (aArr && aArr.some((o) => o.level > 0 && fastWar(factionId, o.factionId))) return true;
    if (fastWar(factionId, 0) && p6PartyTiles.has(k)) return true;
    return false;
  };
  const distSq = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const pickSpawnTile = (factionId, spawnCity, towards) => {
    if (!towards) return { x: spawnCity.x, y: spawnCity.y };
    const validAdj = STEPS.map(([dx, dy]) => ({
      x: spawnCity.x + dx,
      y: spawnCity.y + dy,
    })).filter((pt) => valid(pt.x, pt.y, g) && !hostileCityAt(factionId, pt));
    const freeAdj = validAdj.filter((pt) => !isTileOccupied(pt));
    const safeAdj = freeAdj.length
      ? freeAdj
      : validAdj.filter((pt) => !hasHostileUnitAt(factionId, pt));
    const pool = safeAdj.length ? safeAdj : validAdj;
    if (!pool.length) return { x: spawnCity.x, y: spawnCity.y };
    pool.sort(
      (p1, p2) =>
        distance(p1, towards) - distance(p2, towards) ||
        distSq(p1, towards) - distSq(p2, towards),
    );
    return pool[0];
  };
  const DRAFT_REGION_RADIUS = 10;
  const spawnedIds = new Set();
  const draftFieldAt = (k, myCities, spawnCity, towards = null) => {
    const regionCities = spawnCity
      ? myCities.filter(
          (c) => Math.abs(c.x - spawnCity.x) + Math.abs(c.y - spawnCity.y) <= DRAFT_REGION_RADIUS,
        )
      : myCities;
    const totalPop = regionCities.reduce((a, c) => a + (c.humans || 0), 0);
    const draft = Math.floor(totalPop * 0.1);
    const base = Math.floor(draft / 20);
    if (base < 1) return null;
    const smiths = p6SmithsByFac.get(k.id) || 0;
    const bonus = Math.min(base, Math.floor(smiths / 10));
    const power = base + bonus;
    if (power < 1) return null;
    let left = draft;
    for (const c of regionCities) {
      const share = Math.min(
        Math.max(0, c.humans - 1),
        Math.floor((draft * c.humans) / Math.max(1, totalPop)),
      );
      c.humans -= share;
      left -= share;
    }
    for (const c of regionCities) {
      if (left <= 0) break;
      const take = Math.min(Math.max(0, c.humans - 1), left);
      c.humans -= take;
      left -= take;
    }
    const pos = pickSpawnTile(k.id, spawnCity, towards);
    const army = {
      id: g.nextArmy++,
      victories: 0,
      factionId: k.id,
      x: pos.x,
      y: pos.y,
      level: power,
      ai: roll(g, 1, 3),
    };
    g.armies.push(army);
    addArmyTile(army);
    p6TotalArmyPowerByFac.set(k.id, (p6TotalArmyPowerByFac.get(k.id) || 0) + power);
    p6TargetPoolCache.clear();
    spawnedIds.add(army.id);
    return army;
  };

  const MOBILIZATION_MIN_POP = 1500;
  for (const k of g.kingdoms) {
    const myCities = p6CitiesByFac.get(k.id) || [];
    if (!myCities.length) continue;
    const fieldArmies = (p6FieldArmiesByFac.get(k.id) || []).slice();
    const warWithPlayer = fastWar(k.id, 0);
    const inWar = (k.wars || []).length > 0;
    const kPop = myCities.reduce((s, c) => s + (c.humans || 0), 0);

    // Wartime capital mobilization reserve for Kingdoms+ (>= 1,500 pop):
    // Accumulates daily population growth of all towns; every 6-12 days drafts from top 1/3 towns (remainder to top-1, >=1 pop floor).
    // Pauses starting a new cycle (holding mobReserve at 0) while total kingdom army strength exceeds total population.
    if (inWar && kPop >= MOBILIZATION_MIN_POP) {
      const totalArmyPower = p6TotalArmyPowerByFac.get(k.id) || 0;
      if (!(k.mobTimer > 0)) {
        if (totalArmyPower > kPop) {
          k.mobReserve = 0;
          k.mobTimer = 0;
        } else {
          k.mobTimer = roll(g, 6, 12);
        }
      }
      if (k.mobTimer > 0) {
        let dailyGrowth = 0;
        for (const c of myCities) {
          if (c.humans > 0) dailyGrowth += (c.growth || 0) + (c.resourseLevel?.wood || 0);
        }
        k.mobReserve = (k.mobReserve || 0) + dailyGrowth;
        k.mobTimer -= 1;
        if (k.mobTimer <= 0) {
          const wanted = Math.max(0, Math.floor(k.mobReserve || 0));
          k.mobReserve = 0;
          let actualDraft = 0;
          let spawnedPower = 0;
          if (wanted >= 20) {
            const sortedCities = [...myCities].sort(
              (a, b) => (b.humans || 0) - (a.humans || 0) || a.id - b.id,
            );
            const capital = sortedCities[0];
            const topCount = Math.max(1, Math.ceil(sortedCities.length / 3));
            const topThird = sortedCities.slice(0, topCount);
            const topPop = topThird.reduce((s, c) => s + (c.humans || 0), 0);
            let left = wanted;
            if (topPop > 0) {
              for (const c of topThird) {
                const share = Math.floor((wanted * (c.humans || 0)) / topPop);
                const take = Math.min(Math.max(0, (c.humans || 0) - 1), share);
                c.humans -= take;
                left -= take;
                actualDraft += take;
              }
            }
            // Transfer any remaining draft debt to top-1 city first (keeping >= 1 pop), then remaining top 1/3 towns
            if (left > 0 && capital) {
              const capTake = Math.min(Math.max(0, (capital.humans || 0) - 1), left);
              capital.humans -= capTake;
              left -= capTake;
              actualDraft += capTake;
            }
            if (left > 0) {
              for (const c of topThird) {
                if (left <= 0) break;
                const extra = Math.min(Math.max(0, (c.humans || 0) - 1), left);
                c.humans -= extra;
                left -= extra;
                actualDraft += extra;
              }
            }
            const base = Math.floor(actualDraft / 20);
            if (base >= 1 && capital) {
              const smiths = p6SmithsByFac.get(k.id) || 0;
              const bonus = Math.min(base, Math.floor(smiths / 10));
              const power = base + bonus;
              spawnedPower = power;
              const warPool = [
                ...p6AllCities.filter(
                  (ec) => ec.humans > 0 && fastWar(k.id, ec.factionId || 0),
                ),
                ...g.armies.filter(
                  (o) =>
                    o.level > 0 &&
                    !o.defense &&
                    fastWar(k.id, o.factionId) &&
                    distance(capital, o) <= THREAT_RANGE,
                ),
                ...(warWithPlayer
                  ? activeSurfaceParties.filter((p) => distance(capital, p) <= THREAT_RANGE)
                  : []),
              ];
              const towards = nearestOf(capital, warPool);
              const pos = pickSpawnTile(k.id, capital, towards);
              const mobArmy = {
                id: g.nextArmy++,
                victories: 0,
                factionId: k.id,
                x: pos.x,
                y: pos.y,
                level: power,
                ai: roll(g, 1, 3),
              };
              g.armies.push(mobArmy);
              addArmyTile(mobArmy);
              p6TotalArmyPowerByFac.set(k.id, (p6TotalArmyPowerByFac.get(k.id) || 0) + power);
              p6TargetPoolCache.clear();
              spawnedIds.add(mobArmy.id);
              fieldArmies.push(mobArmy);
            }
          }
          const afterPop = Math.max(0, kPop - actualDraft);
          const afterArmyPower = totalArmyPower + spawnedPower;
          k.mobTimer = afterArmyPower > afterPop ? 0 : roll(g, 6, 12);
        }
      }
    } else if (k.mobReserve || k.mobTimer) {
      k.mobReserve = 0;
      k.mobTimer = 0;
    }

    const threats = [];
    let nearGridD = null, nearGridIdx = null;
    if (myCities.length >= 24) {
      const sz = g.size;
      const tot = sz * sz;
      nearGridD = new Uint16Array(tot);
      nearGridIdx = new Int32Array(tot);
      nearGridD.fill(65535);
      nearGridIdx.fill(-1);
      for (let i = 0; i < myCities.length; i++) {
        const c = myCities[i];
        const ci = (c.y - 1) * sz + (c.x - 1);
        const prev = nearGridIdx[ci];
        if (prev < 0 || c.humans > myCities[prev].humans) {
          nearGridD[ci] = 0;
          nearGridIdx[ci] = i;
        }
      }
      const relax = (i, ni) => {
        const nd = nearGridD[ni] + 1;
        if (nd > nearGridD[i]) return;
        const nIdx = nearGridIdx[ni];
        if (nIdx < 0) return;
        if (nd < nearGridD[i] || myCities[nIdx].humans > myCities[nearGridIdx[i]].humans) {
          nearGridD[i] = nd;
          nearGridIdx[i] = nIdx;
        }
      };
      for (let y = 0; y < sz; y++) {
        const row = y * sz;
        for (let x = 0; x < sz; x++) {
          const i = row + x;
          if (x > 0) relax(i, i - 1);
          if (y > 0) relax(i, i - sz);
        }
      }
      for (let y = sz - 1; y >= 0; y--) {
        const row = y * sz;
        for (let x = sz - 1; x >= 0; x--) {
          const i = row + x;
          if (x + 1 < sz) relax(i, i + 1);
          if (y + 1 < sz) relax(i, i + sz);
        }
      }
    }
    const addThreat = (pos, isCity = false) => {
      let bestC = null,
        bestD = Infinity;
      if (nearGridD) {
        const ci = (pos.y - 1) * g.size + (pos.x - 1);
        const ni = nearGridIdx[ci];
        if (ni >= 0) {
          bestD = nearGridD[ci];
          bestC = myCities[ni];
        }
      } else {
        for (const c of myCities) {
          const d = distance(pos, c);
          if (d < bestD || (d === bestD && (!bestC || c.humans > bestC.humans))) {
            bestD = d;
            bestC = c;
          }
        }
      }
      if (!bestC) return;
      if (!isCity && bestD > THREAT_RANGE) return;
      threats.push({ pos, city: bestC, dist: bestD, isCity });
    };
    for (const e of surfaceMonsters) addThreat(e, false);
    if (warWithPlayer) {
      for (const p of activeSurfaceParties) addThreat(p, false);
    }
    for (const o of g.armies) {
      if (o.level <= 0 || o.defense || !fastWar(k.id, o.factionId)) continue;
      addThreat(o, false);
    }
    if ((k.wars || []).length > 0) {
      for (const ec of p6AllCities) {
        if (ec.humans <= 0 || !fastWar(k.id, ec.factionId || 0)) continue;
        addThreat(ec, true);
      }
    }
    threats.sort(
      (a, b) =>
        a.dist - b.dist || (b.isCity ? 1 : 0) - (a.isCity ? 1 : 0),
    );
    const handledCities = new Set();
    for (const th of threats) {
      if (handledCities.has(th.city.id)) continue;
      handledCities.add(th.city.id);
      const nearestArmyDist = fieldArmies.reduce(
        (m, a) => Math.min(m, distance(a, th.pos)),
        Infinity,
      );
      if (th.dist >= nearestArmyDist) continue;
      const spawned = draftFieldAt(k, myCities, th.city, th.pos);
      if (!spawned) continue;
      fieldArmies.push(spawned);
    }
    if (fieldArmies.length === 0 && (k.wars || []).length > 0) {
      const warTargets = [
        ...p6AllCities.filter(
          (c) => c.humans > 0 && fastWar(k.id, c.factionId || 0),
        ),
        ...g.armies.filter(
          (o) => o.level > 0 && !o.defense && fastWar(k.id, o.factionId),
        ),
        ...(warWithPlayer ? activeSurfaceParties : []),
      ];
      let spawnCity = myCities.reduce((a, b) => (b.humans > a.humans ? b : a));
      let bestTarget = null;
      if (warTargets.length) {
        let bestD = Infinity;
        for (const c of myCities) {
          for (const wt of warTargets) {
            const d = distance(c, wt);
            if (d < bestD || (d === bestD && c.humans > spawnCity.humans)) {
              bestD = d;
              spawnCity = c;
              bestTarget = wt;
            }
          }
        }
      }
      draftFieldAt(k, myCities, spawnCity, bestTarget);
    }
  }

  // 6. Move armies and resolve combat (vs monsters, enemy armies, enemy cities)
  const stepToward = (a, target) => {
    const dx = Math.sign(target.x - a.x),
      dy = Math.sign(target.y - a.y);
    if (dx && (!dy || a.ai === 2 || (a.ai !== 3 && roll(g, 0, 1)))) a.x += dx;
    else if (dy) a.y += dy;
  };
  const besiegeCity = (a, k, targetCity) => {
    const isPlayerCity = (targetCity.factionId || 0) === 0;
    if (!isPlayerCity) {
      const targetK = kingdomById(g, targetCity.factionId);
      if (targetK) targetK.lastSiegeDay = curDay;
    }
    const rawDef = isPlayerCity
      ? defence(g, targetCity)
      : (targetCity.resourseLevel?.gems || 0) + cityGarrisonPower(g, targetCity);
    const loss = Math.min(a.level, targetCity.humans);
    const hit = Math.min(a.level, rawDef);
    targetCity.humans -= loss;
    a.level -= hit;
    if (isPlayerCity && api.damageCityBlocker) api.damageCityBlocker(g, targetCity);
    if (!a.level && isPlayerCity) api.playerVictory(g, a);
    if (isPlayerCity && hit > 0) {
      for (const h of garrison(g, targetCity))
        if (h.groupId === 1) gainExperience(h, hit, () => random(g));
    }
    if (isPlayerCity) {
      note(
        g,
        targetCity.name.ru +
          " атакует армия " +
          k.name.ru +
          "! Потери жителей " +
          loss +
          " · Урон армии " +
          hit +
          ".",
        targetCity.name.en +
          " is besieged by " +
          k.name.en +
          "'s army! Pop lost " +
          loss +
          " · Army dmg " +
          hit +
          ".",
        "siege",
      );
    }
    if (targetCity.humans <= 0) {
      if (a.level > 0) a.victories = (a.victories || 0) + 1;
      if (isPlayerCity && targetCity.governors?.length && api.evacuateGovernors) {
        const captorAlive = a.level > 0;
        if (captorAlive) {
          a.x = targetCity.x;
          a.y = targetCity.y;
        }
        api.evacuateGovernors(g, targetCity, captorAlive);
        p6PartyTiles.add(idx(targetCity.x, targetCity.y, g));
      }
      g.sites = g.sites.filter((s) => s !== targetCity);
      p6CityByTile.delete(idx(targetCity.x, targetCity.y, g));
      const lostOre = targetCity.resourseLevel?.ore || 0;
      if (lostOre > 0) {
        const tfid = targetCity.factionId || 0;
        p6SmithsByFac.set(tfid, Math.max(0, (p6SmithsByFac.get(tfid) || 0) - lostOre));
      }
      releaseCityDefense(g, targetCity);
      p6TargetPoolCache.clear();
      if (isPlayerCity || g.seen[idx(targetCity.x, targetCity.y, g)]) {
        note(
          g,
          "Армия " + k.name.ru + " разрушила " + targetCity.name.ru + "!",
          k.name.en + "'s army destroyed " + targetCity.name.en + "!",
          "siege",
        );
      }
    }
  };
  const advanceOrBesiege = (a, k, kind, target) => {
    if (kind === "city" && distance(a, target) <= 1) {
      besiegeCity(a, k, target);
      return;
    }
    if (kind === "unit" && distance(a, target) <= 1) {
      const shelter = hostileCityAt(a.factionId, target);
      if (shelter) {
        besiegeCity(a, k, shelter);
        return;
      }
    }
    if (distance(a, target) > 0) {
      const old = { x: a.x, y: a.y };
      stepToward(a, target);
      const blocker = hostileCityAt(a.factionId, a);
      if (blocker) {
        a.x = old.x;
        a.y = old.y;
        besiegeCity(a, k, blocker);
      }
    }
  };

  const cityOwnerById = new Map(
    p6AllCities.map((c) => [c.id, c.factionId || 0]),
  );
  const myPlayerTowns = new Set((p6CitiesByFac.get(0) || []).map(c => c.id));
  const guardTiles = new Set();
  for (const a of g.armies) {
    if (a.level <= 0 || a.defense) continue;
    const aTile = idx(a.x, a.y, g);
    if (a.hold) {
      if (fastWar(a.factionId, 0) && p6PartyTiles.has(aTile)) {
        guardTiles.add(aTile + ":" + a.factionId);
      } else {
        delete a.hold;
      }
    }
  }
  for (const a of g.armies) {
    if (a.level <= 0 || a.defense) continue;
    const k = kingdomById(g, a.factionId);
    if (!k) {
      a.level = 0;
      continue;
    }
    const startX = a.x, startY = a.y;
    const startTile = idx(startX, startY, g);
    // Stay put if engaged with an active hostile player party, or if designated as the guard holding captured parties.
    // Other friendly armies passing through a tile with already-guarded captured parties keep moving without jamming.
    if (fastWar(a.factionId, 0) && p6PartyTiles.has(startTile)) {
      if (p6ActivePartyTiles.has(startTile)) continue;
      const gKey = startTile + ":" + a.factionId;
      if (a.hold || !guardTiles.has(gKey)) {
        const mobile = api.postPrisonGuard(g, a);
        if (mobile) {
          // The for-of loop visits the appended field army later this turn.
          addArmyTile(mobile);
          p6TargetPoolCache.clear();
        }
        if (a.hold) {
          guardTiles.add(gKey);
          continue;
        }
      }
    }
    const rawMyCities = p6CitiesByFac.get(k.id);
    const myCities = rawMyCities ? rawMyCities.filter((c) => c.humans > 0) : [];
    if (!myCities.length) {
      a.level = 0;
      continue;
    }
    let moved = spawnedIds.has(a.id);
    if (!moved) {
      const plan = armyTargets(k)(a);
      if (plan) {
        advanceOrBesiege(a, k, plan.kind, plan.target);
        moved = true;
      }
    }
    if (!moved) {
      // Priority 3: Peaceful patrol staying within 5 tiles of nearest own city
      const opts = STEPS.map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy })).filter(
        (pt) =>
          valid(pt.x, pt.y, g) &&
          !hostileCityAt(a.factionId, pt) &&
          myCities.some((c) => distance(pt, c) <= 5),
      );
      if (opts.length) Object.assign(a, opts[roll(g, 0, opts.length - 1)]);
      else {
        const home = nearestOf(a, myCities);
        if (home) {
          const old = { x: a.x, y: a.y };
          stepToward(a, home);
          const blocker = hostileCityAt(a.factionId, a);
          if (blocker) {
            a.x = old.x;
            a.y = old.y;
            besiegeCity(a, k, blocker, false);
          }
        }
      }
    }
    moveArmyTile(a, startX, startY);
    const tileKey = idx(a.x, a.y, g);

    // Resolve tile clash vs Monsters
    const tileEnemies = p6EnemyTiles.get(tileKey);
    if (tileEnemies) {
      for (const e of tileEnemies) {
        if (a.level <= 0) break;
        if (e.gone || e.level <= 0) continue;
        const loss = Math.min(a.level, e.level);
        a.level -= loss;
        e.level -= loss;
        if (e.level <= 0) {
          if (a.level > 0) a.victories = (a.victories || 0) + 1;
          e.gone = true;
          if (!e.ghost) guardianFell(g, e);
        }
      }
    }
    // Resolve tile clash vs hostile Kingdom Armies
    const tileArmies = p6ArmyTiles.get(tileKey);
    if (tileArmies && tileArmies.length > 1) {
      for (const o of tileArmies) {
        if (a.level <= 0) break;
        if (o === a || o.level <= 0 || !fastWar(a.factionId, o.factionId))
          continue;
        const loss = Math.min(a.level, o.level);
        a.level -= loss;
        o.level -= loss;
        const winner = a.level > 0 ? a : o.level > 0 ? o : null;
        if (winner) winner.victories = (winner.victories || 0) + 1;
      }
    }
    // Resolve tile clash vs hostile Militia (player or enemy kingdom)
    if (a.level > 0) {
      const tileMilitia = p6MilitiaTiles.get(tileKey);
      if (tileMilitia) {
        for (const m of tileMilitia) {
          if (a.level <= 0) break;
          if (m.level <= 0) continue;
          const mFid = cityOwnerById.get(m.cityId) ?? 0;
          if (!fastWar(a.factionId, mFid)) continue;
          const loss = Math.min(a.level, m.level);
          a.level -= loss;
          m.level -= loss;
          if (!a.level && myPlayerTowns.has(m.cityId)) api.playerVictory(g, a);
          if (a.level > 0 && !m.level) a.victories = (a.victories || 0) + 1;
        }
      }
    }
  }

  // Merge friendly field armies standing on the same tile and drop dead ones.
  // Defense and captor-guard (hold) armies stay separate from passing field armies so transit troops do not get glued.
  const merged = new Map();
  g.armies = g.armies.filter((a) => {
    if (a.level <= 0) return false;
    const key =
      idx(a.x, a.y, g) +
      ":" +
      a.factionId +
      (a.defense ? ":def:" + a.id : a.hold ? ":hold" : "");
    const host = merged.get(key);
    if (!host) {
      merged.set(key, a);
      return true;
    }
    host.level += a.level;
    host.victories = Math.max(host.victories || 0, a.victories || 0);
    return false;
  });
  g.enemies = g.enemies.filter((e) => !e.gone && e.level > 0);
  g.ghosts = (g.ghosts || []).filter(e => !e.gone && e.level > 0);
  if (g.militia) g.militia = g.militia.filter((m) => m.level > 0);
  cleanupFallen(g, note);
  // Immediately raise 50% defense for any city newly threatened at dist <= 1 after Phase 6 movement
  syncCityDefense(g, { dissolve: false, rollFn: roll });
}
