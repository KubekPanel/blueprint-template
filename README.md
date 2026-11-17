# Blueprint starter - BeamMP

A ready-to-copy **Kubek blueprint**. This example is a real, working BeamMP (BeamNG.drive
multiplayer) server type

_Готовый к копированию **blueprint Kubek**. Пример - рабочий тип сервера BeamMP (мультиплеер для
BeamNG.drive)_

---

## English

### What a blueprint is

A **blueprint** is a declarative description of a _server type_: how to download, install, launch,
stop, detect status and query it. It is plain data (`blueprint.json`) plus an optional version
resolver. Blueprints are a **separate subsystem from extensions** - a blueprint cannot add panel
UI, routes or permissions. It only teaches Kubek how to run one kind of game server.

### Layout

```
blueprint.json   the manifest - the single source of truth
versions.ts      optional version resolver (used when the source isn't a simple HTTP list)
icon.png         icon referenced from "icon" in the manifest (must be a .png)
```

Package it as a `.kbp` (a zip of these files) and install it from the panel's **Server Types**
page - no panel rebuild required. A JSON-only type (no `versions.ts`) can ship `blueprint.json`
alone.

### Manifest tour

| Section                | What it does                                                                | In this example                                      |
| ---------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------- |
| `id` / `name` / `game` | reverse-domain id, display name, game family                                | `com.kubek.beammp`, BeamMP, `beamng`                 |
| `gameName`             | game title, the panel groups server types of one `game` under it            | `BeamNG.drive`                                       |
| `platforms`            | **OS gate** - hide the type on hosts not in the list; omit for "everywhere" | `["win32", "linux"]`                                 |
| `runtime`              | `native` (spawn a process) or `docker` (unavailable for now)                | `native`                                             |
| `variables`            | inputs shown in the create form / passed as env                             | `GAME_VERSION` enum + optional `LAUNCH_ARGS`         |
| `versions`             | how versions are listed & downloads resolved                                | `resolver` → `versions.ts`                           |
| `install`              | ordered steps run after download                                            | download binary + `chmod 755`                        |
| `startup`              | launch `command` + how to `stop`                                            | `./BeamMP-Server {{LAUNCH_ARGS}}`, stop via `SIGINT` |
| `detection`            | regexes mapping console lines to lifecycle state                            | running / stopping markers                           |
| `query`                | live status protocol                                                        | `none`                                               |
| `ports`                | declared ports (one `primary`)                                              | game port `30814` (tcp+udp)                          |
| `configFiles`          | files the panel can parse & edit                                            | `ServerConfig.toml`                                  |
| `features`             | which panel tabs to enable                                                  | console, backups, files                              |

### Install steps

Steps run in order in the server folder. Every string supports `{{...}}` substitutions.

| Step         | What it does                                                                     |
| ------------ | -------------------------------------------------------------------------------- |
| `download`   | fetch a file, `unpack: true` extracts zip / tar.gz (exec bits are kept)           |
| `writeFile`  | write a file, kept when the server is re-provisioned                             |
| `template`   | copy a file from the blueprint package with substitutions                         |
| `chmod`      | set file mode                                                                    |
| `exec`       | run a command through `sh` / `cmd`, `commandByPlatform` per OS, `timeoutSec`      |
| `steamcmd`   | anonymous SteamCMD `app_update` into the server folder (`appId`, `beta`, `platform`) |

`exec` gets `{{JAVA_BIN}}` when the blueprint declares `JAVA_VERSION`, handy for installers like
Forge. User values that reach a command are checked the same way as in the startup command.
A resolver can hand extra values to the steps through `vars` in its download result, for example
the exact loader build it picked: `return { url, vars: { LOADER_BUILD: "21.1.77" } }`, then use
`{{LOADER_BUILD}}` in a step. `vars` never override variables. SteamCMD runs on x86-64 Linux,
Windows and macOS only.

### Query protocols

`query.protocol` drives the online count and player list: `minecraft-java`, `minecraft-bedrock`,
`source-a2s` (Valve games), `gamedig:<id>` for any [gamedig](https://github.com/gamedig/node-gamedig)
game id (for example `gamedig:valheim`), or `none`. `query.port` must point at the real query port.

### Custom launch arguments

`LAUNCH_ARGS` is an optional free-text variable substituted into the start command via
`{{LAUNCH_ARGS}}`, so users can pass extra CLI flags from the create form without editing the
blueprint. Drop the variable and the token to remove the field. JVM types use the same idea with
a `JVM_ARGS` variable (plus `XMS`/`XMX` for heap) - this native example needs neither.

### `platforms` (OS gate)

```jsonc
"platforms": ["win32", "linux"]   // values match Node's process.platform: win32 | linux | darwin
```

When present, the panel only offers the blueprint on a matching host and the backend refuses to
create a server elsewhere. Omit the field entirely to allow every platform.

### Versions: `http` vs `resolver`

Most types fit the **declarative HTTP engine** (`"versions": { "kind": "http", ... }`): one request
plus extraction (JSONPath `$...` / `text-regex:` / `header:`), with `then` chaining and `{{prev}}`
for multi-step lookups.

When the source is non-standard - like picking a GitHub release asset per OS/arch - ship a
**resolver** (`"versions": { "kind": "resolver", "module": "versions.ts" }`). It implements
[`VersionResolver`](../../packages/blueprint-sdk) from `@kubekpanel/blueprint-sdk`, the **only** way to the network is `ctx.fetch`. `versions.ts` here lists BeamMP releases and picks the right binary for `ctx.platform`.

### Substitutions

`{{...}}` resolves: variable values by `key`, port values by `ports[].key`, plus the specials
`{{SERVER_DIR}}`, `{{SERVER_PORT}}`, `{{DOWNLOAD_URL}}` (from the resolved download) and `{{prev}}`
(previous HTTP step result).

### Author types

```sh
npm i -D @kubekpanel/blueprint-sdk
```

`@kubekpanel/blueprint-sdk` is **types only** - it feeds the validator, IDE hints and your
`versions.ts`. Nothing from it runs at runtime.

---

## Русский

### Что такое blueprint

**Blueprint** - декларативное описание _типа сервера_: как скачать, установить, запустить,
остановить, определить статус и опросить его. Это просто данные (`blueprint.json`) плюс
необязательный резолвер версий. Blueprint'ы - **отдельная подсистема от расширений**: blueprint не
добавляет UI, роуты или права панели. Он лишь учит Kubek запускать один вид игрового сервера.

### Структура

```
blueprint.json   манифест - единственный источник правды
versions.ts      необязательный резолвер версий (когда источник - не простой HTTP-список)
icon.png         иконка, указанная в "icon" манифеста (только .png)
```

Упакуйте в `.kbp` (zip из этих файлов) и установите на странице **Типы серверов** - пересборка
панели не нужна. Тип на чистом JSON (без `versions.ts`) можно ставить одним `blueprint.json`.

### Разбор манифеста

| Секция                 | Назначение                                                    | В этом примере                                         |
| ---------------------- | ------------------------------------------------------------- | ------------------------------------------------------ |
| `id` / `name` / `game` | reverse-domain id, имя, семейство игры                        | `com.kubek.beammp`, BeamMP, `beamng`                   |
| `gameName`             | название игры, панель группирует типы одной `game` под ним    | `BeamNG.drive`                                         |
| `platforms`            | **ОС-гейт** - скрыть тип на неподходящих ОС; без поля - везде | `["win32", "linux"]`                                   |
| `runtime`              | `native` (процесс) или `docker` (временно недоступен)         | `native`                                               |
| `variables`            | поля формы создания / переменные окружения                    | enum `GAME_VERSION` + опциональный `LAUNCH_ARGS`       |
| `versions`             | как берутся версии и ссылки на загрузку                       | `resolver` → `versions.ts`                             |
| `install`              | шаги после загрузки                                           | загрузка бинаря + `chmod 755`                          |
| `startup`              | команда запуска + способ `stop`                               | `./BeamMP-Server {{LAUNCH_ARGS}}`, стоп через `SIGINT` |
| `detection`            | регэкспы: строки консоли → статус                             | маркеры running / stopping                             |
| `query`                | протокол live-статуса                                         | `none`                                                 |
| `ports`                | объявленные порты (один `primary`)                            | игровой порт `30814` (tcp+udp)                         |
| `configFiles`          | файлы, которые панель парсит/правит                           | `ServerConfig.toml`                                    |
| `features`             | какие вкладки панели включить                                 | консоль, бэкапы, файлы                                 |

### Шаги установки

Шаги выполняются по порядку в папке сервера, в любой строке работают подстановки `{{...}}`.

| Шаг          | Что делает                                                                      |
| ------------ | ------------------------------------------------------------------------------- |
| `download`   | скачать файл, `unpack: true` распакует zip / tar.gz (права на исполнение сохраняются) |
| `writeFile`  | записать файл, при переустановке существующий не трогается                       |
| `template`   | скопировать файл из пакета blueprint с подстановками                             |
| `chmod`      | выставить права                                                                 |
| `exec`       | выполнить команду через `sh` / `cmd`, `commandByPlatform` под ОС, `timeoutSec`   |
| `steamcmd`   | анонимный `app_update` через SteamCMD в папку сервера (`appId`, `beta`, `platform`) |

В `exec` доступен `{{JAVA_BIN}}`, если blueprint объявляет `JAVA_VERSION`, это удобно для
установщиков вроде Forge. Пользовательские значения в команде проверяются так же, как в команде
запуска. Резолвер может передать шагам доп. значения через `vars` в результате загрузки, например
точную сборку загрузчика: `return { url, vars: { LOADER_BUILD: "21.1.77" } }`, а в шаге написать
`{{LOADER_BUILD}}`. `vars` не перезаписывают переменные. SteamCMD работает только на Linux x86-64,
Windows и macOS.

### Протоколы опроса

`query.protocol` отвечает за онлайн и список игроков: `minecraft-java`, `minecraft-bedrock`,
`source-a2s` (игры Valve), `gamedig:<id>` для любой игры из [gamedig](https://github.com/gamedig/node-gamedig)
(например `gamedig:valheim`) или `none`. `query.port` должен указывать на настоящий порт опроса.

### Свои аргументы запуска

`LAUNCH_ARGS` - необязательная текстовая переменная, подставляемая в команду запуска через
`{{LAUNCH_ARGS}}`, чтобы пользователь мог передать доп. CLI-флаги из формы создания без правки
blueprint. Уберите переменную и токен - поле исчезнет. JVM-типы используют тот же приём с
переменной `JVM_ARGS` (плюс `XMS`/`XMX` для кучи), а этому нативному примеру они не нужны.

### `platforms` (ОС-гейт)

```jsonc
"platforms": ["win32", "linux"]   // значения как в process.platform: win32 | linux | darwin
```

Если поле задано, панель предлагает blueprint только на подходящей ОС, а backend отказывает в
создании сервера на других. Без поля - доступно везде.

### Версии: `http` или `resolver`

Большинству типов хватает **декларативного HTTP-движка** (`"versions": { "kind": "http", ... }`):
запрос + извлечение (JSONPath `$...` / `text-regex:` / `header:`), с цепочкой `then` и `{{prev}}`.

Если источник нестандартный - например, выбор GitHub-ассета под конкретную ОС/арх - поставьте
**резолвер** (`"versions": { "kind": "resolver", "module": "versions.ts" }`). Он реализует
[`VersionResolver`](../../packages/blueprint-sdk) из `@kubekpanel/blueprint-sdk` и **единственный** выход в сеть - `ctx.fetch`. `versions.ts` здесь перечисляет релизы
BeamMP и подбирает бинарник под `ctx.platform`.

### Подстановки

`{{...}}` подставляет: значения переменных по `key`, порты по `ports[].key`, а также спец-значения
`{{SERVER_DIR}}`, `{{SERVER_PORT}}`, `{{DOWNLOAD_URL}}` (из резолва загрузки) и `{{prev}}`
(результат предыдущего HTTP-шага).

### Типы

```sh
npm i -D @kubekpanel/blueprint-sdk
```
