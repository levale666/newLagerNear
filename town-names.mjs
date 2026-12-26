// Keep the original stems first, including the English compound spellings.
const prefixes = [
  ["Ясеневый", "Ash"],
  ["Лунный", "Moon"],
  ["Сосновый", "Pine"],
  ["Тихий", "Still"],
  ["Туманный", "Mist"],
  ["Вересковый", "Heather"],
  ["Северный", "North"],
  ["Дымный", "Smoke"],
  ["Каменный", "Stone"],
  ["Золотой", "Gold"],

  ["Медный", "Copper"],
  ["Серебряный", "Silver"],
  ["Звёздный", "Star"],
  ["Вороний", "Raven"],
  ["Соколиный", "Falcon"],
  ["Янтарный", "Amber"],
  ["Снежный", "Snow"],
  ["Олений", "Stag"],
  ["Волчий", "Wolf"],
  ["Дубовый", "Oak"],

  ["Берёзовый", "Birch"],
  ["Липовый", "Linden"],
  ["Ивовый", "Willow"],
  ["Вязовый", "Elm"],
  ["Еловый", "Spruce"],
  ["Кедровый", "Cedar"],
  ["Кленовый", "Maple"],
  ["Рябиновый", "Rowan"],
  ["Ольховый", "Alder"],
  ["Осиновый", "Aspen"],

  ["Железный", "Iron"],
  ["Оловянный", "Tin"],
  ["Стальной", "Steel"],
  ["Бронзовый", "Bronze"],
  ["Гранитный", "Granite"],
  ["Кремнёвый", "Flint"],
  ["Мраморный", "Marble"],
  ["Хрустальный", "Crystal"],
  ["Жемчужный", "Pearl"],
  ["Изумрудный", "Emerald"],

  ["Медвежий", "Bear"],
  ["Лисий", "Fox"],
  ["Заячий", "Hare"],
  ["Змеиный", "Adder"],
  ["Барсучий", "Badger"],
  ["Рысий", "Lynx"],
  ["Кабаний", "Boar"],
  ["Зубриный", "Bison"],
  ["Бобровый", "Beaver"],
  ["Драконий", "Dragon"],

  ["Орлиный", "Eagle"],
  ["Ястребиный", "Hawk"],
  ["Лебединый", "Swan"],
  ["Совиный", "Owl"],
  ["Журавлиный", "Crane"],
  ["Цаплиный", "Heron"],
  ["Соловьиный", "Nightingale"],
  ["Голубиный", "Dove"],
  ["Ласточкин", "Swallow"],
  ["Воробьиный", "Sparrow"],

  ["Южный", "South"],
  ["Восточный", "East"],
  ["Западный", "West"],
  ["Дальний", "Far"],
  ["Высокий", "High"],
  ["Нижний", "Low"],
  ["Старый", "Old"],
  ["Новый", "New"],
  ["Великий", "Great"],
  ["Малый", "Little"],

  ["Белый", "White"],
  ["Чёрный", "Black"],
  ["Серый", "Grey"],
  ["Зелёный", "Green"],
  ["Алый", "Scarlet"],
  ["Синий", "Blue"],
  ["Красный", "Red"],
  ["Багряный", "Crimson"],
  ["Лазурный", "Azure"],
  ["Тёмный", "Dark"],

  ["Солнечный", "Sun"],
  ["Грозовой", "Storm"],
  ["Морозный", "Frost"],
  ["Ледяной", "Ice"],
  ["Ветреный", "Wind"],
  ["Облачный", "Cloud"],
  ["Громовой", "Thunder"],
  ["Рассветный", "Dawn"],
  ["Сумеречный", "Dusk"],
  ["Огненный", "Fire"],

  ["Королевский", "Kings"],
  ["Княжий", "Princes"],
  ["Рыцарский", "Knights"],
  ["Вольный", "Free"],
  ["Светлый", "Bright"],
  ["Святой", "Holy"],
  ["Дивный", "Fair"],
  ["Тенистый", "Shade"],
  ["Терновый", "Thorn"],
  ["Яблоневый", "Apple"],
];

const places = [
  ["Брод", "ford"],
  ["Ключ", "spring"],
  ["Яр", "cliff"],
  ["Берег", "bank"],
  ["Кряж", "ridge"],
  ["Дол", "vale"],
  ["Холм", "hill"],
  ["Мыс", "point"],
  ["Предел", "reach"],
  ["Бор", "wood"],

  ["Перевал", "pass"],
  ["Утёс", "crag"],
  ["Пик", "peak"],
  ["Бугор", "knoll"],
  ["Венец", "crown"],
  ["Склон", "slope"],
  ["Гребень", "crest"],
  ["Курган", "barrow"],
  ["Порог", "ledge"],
  ["Откос", "scar"],

  ["Ручей", "brook"],
  ["Поток", "stream"],
  ["Родник", "well"],
  ["Залив", "bay"],
  ["Пролив", "sound"],
  ["Водопад", "fall"],
  ["Водоворот", "swirl"],
  ["Омут", "pool"],
  ["Плёс", "water"],
  ["Рукав", "branch"],

  ["Остров", "isle"],
  ["Архипелаг", "isles"],
  ["Прибой", "surf"],
  ["Порт", "port"],
  ["Причал", "quay"],
  ["Пирс", "pier"],
  ["Маяк", "beacon"],
  ["Риф", "reef"],
  ["Волнолом", "break"],
  ["Затон", "haven"],

  ["Лес", "forest"],
  ["Ельник", "holt"],
  ["Перелесок", "copse"],
  ["Сад", "garden"],
  ["Луг", "mead"],
  ["Выгон", "lea"],
  ["Лог", "hollow"],
  ["Овраг", "glen"],
  ["Пустырь", "moor"],
  ["Край", "land"],

  ["Град", "burg"],
  ["Замок", "castle"],
  ["Форт", "fort"],
  ["Острог", "stockade"],
  ["Бастион", "bastion"],
  ["Редут", "redoubt"],
  ["Оплот", "hold"],
  ["Донжон", "keep"],
  ["Вал", "wall"],
  ["Щит", "shield"],

  ["Дозор", "watch"],
  ["Пост", "post"],
  ["Рубеж", "march"],
  ["Заслон", "guard"],
  ["Стан", "camp"],
  ["Удел", "ward"],
  ["Двор", "court"],
  ["Посад", "town"],
  ["Хутор", "stead"],
  ["Приют", "rest"],

  ["Мост", "bridge"],
  ["Тракт", "road"],
  ["Путь", "way"],
  ["Разъезд", "cross"],
  ["Поворот", "bend"],
  ["Перекрёсток", "crossing"],
  ["Проход", "gate"],
  ["Туннель", "tunnel"],
  ["Спуск", "down"],
  ["Подъём", "rise"],

  ["Торг", "market"],
  ["Жёрнов", "mill"],
  ["Рудник", "mine"],
  ["Карьер", "quarry"],
  ["Горн", "forge"],
  ["Амбар", "barn"],
  ["Колодец", "wells"],
  ["Загон", "fold"],
  ["Дворец", "hall"],
  ["Чертог", "hearth"],

  ["Храм", "temple"],
  ["Скит", "shrine"],
  ["Монастырь", "minster"],
  ["Собор", "church"],
  ["Алтарь", "altar"],
  ["Покров", "veil"],
  ["Круг", "ring"],
  ["Крест", "rood"],
  ["Столп", "pillar"],
  ["Трон", "throne"],
];

// Recover both stems from pre-0.07a names without changing existing saves.
export function townNameRegistry(g) {
  const taken = new Set(), first = new Map(), second = new Map();
  function add(name) {
    taken.add(name.ru);
    taken.add(name.en);
    const [a, b] = name.ru.split(" ");
    first.set(a, (first.get(a) || 0) + 1);
    second.set(b, (second.get(b) || 0) + 1);
  }
  for (const s of g.sites) if (s.type === "city") add(s.name);
  return { taken, first, second, add };
}

export function townName(g, randomIndex, registry = townNameRegistry(g)) {
  const { taken, first, second } = registry;
  const pLen = prefixes.length, nLen = places.length;
  const pCounts = new Int32Array(pLen);
  const nCounts = new Int32Array(nLen);
  let minP = Infinity, maxP = 0, minN = Infinity, maxN = 0;
  for (let i = 0; i < pLen; i++) {
    const c = first.get(prefixes[i][0]) || 0;
    pCounts[i] = c;
    if (c < minP) minP = c;
    if (c > maxP) maxP = c;
  }
  const nByCount = new Map();
  for (let j = 0; j < nLen; j++) {
    const c = second.get(places[j][0]) || 0;
    nCounts[j] = c;
    if (c < minN) minN = c;
    if (c > maxN) maxN = c;
    let bucket = nByCount.get(c);
    if (!bucket) {
      bucket = [];
      nByCount.set(c, bucket);
    }
    bucket.push(j);
  }
  const minSum = minP + minN, maxSum = maxP + maxN;
  // Prefer never-used words. After a full cycle, balance their reuse while
  // continuing to exclude complete names in both languages.
  // Iterating sum from minSum..maxSum with ascending i and ascending j preserves
  // the exact choices array order as the full nested scan.
  for (let round = 1; ; round++) {
    const suffix = round === 1 ? "" : " " + round;
    const choices = [];
    for (let sum = minSum; sum <= maxSum; sum++) {
      for (let i = 0; i < pLen; i++) {
        const needN = sum - pCounts[i];
        const bucket = nByCount.get(needN);
        if (!bucket) continue;
        const [adj, prefix] = prefixes[i];
        const ruPrefix = adj + " ";
        for (let bi = 0; bi < bucket.length; bi++) {
          const [noun, ending] = places[bucket[bi]];
          const ru = ruPrefix + noun + suffix;
          if (taken.has(ru)) continue;
          const en = prefix + ending + suffix;
          if (taken.has(en)) continue;
          choices.push({ ru, en });
        }
      }
      if (choices.length) {
        const name = choices[randomIndex(choices.length)];
        registry.add(name);
        return name;
      }
    }
  }
}
