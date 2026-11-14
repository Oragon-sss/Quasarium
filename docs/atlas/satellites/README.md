# Полный реестр подтверждённых спутников · E1

Срез источников: **2026-10-28**. **465 записей** у восьми планет и пяти выбранных карликовых планет. Датированный каталог принадлежности/идентификаторов, не полный набор физических параметров и не точная эфемерида.

Активная сцена: 465 спутников; отдельно подготовленные научные записи: 0. У 293 записей нет официального имени: временные обозначения сохраняются. Сам импорт не добавляет модели в сцену.

E5-B: весь реестр доступен в меню «Объекты» → «Каталог спутников ·465»: семейства, поиск, фильтры модели/каталога, страницы и источники. [Результат и ограничения интерфейса](../../reports/codex/e5b-satellite-catalogue/report.md). Статус модели не означает финальный визуал или приёмку.

Обновить воспроизводимо: `pnpm satellites:update`; проверить raw SHA/схему/полноту/связи/генерацию: `pnpm check:satellites`. Команды работают офлайн с сохранёнными источниками; не скачивают и не публикуют данные.

| Родитель | Подтверждено в снимке | Основание полноты |
|---|---:|---|
| mercury | 0 | nasa-mercury |
| venus | 0 | nasa-venus |
| earth | 1 | nasa-moon |
| mars | 2 | jpl-discovery |
| jupiter | 115 | jpl-discovery |
| saturn | 293 | jpl-discovery |
| uranus | 29 | jpl-discovery |
| neptune | 16 | jpl-discovery |
| ceres | 0 | nasa-ceres |
| pluto | 5 | jpl-discovery |
| eris | 1 | jpl-small-body |
| haumea | 2 | jpl-small-body |
| makemake | 1 | jpl-small-body |

## Источники и ограничения

JPL discovery содержит официально признанные IAU спутники планет и Плутона без Луны. Отдельная JPL API содержит и неподтверждённые объекты: принимаются только выбранные родители и confirmed=Y. Пять спутников Плутона сверены по номеру/имени в обоих источниках и не удвоены. Нули Меркурия/Венеры/Цереры и Луна подтверждены явными утверждениями NASA. Полнота означает покрытие этих сохранённых реестров на дату среза; новые объявления могут опережать их обновление.

Ссылки в reference — библиографические указатели провайдера; каждая исходная статья/циркуляр не объявлены прочитанными. Сырой API содержит физические/орбитальные поля: этим импортом они не нормализованы, их единицы/рамки ещё требуют отдельной сверки. Наличие записи не доказывает пригодность орбиты/карты для сцены.

ID известных21 записей сохранены. Новые ID опираются на родителя и IAU номер/временное обозначение; старые обозначения сохраняются как aliases. При будущем обновлении нужно передать предыдущий снимок в assignSatelliteIdentities и проверить явный diff добавлений/удалений/переименований. Имя само по себе не доказывает идентичность. Луна — особая единственная запись Earth/Moon из NASA.

- jpl-discovery: [источник](https://ssd.jpl.nasa.gov/sats/discovery.html), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/jpl-discovery.html`, SHA-256 в manifest.json.
- jpl-small-body: [источник](https://ssd-api.jpl.nasa.gov/sb_sat.api?www=1&fullname=1&class=1&orb=1&phys-par=1&confirmed=all), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/jpl-small-body-satellites.json`, SHA-256 в manifest.json.
- jpl-small-body-page: [источник](https://ssd.jpl.nasa.gov/sb/sats.html), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/jpl-small-body-page.html`, SHA-256 в manifest.json.
- jpl-small-body-script: [источник](https://ssd.jpl.nasa.gov/sb/sats.js), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/jpl-small-body-page.js`, SHA-256 в manifest.json.
- nasa-mercury: [источник](https://science.nasa.gov/mercury/facts/), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/nasa-mercury.html`, SHA-256 в manifest.json.
- nasa-venus: [источник](https://science.nasa.gov/venus/venus-facts/), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/nasa-venus.html`, SHA-256 в manifest.json.
- nasa-ceres: [источник](https://science.nasa.gov/dwarf-planets/ceres/facts/), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/nasa-ceres.html`, SHA-256 в manifest.json.
- nasa-moon: [источник](https://science.nasa.gov/moon/facts/), 2026-10-28; raw `data/raw-snapshots/satellites-2026-10-28/nasa-moon.html`, SHA-256 в manifest.json.

## Каждая запись

| ID | Родитель | Имя / временные обозначения | Связанная запись |
|---|---|---|---|
| ariel | uranus | Ariel | [активная](../../../src/data/bodies/ariel.json) |
| callisto | jupiter | Callisto | [активная](../../../src/data/bodies/callisto.json) |
| deimos | mars | Deimos | [активная](../../../src/data/bodies/deimos.json) |
| dione | saturn | Dione | [активная](../../../src/data/bodies/dione.json) |
| enceladus | saturn | Enceladus | [активная](../../../src/data/bodies/enceladus.json) |
| eris-iau-1 | eris | Dysnomia | [активная](../../../src/data/bodies/eris-iau-1.json) |
| europa | jupiter | Europa | [активная](../../../src/data/bodies/europa.json) |
| ganymede | jupiter | Ganymede | [активная](../../../src/data/bodies/ganymede.json) |
| haumea-iau-1 | haumea | Hi'iaka | [активная](../../../src/data/bodies/haumea-iau-1.json) |
| haumea-iau-2 | haumea | Namaka | [активная](../../../src/data/bodies/haumea-iau-2.json) |
| hyperion | saturn | Hyperion | [активная](../../../src/data/bodies/hyperion.json) |
| iapetus | saturn | Iapetus | [активная](../../../src/data/bodies/iapetus.json) |
| io | jupiter | Io | [активная](../../../src/data/bodies/io.json) |
| jupiter-iau-10 | jupiter | Lysithea | [активная](../../../src/data/bodies/jupiter-iau-10.json) |
| jupiter-iau-11 | jupiter | Carme | [активная](../../../src/data/bodies/jupiter-iau-11.json) |
| jupiter-iau-12 | jupiter | Ananke | [активная](../../../src/data/bodies/jupiter-iau-12.json) |
| jupiter-iau-13 | jupiter | Leda | [активная](../../../src/data/bodies/jupiter-iau-13.json) |
| jupiter-iau-14 | jupiter | Thebe; S/1979 J2 | [активная](../../../src/data/bodies/jupiter-iau-14.json) |
| jupiter-iau-15 | jupiter | Adrastea; S/1979 J1 | [активная](../../../src/data/bodies/jupiter-iau-15.json) |
| jupiter-iau-16 | jupiter | Metis; S/1979 J3 | [активная](../../../src/data/bodies/jupiter-iau-16.json) |
| jupiter-iau-17 | jupiter | Callirrhoe; S/1999 J1 | [активная](../../../src/data/bodies/jupiter-iau-17.json) |
| jupiter-iau-18 | jupiter | Themisto; S/1975 J1; S/2000 J1 | [активная](../../../src/data/bodies/jupiter-iau-18.json) |
| jupiter-iau-19 | jupiter | Megaclite; S/2000 J8 | [активная](../../../src/data/bodies/jupiter-iau-19.json) |
| jupiter-iau-20 | jupiter | Taygete; S/2000 J9 | [активная](../../../src/data/bodies/jupiter-iau-20.json) |
| jupiter-iau-21 | jupiter | Chaldene; S/2000 J10 | [активная](../../../src/data/bodies/jupiter-iau-21.json) |
| jupiter-iau-22 | jupiter | Harpalyke; S/2000 J5 | [активная](../../../src/data/bodies/jupiter-iau-22.json) |
| jupiter-iau-23 | jupiter | Kalyke; S/2000 J2 | [активная](../../../src/data/bodies/jupiter-iau-23.json) |
| jupiter-iau-24 | jupiter | Iocaste; S/2000 J3 | [активная](../../../src/data/bodies/jupiter-iau-24.json) |
| jupiter-iau-25 | jupiter | Erinome; S/2000 J4 | [активная](../../../src/data/bodies/jupiter-iau-25.json) |
| jupiter-iau-26 | jupiter | Isonoe; S/2000 J6 | [активная](../../../src/data/bodies/jupiter-iau-26.json) |
| jupiter-iau-27 | jupiter | Praxidike; S/2000 J7 | [активная](../../../src/data/bodies/jupiter-iau-27.json) |
| jupiter-iau-28 | jupiter | Autonoe; S/2001 J1 | [активная](../../../src/data/bodies/jupiter-iau-28.json) |
| jupiter-iau-29 | jupiter | Thyone; S/2001 J2 | [активная](../../../src/data/bodies/jupiter-iau-29.json) |
| jupiter-iau-30 | jupiter | Hermippe; S/2001 J3 | [активная](../../../src/data/bodies/jupiter-iau-30.json) |
| jupiter-iau-31 | jupiter | Aitne; S/2001 J11 | [активная](../../../src/data/bodies/jupiter-iau-31.json) |
| jupiter-iau-32 | jupiter | Eurydome; S/2001 J4 | [активная](../../../src/data/bodies/jupiter-iau-32.json) |
| jupiter-iau-33 | jupiter | Euanthe; S/2001 J7 | [активная](../../../src/data/bodies/jupiter-iau-33.json) |
| jupiter-iau-34 | jupiter | Euporie; S/2001 J10 | [активная](../../../src/data/bodies/jupiter-iau-34.json) |
| jupiter-iau-35 | jupiter | Orthosie; S/2001 J9 | [активная](../../../src/data/bodies/jupiter-iau-35.json) |
| jupiter-iau-36 | jupiter | Sponde; S/2001 J5 | [активная](../../../src/data/bodies/jupiter-iau-36.json) |
| jupiter-iau-37 | jupiter | Kale; S/2001 J8 | [активная](../../../src/data/bodies/jupiter-iau-37.json) |
| jupiter-iau-38 | jupiter | Pasithee; S/2001 J6 | [активная](../../../src/data/bodies/jupiter-iau-38.json) |
| jupiter-iau-39 | jupiter | Hegemone; S/2003 J8 | [активная](../../../src/data/bodies/jupiter-iau-39.json) |
| jupiter-iau-40 | jupiter | Mneme; S/2003 J21 | [активная](../../../src/data/bodies/jupiter-iau-40.json) |
| jupiter-iau-41 | jupiter | Aoede; S/2003 J7 | [активная](../../../src/data/bodies/jupiter-iau-41.json) |
| jupiter-iau-42 | jupiter | Thelxinoe; S/2003 J22 | [активная](../../../src/data/bodies/jupiter-iau-42.json) |
| jupiter-iau-43 | jupiter | Arche; S/2002 J1 | [активная](../../../src/data/bodies/jupiter-iau-43.json) |
| jupiter-iau-44 | jupiter | Kallichore; S/2003 J11 | [активная](../../../src/data/bodies/jupiter-iau-44.json) |
| jupiter-iau-45 | jupiter | Helike; S/2003 J6 | [активная](../../../src/data/bodies/jupiter-iau-45.json) |
| jupiter-iau-46 | jupiter | Carpo; S/2003 J20 | [активная](../../../src/data/bodies/jupiter-iau-46.json) |
| jupiter-iau-47 | jupiter | Eukelade; S/2003 J1 | [активная](../../../src/data/bodies/jupiter-iau-47.json) |
| jupiter-iau-48 | jupiter | Cyllene; S/2003 J13 | [активная](../../../src/data/bodies/jupiter-iau-48.json) |
| jupiter-iau-49 | jupiter | Kore; S/2003 J14 | [активная](../../../src/data/bodies/jupiter-iau-49.json) |
| jupiter-iau-5 | jupiter | Amalthea | [активная](../../../src/data/bodies/jupiter-iau-5.json) |
| jupiter-iau-50 | jupiter | Herse; S/2003 J17 | [активная](../../../src/data/bodies/jupiter-iau-50.json) |
| jupiter-iau-51 | jupiter | S/2010 J1 | [активная](../../../src/data/bodies/jupiter-iau-51.json) |
| jupiter-iau-52 | jupiter | S/2010 J2 | [активная](../../../src/data/bodies/jupiter-iau-52.json) |
| jupiter-iau-53 | jupiter | Dia; S/2000 J11 | [активная](../../../src/data/bodies/jupiter-iau-53.json) |
| jupiter-iau-54 | jupiter | S/2016 J1 | [активная](../../../src/data/bodies/jupiter-iau-54.json) |
| jupiter-iau-55 | jupiter | S/2003 J18 | [активная](../../../src/data/bodies/jupiter-iau-55.json) |
| jupiter-iau-56 | jupiter | S/2011 J2 | [активная](../../../src/data/bodies/jupiter-iau-56.json) |
| jupiter-iau-57 | jupiter | Eirene; S/2003 J5 | [активная](../../../src/data/bodies/jupiter-iau-57.json) |
| jupiter-iau-58 | jupiter | Philophrosyne; S/2003 J15 | [активная](../../../src/data/bodies/jupiter-iau-58.json) |
| jupiter-iau-59 | jupiter | S/2017 J1 | [активная](../../../src/data/bodies/jupiter-iau-59.json) |
| jupiter-iau-6 | jupiter | Himalia | [активная](../../../src/data/bodies/jupiter-iau-6.json) |
| jupiter-iau-60 | jupiter | Eupheme; S/2003 J3 | [активная](../../../src/data/bodies/jupiter-iau-60.json) |
| jupiter-iau-61 | jupiter | S/2003 J19 | [активная](../../../src/data/bodies/jupiter-iau-61.json) |
| jupiter-iau-62 | jupiter | Valetudo; S/2016 J2 | [активная](../../../src/data/bodies/jupiter-iau-62.json) |
| jupiter-iau-63 | jupiter | S/2017 J2 | [активная](../../../src/data/bodies/jupiter-iau-63.json) |
| jupiter-iau-64 | jupiter | S/2017 J3 | [активная](../../../src/data/bodies/jupiter-iau-64.json) |
| jupiter-iau-65 | jupiter | Pandia; S/2017 J4 | [активная](../../../src/data/bodies/jupiter-iau-65.json) |
| jupiter-iau-66 | jupiter | S/2017 J5 | [активная](../../../src/data/bodies/jupiter-iau-66.json) |
| jupiter-iau-67 | jupiter | S/2017 J6 | [активная](../../../src/data/bodies/jupiter-iau-67.json) |
| jupiter-iau-68 | jupiter | S/2017 J7 | [активная](../../../src/data/bodies/jupiter-iau-68.json) |
| jupiter-iau-69 | jupiter | S/2017 J8 | [активная](../../../src/data/bodies/jupiter-iau-69.json) |
| jupiter-iau-7 | jupiter | Elara | [активная](../../../src/data/bodies/jupiter-iau-7.json) |
| jupiter-iau-70 | jupiter | S/2017 J9 | [активная](../../../src/data/bodies/jupiter-iau-70.json) |
| jupiter-iau-71 | jupiter | Ersa; S/2018 J1 | [активная](../../../src/data/bodies/jupiter-iau-71.json) |
| jupiter-iau-72 | jupiter | S/2011 J1 | [активная](../../../src/data/bodies/jupiter-iau-72.json) |
| jupiter-iau-73 | jupiter | S/2003 J2 | [активная](../../../src/data/bodies/jupiter-iau-73.json) |
| jupiter-iau-8 | jupiter | Pasiphae | [активная](../../../src/data/bodies/jupiter-iau-8.json) |
| jupiter-iau-9 | jupiter | Sinope | [активная](../../../src/data/bodies/jupiter-iau-9.json) |
| jupiter-s-2003-j10 | jupiter | S/2003 J10 | [активная](../../../src/data/bodies/jupiter-s-2003-j10.json) |
| jupiter-s-2003-j12 | jupiter | S/2003 J12 | [активная](../../../src/data/bodies/jupiter-s-2003-j12.json) |
| jupiter-s-2003-j16 | jupiter | S/2003 J16 | [активная](../../../src/data/bodies/jupiter-s-2003-j16.json) |
| jupiter-s-2003-j23 | jupiter | S/2003 J23 | [активная](../../../src/data/bodies/jupiter-s-2003-j23.json) |
| jupiter-s-2003-j24 | jupiter | S/2003 J24 | [активная](../../../src/data/bodies/jupiter-s-2003-j24.json) |
| jupiter-s-2003-j4 | jupiter | S/2003 J4 | [активная](../../../src/data/bodies/jupiter-s-2003-j4.json) |
| jupiter-s-2003-j9 | jupiter | S/2003 J9 | [активная](../../../src/data/bodies/jupiter-s-2003-j9.json) |
| jupiter-s-2010-j3 | jupiter | S/2010 J3 | [активная](../../../src/data/bodies/jupiter-s-2010-j3.json) |
| jupiter-s-2010-j4 | jupiter | S/2010 J4 | [активная](../../../src/data/bodies/jupiter-s-2010-j4.json) |
| jupiter-s-2010-j5 | jupiter | S/2010 J5 | [активная](../../../src/data/bodies/jupiter-s-2010-j5.json) |
| jupiter-s-2010-j6 | jupiter | S/2010 J6 | [активная](../../../src/data/bodies/jupiter-s-2010-j6.json) |
| jupiter-s-2011-j3 | jupiter | S/2011 J3 | [активная](../../../src/data/bodies/jupiter-s-2011-j3.json) |
| jupiter-s-2011-j4 | jupiter | S/2011 J4 | [активная](../../../src/data/bodies/jupiter-s-2011-j4.json) |
| jupiter-s-2011-j5 | jupiter | S/2011 J5 | [активная](../../../src/data/bodies/jupiter-s-2011-j5.json) |
| jupiter-s-2011-j6 | jupiter | S/2011 J6 | [активная](../../../src/data/bodies/jupiter-s-2011-j6.json) |
| jupiter-s-2016-j3 | jupiter | S/2016 J3 | [активная](../../../src/data/bodies/jupiter-s-2016-j3.json) |
| jupiter-s-2016-j4 | jupiter | S/2016 J4 | [активная](../../../src/data/bodies/jupiter-s-2016-j4.json) |
| jupiter-s-2017-j10 | jupiter | S/2017 J10 | [активная](../../../src/data/bodies/jupiter-s-2017-j10.json) |
| jupiter-s-2017-j11 | jupiter | S/2017 J11 | [активная](../../../src/data/bodies/jupiter-s-2017-j11.json) |
| jupiter-s-2017-j12 | jupiter | S/2017 J12 | [активная](../../../src/data/bodies/jupiter-s-2017-j12.json) |
| jupiter-s-2017-j13 | jupiter | S/2017 J13 | [активная](../../../src/data/bodies/jupiter-s-2017-j13.json) |
| jupiter-s-2017-j14 | jupiter | S/2017 J14 | [активная](../../../src/data/bodies/jupiter-s-2017-j14.json) |
| jupiter-s-2017-j15 | jupiter | S/2017 J15 | [активная](../../../src/data/bodies/jupiter-s-2017-j15.json) |
| jupiter-s-2017-j16 | jupiter | S/2017 J16 | [активная](../../../src/data/bodies/jupiter-s-2017-j16.json) |
| jupiter-s-2017-j17 | jupiter | S/2017 J17 | [активная](../../../src/data/bodies/jupiter-s-2017-j17.json) |
| jupiter-s-2017-j18 | jupiter | S/2017 J18 | [активная](../../../src/data/bodies/jupiter-s-2017-j18.json) |
| jupiter-s-2018-j2 | jupiter | S/2018 J2 | [активная](../../../src/data/bodies/jupiter-s-2018-j2.json) |
| jupiter-s-2018-j3 | jupiter | S/2018 J3 | [активная](../../../src/data/bodies/jupiter-s-2018-j3.json) |
| jupiter-s-2018-j4 | jupiter | S/2018 J4 | [активная](../../../src/data/bodies/jupiter-s-2018-j4.json) |
| jupiter-s-2018-j5 | jupiter | S/2018 J5 | [активная](../../../src/data/bodies/jupiter-s-2018-j5.json) |
| jupiter-s-2021-j1 | jupiter | S/2021 J1 | [активная](../../../src/data/bodies/jupiter-s-2021-j1.json) |
| jupiter-s-2021-j2 | jupiter | S/2021 J2 | [активная](../../../src/data/bodies/jupiter-s-2021-j2.json) |
| jupiter-s-2021-j3 | jupiter | S/2021 J3 | [активная](../../../src/data/bodies/jupiter-s-2021-j3.json) |
| jupiter-s-2021-j4 | jupiter | S/2021 J4 | [активная](../../../src/data/bodies/jupiter-s-2021-j4.json) |
| jupiter-s-2021-j5 | jupiter | S/2021 J5 | [активная](../../../src/data/bodies/jupiter-s-2021-j5.json) |
| jupiter-s-2021-j6 | jupiter | S/2021 J6 | [активная](../../../src/data/bodies/jupiter-s-2021-j6.json) |
| jupiter-s-2021-j7 | jupiter | S/2021 J7 | [активная](../../../src/data/bodies/jupiter-s-2021-j7.json) |
| jupiter-s-2021-j8 | jupiter | S/2021 J8 | [активная](../../../src/data/bodies/jupiter-s-2021-j8.json) |
| jupiter-s-2022-j1 | jupiter | S/2022 J1 | [активная](../../../src/data/bodies/jupiter-s-2022-j1.json) |
| jupiter-s-2022-j2 | jupiter | S/2022 J2 | [активная](../../../src/data/bodies/jupiter-s-2022-j2.json) |
| jupiter-s-2022-j3 | jupiter | S/2022 J3 | [активная](../../../src/data/bodies/jupiter-s-2022-j3.json) |
| jupiter-s-2024-j1 | jupiter | S/2024 J1 | [активная](../../../src/data/bodies/jupiter-s-2024-j1.json) |
| makemake-s-2015-136472-1 | makemake | S/2015 (136472) 1 | [активная](../../../src/data/bodies/makemake-s-2015-136472-1.json) |
| mimas | saturn | Mimas | [активная](../../../src/data/bodies/mimas.json) |
| miranda | uranus | Miranda | [активная](../../../src/data/bodies/miranda.json) |
| moon | earth | Moon | [активная](../../../src/data/bodies/moon.json) |
| neptune-iau-10 | neptune | Psamathe; S/2003 N1 | [активная](../../../src/data/bodies/neptune-iau-10.json) |
| neptune-iau-11 | neptune | Sao; S/2002 N2 | [активная](../../../src/data/bodies/neptune-iau-11.json) |
| neptune-iau-12 | neptune | Laomedeia; S/2002 N3 | [активная](../../../src/data/bodies/neptune-iau-12.json) |
| neptune-iau-13 | neptune | Neso; S/2002 N4 | [активная](../../../src/data/bodies/neptune-iau-13.json) |
| neptune-iau-14 | neptune | Hippocamp; S/2004 N1 | [активная](../../../src/data/bodies/neptune-iau-14.json) |
| neptune-iau-2 | neptune | Nereid | [активная](../../../src/data/bodies/neptune-iau-2.json) |
| neptune-iau-3 | neptune | Naiad; S/1989 N6 | [активная](../../../src/data/bodies/neptune-iau-3.json) |
| neptune-iau-4 | neptune | Thalassa; S/1989 N5 | [активная](../../../src/data/bodies/neptune-iau-4.json) |
| neptune-iau-5 | neptune | Despina; S/1989 N3 | [активная](../../../src/data/bodies/neptune-iau-5.json) |
| neptune-iau-6 | neptune | Galatea; S/1989 N4 | [активная](../../../src/data/bodies/neptune-iau-6.json) |
| neptune-iau-7 | neptune | Larissa; S/1989 N2 | [активная](../../../src/data/bodies/neptune-iau-7.json) |
| neptune-iau-8 | neptune | Proteus; S/1989 N1 | [активная](../../../src/data/bodies/neptune-iau-8.json) |
| neptune-iau-9 | neptune | Halimede; S/2002 N1 | [активная](../../../src/data/bodies/neptune-iau-9.json) |
| neptune-s-2002-n5 | neptune | S/2002 N5 | [активная](../../../src/data/bodies/neptune-s-2002-n5.json) |
| neptune-s-2021-n1 | neptune | S/2021 N1 | [активная](../../../src/data/bodies/neptune-s-2021-n1.json) |
| oberon | uranus | Oberon | [активная](../../../src/data/bodies/oberon.json) |
| phobos | mars | Phobos | [активная](../../../src/data/bodies/phobos.json) |
| pluto-iau-1 | pluto | Charon; S/1978 P1 | [активная](../../../src/data/bodies/pluto-iau-1.json) |
| pluto-iau-2 | pluto | Nix; S/2005 P2 | [активная](../../../src/data/bodies/pluto-iau-2.json) |
| pluto-iau-3 | pluto | Hydra; S/2005 P1 | [активная](../../../src/data/bodies/pluto-iau-3.json) |
| pluto-iau-4 | pluto | Kerberos; S/2011 (134340) 1 | [активная](../../../src/data/bodies/pluto-iau-4.json) |
| pluto-iau-5 | pluto | Styx; S/2012 (134340) 1 | [активная](../../../src/data/bodies/pluto-iau-5.json) |
| rhea | saturn | Rhea | [активная](../../../src/data/bodies/rhea.json) |
| saturn-iau-10 | saturn | Janus; S/1980 S1 | [активная](../../../src/data/bodies/saturn-iau-10.json) |
| saturn-iau-11 | saturn | Epimetheus; S/1980 S3 | [активная](../../../src/data/bodies/saturn-iau-11.json) |
| saturn-iau-12 | saturn | Helene; S/1980 S6 | [активная](../../../src/data/bodies/saturn-iau-12.json) |
| saturn-iau-13 | saturn | Telesto; S/1980 S13 | [активная](../../../src/data/bodies/saturn-iau-13.json) |
| saturn-iau-14 | saturn | Calypso; S/1980 S25 | [активная](../../../src/data/bodies/saturn-iau-14.json) |
| saturn-iau-15 | saturn | Atlas; S/1980 S28 | [активная](../../../src/data/bodies/saturn-iau-15.json) |
| saturn-iau-16 | saturn | Prometheus; S/1980 S27 | [активная](../../../src/data/bodies/saturn-iau-16.json) |
| saturn-iau-17 | saturn | Pandora; S/1980 S26 | [активная](../../../src/data/bodies/saturn-iau-17.json) |
| saturn-iau-18 | saturn | Pan; S/1981 S13 | [активная](../../../src/data/bodies/saturn-iau-18.json) |
| saturn-iau-19 | saturn | Ymir; S/2000 S1 | [активная](../../../src/data/bodies/saturn-iau-19.json) |
| saturn-iau-20 | saturn | Paaliaq; S/2000 S2 | [активная](../../../src/data/bodies/saturn-iau-20.json) |
| saturn-iau-21 | saturn | Tarvos; S/2000 S4 | [активная](../../../src/data/bodies/saturn-iau-21.json) |
| saturn-iau-22 | saturn | Ijiraq; S/2000 S6 | [активная](../../../src/data/bodies/saturn-iau-22.json) |
| saturn-iau-23 | saturn | Suttungr; S/2000 S12 | [активная](../../../src/data/bodies/saturn-iau-23.json) |
| saturn-iau-24 | saturn | Kiviuq; S/2000 S5 | [активная](../../../src/data/bodies/saturn-iau-24.json) |
| saturn-iau-25 | saturn | Mundilfari; S/2000 S9 | [активная](../../../src/data/bodies/saturn-iau-25.json) |
| saturn-iau-26 | saturn | Albiorix; S/2000 S11 | [активная](../../../src/data/bodies/saturn-iau-26.json) |
| saturn-iau-27 | saturn | Skathi; S/2000 S8 | [активная](../../../src/data/bodies/saturn-iau-27.json) |
| saturn-iau-28 | saturn | Erriapus; S/2000 S10 | [активная](../../../src/data/bodies/saturn-iau-28.json) |
| saturn-iau-29 | saturn | Siarnaq; S/2000 S3 | [активная](../../../src/data/bodies/saturn-iau-29.json) |
| saturn-iau-30 | saturn | Thrymr; S/2000 S7 | [активная](../../../src/data/bodies/saturn-iau-30.json) |
| saturn-iau-31 | saturn | Narvi; S/2003 S1 | [активная](../../../src/data/bodies/saturn-iau-31.json) |
| saturn-iau-32 | saturn | Methone; S/2004 S1 | [активная](../../../src/data/bodies/saturn-iau-32.json) |
| saturn-iau-33 | saturn | Pallene; S/2004 S2 | [активная](../../../src/data/bodies/saturn-iau-33.json) |
| saturn-iau-34 | saturn | Polydeuces; S/2004 S5 | [активная](../../../src/data/bodies/saturn-iau-34.json) |
| saturn-iau-35 | saturn | Daphnis; S/2005 S1 | [активная](../../../src/data/bodies/saturn-iau-35.json) |
| saturn-iau-36 | saturn | Aegir; S/2004 S10 | [активная](../../../src/data/bodies/saturn-iau-36.json) |
| saturn-iau-37 | saturn | Bebhionn; S/2004 S11 | [активная](../../../src/data/bodies/saturn-iau-37.json) |
| saturn-iau-38 | saturn | Bergelmir; S/2004 S15 | [активная](../../../src/data/bodies/saturn-iau-38.json) |
| saturn-iau-39 | saturn | Bestla; S/2004 S18 | [активная](../../../src/data/bodies/saturn-iau-39.json) |
| saturn-iau-40 | saturn | Farbauti; S/2004 S9 | [активная](../../../src/data/bodies/saturn-iau-40.json) |
| saturn-iau-41 | saturn | Fenrir; S/2004 S16 | [активная](../../../src/data/bodies/saturn-iau-41.json) |
| saturn-iau-42 | saturn | Fornjot; S/2004 S8 | [активная](../../../src/data/bodies/saturn-iau-42.json) |
| saturn-iau-43 | saturn | Hati; S/2004 S14 | [активная](../../../src/data/bodies/saturn-iau-43.json) |
| saturn-iau-44 | saturn | Hyrrokkin; S/2004 S19 | [активная](../../../src/data/bodies/saturn-iau-44.json) |
| saturn-iau-45 | saturn | Kari; S/2006 S2 | [активная](../../../src/data/bodies/saturn-iau-45.json) |
| saturn-iau-46 | saturn | Loge; S/2006 S5 | [активная](../../../src/data/bodies/saturn-iau-46.json) |
| saturn-iau-47 | saturn | Skoll; S/2006 S8 | [активная](../../../src/data/bodies/saturn-iau-47.json) |
| saturn-iau-48 | saturn | Surtur; S/2006 S7 | [активная](../../../src/data/bodies/saturn-iau-48.json) |
| saturn-iau-49 | saturn | Anthe; S/2007 S4 | [активная](../../../src/data/bodies/saturn-iau-49.json) |
| saturn-iau-50 | saturn | Jarnsaxa; S/2006 S6 | [активная](../../../src/data/bodies/saturn-iau-50.json) |
| saturn-iau-51 | saturn | Greip; S/2006 S4 | [активная](../../../src/data/bodies/saturn-iau-51.json) |
| saturn-iau-52 | saturn | Tarqeq; S/2007 S1 | [активная](../../../src/data/bodies/saturn-iau-52.json) |
| saturn-iau-53 | saturn | Aegaeon; S/2008 S1 | [активная](../../../src/data/bodies/saturn-iau-53.json) |
| saturn-iau-54 | saturn | Gridr; S/2004 S20 | [активная](../../../src/data/bodies/saturn-iau-54.json) |
| saturn-iau-55 | saturn | Angrboda; S/2004 S22 | [активная](../../../src/data/bodies/saturn-iau-55.json) |
| saturn-iau-56 | saturn | Skrymir; S/2004 S23 | [активная](../../../src/data/bodies/saturn-iau-56.json) |
| saturn-iau-57 | saturn | Gerd; S/2004 S25 | [активная](../../../src/data/bodies/saturn-iau-57.json) |
| saturn-iau-58 | saturn | S/2004 S26 | [активная](../../../src/data/bodies/saturn-iau-58.json) |
| saturn-iau-59 | saturn | Eggther; S/2004 S27 | [активная](../../../src/data/bodies/saturn-iau-59.json) |
| saturn-iau-60 | saturn | S/2004 S29 | [активная](../../../src/data/bodies/saturn-iau-60.json) |
| saturn-iau-61 | saturn | Beli; S/2004 S30 | [активная](../../../src/data/bodies/saturn-iau-61.json) |
| saturn-iau-62 | saturn | Gunnlod; S/2004 S32 | [активная](../../../src/data/bodies/saturn-iau-62.json) |
| saturn-iau-63 | saturn | Thiazzi; S/2004 S33 | [активная](../../../src/data/bodies/saturn-iau-63.json) |
| saturn-iau-64 | saturn | S/2004 S34 | [активная](../../../src/data/bodies/saturn-iau-64.json) |
| saturn-iau-65 | saturn | Alvaldi; S/2004 S35 | [активная](../../../src/data/bodies/saturn-iau-65.json) |
| saturn-iau-66 | saturn | Geirrod; S/2004 S38 | [активная](../../../src/data/bodies/saturn-iau-66.json) |
| saturn-iau-67 | saturn | S/2004 S7 | [активная](../../../src/data/bodies/saturn-iau-67.json) |
| saturn-iau-9 | saturn | Phoebe | [активная](../../../src/data/bodies/saturn-iau-9.json) |
| saturn-s-2004-s12 | saturn | S/2004 S12 | [активная](../../../src/data/bodies/saturn-s-2004-s12.json) |
| saturn-s-2004-s13 | saturn | S/2004 S13 | [активная](../../../src/data/bodies/saturn-s-2004-s13.json) |
| saturn-s-2004-s17 | saturn | S/2004 S17 | [активная](../../../src/data/bodies/saturn-s-2004-s17.json) |
| saturn-s-2004-s21 | saturn | S/2004 S21 | [активная](../../../src/data/bodies/saturn-s-2004-s21.json) |
| saturn-s-2004-s24 | saturn | S/2004 S24 | [активная](../../../src/data/bodies/saturn-s-2004-s24.json) |
| saturn-s-2004-s28 | saturn | S/2004 S28 | [активная](../../../src/data/bodies/saturn-s-2004-s28.json) |
| saturn-s-2004-s31 | saturn | S/2004 S31 | [активная](../../../src/data/bodies/saturn-s-2004-s31.json) |
| saturn-s-2004-s36 | saturn | S/2004 S36 | [активная](../../../src/data/bodies/saturn-s-2004-s36.json) |
| saturn-s-2004-s37 | saturn | S/2004 S37 | [активная](../../../src/data/bodies/saturn-s-2004-s37.json) |
| saturn-s-2004-s39 | saturn | S/2004 S39 | [активная](../../../src/data/bodies/saturn-s-2004-s39.json) |
| saturn-s-2004-s40 | saturn | S/2004 S40 | [активная](../../../src/data/bodies/saturn-s-2004-s40.json) |
| saturn-s-2004-s41 | saturn | S/2004 S41 | [активная](../../../src/data/bodies/saturn-s-2004-s41.json) |
| saturn-s-2004-s42 | saturn | S/2004 S42 | [активная](../../../src/data/bodies/saturn-s-2004-s42.json) |
| saturn-s-2004-s43 | saturn | S/2004 S43 | [активная](../../../src/data/bodies/saturn-s-2004-s43.json) |
| saturn-s-2004-s44 | saturn | S/2004 S44 | [активная](../../../src/data/bodies/saturn-s-2004-s44.json) |
| saturn-s-2004-s45 | saturn | S/2004 S45 | [активная](../../../src/data/bodies/saturn-s-2004-s45.json) |
| saturn-s-2004-s46 | saturn | S/2004 S46 | [активная](../../../src/data/bodies/saturn-s-2004-s46.json) |
| saturn-s-2004-s47 | saturn | S/2004 S47 | [активная](../../../src/data/bodies/saturn-s-2004-s47.json) |
| saturn-s-2004-s48 | saturn | S/2004 S48 | [активная](../../../src/data/bodies/saturn-s-2004-s48.json) |
| saturn-s-2004-s49 | saturn | S/2004 S49 | [активная](../../../src/data/bodies/saturn-s-2004-s49.json) |
| saturn-s-2004-s50 | saturn | S/2004 S50 | [активная](../../../src/data/bodies/saturn-s-2004-s50.json) |
| saturn-s-2004-s51 | saturn | S/2004 S51 | [активная](../../../src/data/bodies/saturn-s-2004-s51.json) |
| saturn-s-2004-s52 | saturn | S/2004 S52 | [активная](../../../src/data/bodies/saturn-s-2004-s52.json) |
| saturn-s-2004-s53 | saturn | S/2004 S53 | [активная](../../../src/data/bodies/saturn-s-2004-s53.json) |
| saturn-s-2004-s54 | saturn | S/2004 S54 | [активная](../../../src/data/bodies/saturn-s-2004-s54.json) |
| saturn-s-2004-s55 | saturn | S/2004 S55 | [активная](../../../src/data/bodies/saturn-s-2004-s55.json) |
| saturn-s-2004-s56 | saturn | S/2004 S56 | [активная](../../../src/data/bodies/saturn-s-2004-s56.json) |
| saturn-s-2004-s57 | saturn | S/2004 S57 | [активная](../../../src/data/bodies/saturn-s-2004-s57.json) |
| saturn-s-2004-s58 | saturn | S/2004 S58 | [активная](../../../src/data/bodies/saturn-s-2004-s58.json) |
| saturn-s-2004-s59 | saturn | S/2004 S59 | [активная](../../../src/data/bodies/saturn-s-2004-s59.json) |
| saturn-s-2004-s60 | saturn | S/2004 S60 | [активная](../../../src/data/bodies/saturn-s-2004-s60.json) |
| saturn-s-2004-s61 | saturn | S/2004 S61 | [активная](../../../src/data/bodies/saturn-s-2004-s61.json) |
| saturn-s-2005-s4 | saturn | S/2005 S4 | [активная](../../../src/data/bodies/saturn-s-2005-s4.json) |
| saturn-s-2005-s5 | saturn | S/2005 S5 | [активная](../../../src/data/bodies/saturn-s-2005-s5.json) |
| saturn-s-2005-s6 | saturn | S/2005 S6 | [активная](../../../src/data/bodies/saturn-s-2005-s6.json) |
| saturn-s-2005-s7 | saturn | S/2005 S7 | [активная](../../../src/data/bodies/saturn-s-2005-s7.json) |
| saturn-s-2006-s1 | saturn | S/2006 S1 | [активная](../../../src/data/bodies/saturn-s-2006-s1.json) |
| saturn-s-2006-s10 | saturn | S/2006 S10 | [активная](../../../src/data/bodies/saturn-s-2006-s10.json) |
| saturn-s-2006-s11 | saturn | S/2006 S11 | [активная](../../../src/data/bodies/saturn-s-2006-s11.json) |
| saturn-s-2006-s12 | saturn | S/2006 S12 | [активная](../../../src/data/bodies/saturn-s-2006-s12.json) |
| saturn-s-2006-s13 | saturn | S/2006 S13 | [активная](../../../src/data/bodies/saturn-s-2006-s13.json) |
| saturn-s-2006-s14 | saturn | S/2006 S14 | [активная](../../../src/data/bodies/saturn-s-2006-s14.json) |
| saturn-s-2006-s15 | saturn | S/2006 S15 | [активная](../../../src/data/bodies/saturn-s-2006-s15.json) |
| saturn-s-2006-s16 | saturn | S/2006 S16 | [активная](../../../src/data/bodies/saturn-s-2006-s16.json) |
| saturn-s-2006-s17 | saturn | S/2006 S17 | [активная](../../../src/data/bodies/saturn-s-2006-s17.json) |
| saturn-s-2006-s18 | saturn | S/2006 S18 | [активная](../../../src/data/bodies/saturn-s-2006-s18.json) |
| saturn-s-2006-s19 | saturn | S/2006 S19 | [активная](../../../src/data/bodies/saturn-s-2006-s19.json) |
| saturn-s-2006-s20 | saturn | S/2006 S20 | [активная](../../../src/data/bodies/saturn-s-2006-s20.json) |
| saturn-s-2006-s21 | saturn | S/2006 S21 | [активная](../../../src/data/bodies/saturn-s-2006-s21.json) |
| saturn-s-2006-s22 | saturn | S/2006 S22 | [активная](../../../src/data/bodies/saturn-s-2006-s22.json) |
| saturn-s-2006-s23 | saturn | S/2006 S23 | [активная](../../../src/data/bodies/saturn-s-2006-s23.json) |
| saturn-s-2006-s24 | saturn | S/2006 S24 | [активная](../../../src/data/bodies/saturn-s-2006-s24.json) |
| saturn-s-2006-s25 | saturn | S/2006 S25 | [активная](../../../src/data/bodies/saturn-s-2006-s25.json) |
| saturn-s-2006-s26 | saturn | S/2006 S26 | [активная](../../../src/data/bodies/saturn-s-2006-s26.json) |
| saturn-s-2006-s27 | saturn | S/2006 S27 | [активная](../../../src/data/bodies/saturn-s-2006-s27.json) |
| saturn-s-2006-s28 | saturn | S/2006 S28 | [активная](../../../src/data/bodies/saturn-s-2006-s28.json) |
| saturn-s-2006-s29 | saturn | S/2006 S29 | [активная](../../../src/data/bodies/saturn-s-2006-s29.json) |
| saturn-s-2006-s3 | saturn | S/2006 S3 | [активная](../../../src/data/bodies/saturn-s-2006-s3.json) |
| saturn-s-2006-s9 | saturn | S/2006 S9 | [активная](../../../src/data/bodies/saturn-s-2006-s9.json) |
| saturn-s-2007-s10 | saturn | S/2007 S10 | [активная](../../../src/data/bodies/saturn-s-2007-s10.json) |
| saturn-s-2007-s11 | saturn | S/2007 S11 | [активная](../../../src/data/bodies/saturn-s-2007-s11.json) |
| saturn-s-2007-s2 | saturn | S/2007 S2 | [активная](../../../src/data/bodies/saturn-s-2007-s2.json) |
| saturn-s-2007-s3 | saturn | S/2007 S3 | [активная](../../../src/data/bodies/saturn-s-2007-s3.json) |
| saturn-s-2007-s5 | saturn | S/2007 S5 | [активная](../../../src/data/bodies/saturn-s-2007-s5.json) |
| saturn-s-2007-s6 | saturn | S/2007 S6 | [активная](../../../src/data/bodies/saturn-s-2007-s6.json) |
| saturn-s-2007-s7 | saturn | S/2007 S7 | [активная](../../../src/data/bodies/saturn-s-2007-s7.json) |
| saturn-s-2007-s8 | saturn | S/2007 S8 | [активная](../../../src/data/bodies/saturn-s-2007-s8.json) |
| saturn-s-2007-s9 | saturn | S/2007 S9 | [активная](../../../src/data/bodies/saturn-s-2007-s9.json) |
| saturn-s-2009-s1 | saturn | S/2009 S1 | [активная](../../../src/data/bodies/saturn-s-2009-s1.json) |
| saturn-s-2009-s2 | saturn | S/2009 S2 | [активная](../../../src/data/bodies/saturn-s-2009-s2.json) |
| saturn-s-2019-s1 | saturn | S/2019 S1 | [активная](../../../src/data/bodies/saturn-s-2019-s1.json) |
| saturn-s-2019-s10 | saturn | S/2019 S10 | [активная](../../../src/data/bodies/saturn-s-2019-s10.json) |
| saturn-s-2019-s11 | saturn | S/2019 S11 | [активная](../../../src/data/bodies/saturn-s-2019-s11.json) |
| saturn-s-2019-s12 | saturn | S/2019 S12 | [активная](../../../src/data/bodies/saturn-s-2019-s12.json) |
| saturn-s-2019-s13 | saturn | S/2019 S13 | [активная](../../../src/data/bodies/saturn-s-2019-s13.json) |
| saturn-s-2019-s14 | saturn | S/2019 S14 | [активная](../../../src/data/bodies/saturn-s-2019-s14.json) |
| saturn-s-2019-s15 | saturn | S/2019 S15 | [активная](../../../src/data/bodies/saturn-s-2019-s15.json) |
| saturn-s-2019-s16 | saturn | S/2019 S16 | [активная](../../../src/data/bodies/saturn-s-2019-s16.json) |
| saturn-s-2019-s17 | saturn | S/2019 S17 | [активная](../../../src/data/bodies/saturn-s-2019-s17.json) |
| saturn-s-2019-s18 | saturn | S/2019 S18 | [активная](../../../src/data/bodies/saturn-s-2019-s18.json) |
| saturn-s-2019-s19 | saturn | S/2019 S19 | [активная](../../../src/data/bodies/saturn-s-2019-s19.json) |
| saturn-s-2019-s2 | saturn | S/2019 S2 | [активная](../../../src/data/bodies/saturn-s-2019-s2.json) |
| saturn-s-2019-s20 | saturn | S/2019 S20 | [активная](../../../src/data/bodies/saturn-s-2019-s20.json) |
| saturn-s-2019-s21 | saturn | S/2019 S21 | [активная](../../../src/data/bodies/saturn-s-2019-s21.json) |
| saturn-s-2019-s22 | saturn | S/2019 S22 | [активная](../../../src/data/bodies/saturn-s-2019-s22.json) |
| saturn-s-2019-s23 | saturn | S/2019 S23 | [активная](../../../src/data/bodies/saturn-s-2019-s23.json) |
| saturn-s-2019-s24 | saturn | S/2019 S24 | [активная](../../../src/data/bodies/saturn-s-2019-s24.json) |
| saturn-s-2019-s25 | saturn | S/2019 S25 | [активная](../../../src/data/bodies/saturn-s-2019-s25.json) |
| saturn-s-2019-s26 | saturn | S/2019 S26 | [активная](../../../src/data/bodies/saturn-s-2019-s26.json) |
| saturn-s-2019-s27 | saturn | S/2019 S27 | [активная](../../../src/data/bodies/saturn-s-2019-s27.json) |
| saturn-s-2019-s28 | saturn | S/2019 S28 | [активная](../../../src/data/bodies/saturn-s-2019-s28.json) |
| saturn-s-2019-s29 | saturn | S/2019 S29 | [активная](../../../src/data/bodies/saturn-s-2019-s29.json) |
| saturn-s-2019-s3 | saturn | S/2019 S3 | [активная](../../../src/data/bodies/saturn-s-2019-s3.json) |
| saturn-s-2019-s30 | saturn | S/2019 S30 | [активная](../../../src/data/bodies/saturn-s-2019-s30.json) |
| saturn-s-2019-s31 | saturn | S/2019 S31 | [активная](../../../src/data/bodies/saturn-s-2019-s31.json) |
| saturn-s-2019-s32 | saturn | S/2019 S32 | [активная](../../../src/data/bodies/saturn-s-2019-s32.json) |
| saturn-s-2019-s33 | saturn | S/2019 S33 | [активная](../../../src/data/bodies/saturn-s-2019-s33.json) |
| saturn-s-2019-s34 | saturn | S/2019 S34 | [активная](../../../src/data/bodies/saturn-s-2019-s34.json) |
| saturn-s-2019-s35 | saturn | S/2019 S35 | [активная](../../../src/data/bodies/saturn-s-2019-s35.json) |
| saturn-s-2019-s36 | saturn | S/2019 S36 | [активная](../../../src/data/bodies/saturn-s-2019-s36.json) |
| saturn-s-2019-s37 | saturn | S/2019 S37 | [активная](../../../src/data/bodies/saturn-s-2019-s37.json) |
| saturn-s-2019-s38 | saturn | S/2019 S38 | [активная](../../../src/data/bodies/saturn-s-2019-s38.json) |
| saturn-s-2019-s39 | saturn | S/2019 S39 | [активная](../../../src/data/bodies/saturn-s-2019-s39.json) |
| saturn-s-2019-s4 | saturn | S/2019 S4 | [активная](../../../src/data/bodies/saturn-s-2019-s4.json) |
| saturn-s-2019-s40 | saturn | S/2019 S40 | [активная](../../../src/data/bodies/saturn-s-2019-s40.json) |
| saturn-s-2019-s41 | saturn | S/2019 S41 | [активная](../../../src/data/bodies/saturn-s-2019-s41.json) |
| saturn-s-2019-s42 | saturn | S/2019 S42 | [активная](../../../src/data/bodies/saturn-s-2019-s42.json) |
| saturn-s-2019-s43 | saturn | S/2019 S43 | [активная](../../../src/data/bodies/saturn-s-2019-s43.json) |
| saturn-s-2019-s44 | saturn | S/2019 S44 | [активная](../../../src/data/bodies/saturn-s-2019-s44.json) |
| saturn-s-2019-s5 | saturn | S/2019 S5 | [активная](../../../src/data/bodies/saturn-s-2019-s5.json) |
| saturn-s-2019-s6 | saturn | S/2019 S6 | [активная](../../../src/data/bodies/saturn-s-2019-s6.json) |
| saturn-s-2019-s7 | saturn | S/2019 S7 | [активная](../../../src/data/bodies/saturn-s-2019-s7.json) |
| saturn-s-2019-s8 | saturn | S/2019 S8 | [активная](../../../src/data/bodies/saturn-s-2019-s8.json) |
| saturn-s-2019-s9 | saturn | S/2019 S9 | [активная](../../../src/data/bodies/saturn-s-2019-s9.json) |
| saturn-s-2020-s1 | saturn | S/2020 S1 | [активная](../../../src/data/bodies/saturn-s-2020-s1.json) |
| saturn-s-2020-s10 | saturn | S/2020 S10 | [активная](../../../src/data/bodies/saturn-s-2020-s10.json) |
| saturn-s-2020-s11 | saturn | S/2020 S11 | [активная](../../../src/data/bodies/saturn-s-2020-s11.json) |
| saturn-s-2020-s12 | saturn | S/2020 S12 | [активная](../../../src/data/bodies/saturn-s-2020-s12.json) |
| saturn-s-2020-s13 | saturn | S/2020 S13 | [активная](../../../src/data/bodies/saturn-s-2020-s13.json) |
| saturn-s-2020-s14 | saturn | S/2020 S14 | [активная](../../../src/data/bodies/saturn-s-2020-s14.json) |
| saturn-s-2020-s15 | saturn | S/2020 S15 | [активная](../../../src/data/bodies/saturn-s-2020-s15.json) |
| saturn-s-2020-s16 | saturn | S/2020 S16 | [активная](../../../src/data/bodies/saturn-s-2020-s16.json) |
| saturn-s-2020-s17 | saturn | S/2020 S17 | [активная](../../../src/data/bodies/saturn-s-2020-s17.json) |
| saturn-s-2020-s18 | saturn | S/2020 S18 | [активная](../../../src/data/bodies/saturn-s-2020-s18.json) |
| saturn-s-2020-s19 | saturn | S/2020 S19 | [активная](../../../src/data/bodies/saturn-s-2020-s19.json) |
| saturn-s-2020-s2 | saturn | S/2020 S2 | [активная](../../../src/data/bodies/saturn-s-2020-s2.json) |
| saturn-s-2020-s20 | saturn | S/2020 S20 | [активная](../../../src/data/bodies/saturn-s-2020-s20.json) |
| saturn-s-2020-s21 | saturn | S/2020 S21 | [активная](../../../src/data/bodies/saturn-s-2020-s21.json) |
| saturn-s-2020-s22 | saturn | S/2020 S22 | [активная](../../../src/data/bodies/saturn-s-2020-s22.json) |
| saturn-s-2020-s23 | saturn | S/2020 S23 | [активная](../../../src/data/bodies/saturn-s-2020-s23.json) |
| saturn-s-2020-s24 | saturn | S/2020 S24 | [активная](../../../src/data/bodies/saturn-s-2020-s24.json) |
| saturn-s-2020-s25 | saturn | S/2020 S25 | [активная](../../../src/data/bodies/saturn-s-2020-s25.json) |
| saturn-s-2020-s26 | saturn | S/2020 S26 | [активная](../../../src/data/bodies/saturn-s-2020-s26.json) |
| saturn-s-2020-s27 | saturn | S/2020 S27 | [активная](../../../src/data/bodies/saturn-s-2020-s27.json) |
| saturn-s-2020-s28 | saturn | S/2020 S28 | [активная](../../../src/data/bodies/saturn-s-2020-s28.json) |
| saturn-s-2020-s29 | saturn | S/2020 S29 | [активная](../../../src/data/bodies/saturn-s-2020-s29.json) |
| saturn-s-2020-s3 | saturn | S/2020 S3 | [активная](../../../src/data/bodies/saturn-s-2020-s3.json) |
| saturn-s-2020-s30 | saturn | S/2020 S30 | [активная](../../../src/data/bodies/saturn-s-2020-s30.json) |
| saturn-s-2020-s31 | saturn | S/2020 S31 | [активная](../../../src/data/bodies/saturn-s-2020-s31.json) |
| saturn-s-2020-s32 | saturn | S/2020 S32 | [активная](../../../src/data/bodies/saturn-s-2020-s32.json) |
| saturn-s-2020-s33 | saturn | S/2020 S33 | [активная](../../../src/data/bodies/saturn-s-2020-s33.json) |
| saturn-s-2020-s34 | saturn | S/2020 S34 | [активная](../../../src/data/bodies/saturn-s-2020-s34.json) |
| saturn-s-2020-s35 | saturn | S/2020 S35 | [активная](../../../src/data/bodies/saturn-s-2020-s35.json) |
| saturn-s-2020-s36 | saturn | S/2020 S36 | [активная](../../../src/data/bodies/saturn-s-2020-s36.json) |
| saturn-s-2020-s37 | saturn | S/2020 S37 | [активная](../../../src/data/bodies/saturn-s-2020-s37.json) |
| saturn-s-2020-s38 | saturn | S/2020 S38 | [активная](../../../src/data/bodies/saturn-s-2020-s38.json) |
| saturn-s-2020-s39 | saturn | S/2020 S39 | [активная](../../../src/data/bodies/saturn-s-2020-s39.json) |
| saturn-s-2020-s4 | saturn | S/2020 S4 | [активная](../../../src/data/bodies/saturn-s-2020-s4.json) |
| saturn-s-2020-s40 | saturn | S/2020 S40 | [активная](../../../src/data/bodies/saturn-s-2020-s40.json) |
| saturn-s-2020-s41 | saturn | S/2020 S41 | [активная](../../../src/data/bodies/saturn-s-2020-s41.json) |
| saturn-s-2020-s42 | saturn | S/2020 S42 | [активная](../../../src/data/bodies/saturn-s-2020-s42.json) |
| saturn-s-2020-s43 | saturn | S/2020 S43 | [активная](../../../src/data/bodies/saturn-s-2020-s43.json) |
| saturn-s-2020-s44 | saturn | S/2020 S44 | [активная](../../../src/data/bodies/saturn-s-2020-s44.json) |
| saturn-s-2020-s45 | saturn | S/2020 S45 | [активная](../../../src/data/bodies/saturn-s-2020-s45.json) |
| saturn-s-2020-s46 | saturn | S/2020 S46 | [активная](../../../src/data/bodies/saturn-s-2020-s46.json) |
| saturn-s-2020-s47 | saturn | S/2020 S47 | [активная](../../../src/data/bodies/saturn-s-2020-s47.json) |
| saturn-s-2020-s48 | saturn | S/2020 S48 | [активная](../../../src/data/bodies/saturn-s-2020-s48.json) |
| saturn-s-2020-s49 | saturn | S/2020 S49 | [активная](../../../src/data/bodies/saturn-s-2020-s49.json) |
| saturn-s-2020-s5 | saturn | S/2020 S5 | [активная](../../../src/data/bodies/saturn-s-2020-s5.json) |
| saturn-s-2020-s6 | saturn | S/2020 S6 | [активная](../../../src/data/bodies/saturn-s-2020-s6.json) |
| saturn-s-2020-s7 | saturn | S/2020 S7 | [активная](../../../src/data/bodies/saturn-s-2020-s7.json) |
| saturn-s-2020-s8 | saturn | S/2020 S8 | [активная](../../../src/data/bodies/saturn-s-2020-s8.json) |
| saturn-s-2020-s9 | saturn | S/2020 S9 | [активная](../../../src/data/bodies/saturn-s-2020-s9.json) |
| saturn-s-2023-s1 | saturn | S/2023 S1 | [активная](../../../src/data/bodies/saturn-s-2023-s1.json) |
| saturn-s-2023-s10 | saturn | S/2023 S10 | [активная](../../../src/data/bodies/saturn-s-2023-s10.json) |
| saturn-s-2023-s11 | saturn | S/2023 S11 | [активная](../../../src/data/bodies/saturn-s-2023-s11.json) |
| saturn-s-2023-s12 | saturn | S/2023 S12 | [активная](../../../src/data/bodies/saturn-s-2023-s12.json) |
| saturn-s-2023-s13 | saturn | S/2023 S13 | [активная](../../../src/data/bodies/saturn-s-2023-s13.json) |
| saturn-s-2023-s14 | saturn | S/2023 S14 | [активная](../../../src/data/bodies/saturn-s-2023-s14.json) |
| saturn-s-2023-s15 | saturn | S/2023 S15 | [активная](../../../src/data/bodies/saturn-s-2023-s15.json) |
| saturn-s-2023-s16 | saturn | S/2023 S16 | [активная](../../../src/data/bodies/saturn-s-2023-s16.json) |
| saturn-s-2023-s17 | saturn | S/2023 S17 | [активная](../../../src/data/bodies/saturn-s-2023-s17.json) |
| saturn-s-2023-s18 | saturn | S/2023 S18 | [активная](../../../src/data/bodies/saturn-s-2023-s18.json) |
| saturn-s-2023-s19 | saturn | S/2023 S19 | [активная](../../../src/data/bodies/saturn-s-2023-s19.json) |
| saturn-s-2023-s2 | saturn | S/2023 S2 | [активная](../../../src/data/bodies/saturn-s-2023-s2.json) |
| saturn-s-2023-s20 | saturn | S/2023 S20 | [активная](../../../src/data/bodies/saturn-s-2023-s20.json) |
| saturn-s-2023-s21 | saturn | S/2023 S21 | [активная](../../../src/data/bodies/saturn-s-2023-s21.json) |
| saturn-s-2023-s22 | saturn | S/2023 S22 | [активная](../../../src/data/bodies/saturn-s-2023-s22.json) |
| saturn-s-2023-s23 | saturn | S/2023 S23 | [активная](../../../src/data/bodies/saturn-s-2023-s23.json) |
| saturn-s-2023-s24 | saturn | S/2023 S24 | [активная](../../../src/data/bodies/saturn-s-2023-s24.json) |
| saturn-s-2023-s25 | saturn | S/2023 S25 | [активная](../../../src/data/bodies/saturn-s-2023-s25.json) |
| saturn-s-2023-s26 | saturn | S/2023 S26 | [активная](../../../src/data/bodies/saturn-s-2023-s26.json) |
| saturn-s-2023-s27 | saturn | S/2023 S27 | [активная](../../../src/data/bodies/saturn-s-2023-s27.json) |
| saturn-s-2023-s28 | saturn | S/2023 S28 | [активная](../../../src/data/bodies/saturn-s-2023-s28.json) |
| saturn-s-2023-s29 | saturn | S/2023 S29 | [активная](../../../src/data/bodies/saturn-s-2023-s29.json) |
| saturn-s-2023-s3 | saturn | S/2023 S3 | [активная](../../../src/data/bodies/saturn-s-2023-s3.json) |
| saturn-s-2023-s30 | saturn | S/2023 S30 | [активная](../../../src/data/bodies/saturn-s-2023-s30.json) |
| saturn-s-2023-s31 | saturn | S/2023 S31 | [активная](../../../src/data/bodies/saturn-s-2023-s31.json) |
| saturn-s-2023-s32 | saturn | S/2023 S32 | [активная](../../../src/data/bodies/saturn-s-2023-s32.json) |
| saturn-s-2023-s33 | saturn | S/2023 S33 | [активная](../../../src/data/bodies/saturn-s-2023-s33.json) |
| saturn-s-2023-s34 | saturn | S/2023 S34 | [активная](../../../src/data/bodies/saturn-s-2023-s34.json) |
| saturn-s-2023-s35 | saturn | S/2023 S35 | [активная](../../../src/data/bodies/saturn-s-2023-s35.json) |
| saturn-s-2023-s36 | saturn | S/2023 S36 | [активная](../../../src/data/bodies/saturn-s-2023-s36.json) |
| saturn-s-2023-s37 | saturn | S/2023 S37 | [активная](../../../src/data/bodies/saturn-s-2023-s37.json) |
| saturn-s-2023-s38 | saturn | S/2023 S38 | [активная](../../../src/data/bodies/saturn-s-2023-s38.json) |
| saturn-s-2023-s39 | saturn | S/2023 S39 | [активная](../../../src/data/bodies/saturn-s-2023-s39.json) |
| saturn-s-2023-s4 | saturn | S/2023 S4 | [активная](../../../src/data/bodies/saturn-s-2023-s4.json) |
| saturn-s-2023-s40 | saturn | S/2023 S40 | [активная](../../../src/data/bodies/saturn-s-2023-s40.json) |
| saturn-s-2023-s41 | saturn | S/2023 S41 | [активная](../../../src/data/bodies/saturn-s-2023-s41.json) |
| saturn-s-2023-s42 | saturn | S/2023 S42 | [активная](../../../src/data/bodies/saturn-s-2023-s42.json) |
| saturn-s-2023-s43 | saturn | S/2023 S43 | [активная](../../../src/data/bodies/saturn-s-2023-s43.json) |
| saturn-s-2023-s44 | saturn | S/2023 S44 | [активная](../../../src/data/bodies/saturn-s-2023-s44.json) |
| saturn-s-2023-s45 | saturn | S/2023 S45 | [активная](../../../src/data/bodies/saturn-s-2023-s45.json) |
| saturn-s-2023-s46 | saturn | S/2023 S46 | [активная](../../../src/data/bodies/saturn-s-2023-s46.json) |
| saturn-s-2023-s47 | saturn | S/2023 S47 | [активная](../../../src/data/bodies/saturn-s-2023-s47.json) |
| saturn-s-2023-s48 | saturn | S/2023 S48 | [активная](../../../src/data/bodies/saturn-s-2023-s48.json) |
| saturn-s-2023-s49 | saturn | S/2023 S49 | [активная](../../../src/data/bodies/saturn-s-2023-s49.json) |
| saturn-s-2023-s5 | saturn | S/2023 S5 | [активная](../../../src/data/bodies/saturn-s-2023-s5.json) |
| saturn-s-2023-s50 | saturn | S/2023 S50 | [активная](../../../src/data/bodies/saturn-s-2023-s50.json) |
| saturn-s-2023-s51 | saturn | S/2023 S51 | [активная](../../../src/data/bodies/saturn-s-2023-s51.json) |
| saturn-s-2023-s52 | saturn | S/2023 S52 | [активная](../../../src/data/bodies/saturn-s-2023-s52.json) |
| saturn-s-2023-s53 | saturn | S/2023 S53 | [активная](../../../src/data/bodies/saturn-s-2023-s53.json) |
| saturn-s-2023-s54 | saturn | S/2023 S54 | [активная](../../../src/data/bodies/saturn-s-2023-s54.json) |
| saturn-s-2023-s55 | saturn | S/2023 S55 | [активная](../../../src/data/bodies/saturn-s-2023-s55.json) |
| saturn-s-2023-s56 | saturn | S/2023 S56 | [активная](../../../src/data/bodies/saturn-s-2023-s56.json) |
| saturn-s-2023-s57 | saturn | S/2023 S57 | [активная](../../../src/data/bodies/saturn-s-2023-s57.json) |
| saturn-s-2023-s58 | saturn | S/2023 S58 | [активная](../../../src/data/bodies/saturn-s-2023-s58.json) |
| saturn-s-2023-s59 | saturn | S/2023 S59 | [активная](../../../src/data/bodies/saturn-s-2023-s59.json) |
| saturn-s-2023-s6 | saturn | S/2023 S6 | [активная](../../../src/data/bodies/saturn-s-2023-s6.json) |
| saturn-s-2023-s60 | saturn | S/2023 S60 | [активная](../../../src/data/bodies/saturn-s-2023-s60.json) |
| saturn-s-2023-s61 | saturn | S/2023 S61 | [активная](../../../src/data/bodies/saturn-s-2023-s61.json) |
| saturn-s-2023-s62 | saturn | S/2023 S62 | [активная](../../../src/data/bodies/saturn-s-2023-s62.json) |
| saturn-s-2023-s63 | saturn | S/2023 S63 | [активная](../../../src/data/bodies/saturn-s-2023-s63.json) |
| saturn-s-2023-s7 | saturn | S/2023 S7 | [активная](../../../src/data/bodies/saturn-s-2023-s7.json) |
| saturn-s-2023-s8 | saturn | S/2023 S8 | [активная](../../../src/data/bodies/saturn-s-2023-s8.json) |
| saturn-s-2023-s9 | saturn | S/2023 S9 | [активная](../../../src/data/bodies/saturn-s-2023-s9.json) |
| tethys | saturn | Tethys | [активная](../../../src/data/bodies/tethys.json) |
| titan | saturn | Titan | [активная](../../../src/data/bodies/titan.json) |
| titania | uranus | Titania | [активная](../../../src/data/bodies/titania.json) |
| triton | neptune | Triton | [активная](../../../src/data/bodies/triton.json) |
| umbriel | uranus | Umbriel | [активная](../../../src/data/bodies/umbriel.json) |
| uranus-iau-10 | uranus | Desdemona; S/1986 U6 | [активная](../../../src/data/bodies/uranus-iau-10.json) |
| uranus-iau-11 | uranus | Juliet; S/1986 U2 | [активная](../../../src/data/bodies/uranus-iau-11.json) |
| uranus-iau-12 | uranus | Portia; S/1986 U1 | [активная](../../../src/data/bodies/uranus-iau-12.json) |
| uranus-iau-13 | uranus | Rosalind; S/1986 U4 | [активная](../../../src/data/bodies/uranus-iau-13.json) |
| uranus-iau-14 | uranus | Belinda; S/1986 U5 | [активная](../../../src/data/bodies/uranus-iau-14.json) |
| uranus-iau-15 | uranus | Puck; S/1985 U1 | [активная](../../../src/data/bodies/uranus-iau-15.json) |
| uranus-iau-16 | uranus | Caliban; S/1997 U1 | [активная](../../../src/data/bodies/uranus-iau-16.json) |
| uranus-iau-17 | uranus | Sycorax; S/1997 U2 | [активная](../../../src/data/bodies/uranus-iau-17.json) |
| uranus-iau-18 | uranus | Prospero; S/1999 U3 | [активная](../../../src/data/bodies/uranus-iau-18.json) |
| uranus-iau-19 | uranus | Setebos; S/1999 U1 | [активная](../../../src/data/bodies/uranus-iau-19.json) |
| uranus-iau-20 | uranus | Stephano; S/1999 U2 | [активная](../../../src/data/bodies/uranus-iau-20.json) |
| uranus-iau-21 | uranus | Trinculo; S/2001 U1 | [активная](../../../src/data/bodies/uranus-iau-21.json) |
| uranus-iau-22 | uranus | Francisco; S/2001 U3 | [активная](../../../src/data/bodies/uranus-iau-22.json) |
| uranus-iau-23 | uranus | Margaret; S/2003 U3 | [активная](../../../src/data/bodies/uranus-iau-23.json) |
| uranus-iau-24 | uranus | Ferdinand; S/2001 U2 | [активная](../../../src/data/bodies/uranus-iau-24.json) |
| uranus-iau-25 | uranus | Perdita; S/1986 U10 | [активная](../../../src/data/bodies/uranus-iau-25.json) |
| uranus-iau-26 | uranus | Mab; S/2003 U1 | [активная](../../../src/data/bodies/uranus-iau-26.json) |
| uranus-iau-27 | uranus | Cupid; S/2003 U2 | [активная](../../../src/data/bodies/uranus-iau-27.json) |
| uranus-iau-28 | uranus | S/2025 U1 | [активная](../../../src/data/bodies/uranus-iau-28.json) |
| uranus-iau-6 | uranus | Cordelia; S/1986 U7 | [активная](../../../src/data/bodies/uranus-iau-6.json) |
| uranus-iau-7 | uranus | Ophelia; S/1986 U8 | [активная](../../../src/data/bodies/uranus-iau-7.json) |
| uranus-iau-8 | uranus | Bianca; S/1986 U9 | [активная](../../../src/data/bodies/uranus-iau-8.json) |
| uranus-iau-9 | uranus | Cressida; S/1986 U3 | [активная](../../../src/data/bodies/uranus-iau-9.json) |
| uranus-s-2023-u1 | uranus | S/2023 U1 | [активная](../../../src/data/bodies/uranus-s-2023-u1.json) |

Полный машиночитаемый [снимок](../../../data/catalogues/satellites-2026-10-28.json), [сырьё и контракт обновления](../../../data/raw-snapshots/satellites-2026-10-28/README.md). P1-02B-2: счётчики шести планет согласованы со срезом2026-10-28; [отчёт](../../reports/codex/p1-02b-counts/report.md). Меркурий/Венера сохраняют прежние источники и даты нулевого счёта; даты редактирования не подменяют дату переписи.
