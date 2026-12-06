# Desenvolupament de Dash API

Dash API recull mètriques del servidor i les ofereix per HTTP i Socket.IO perquè cada client pugui construir el seu propi dashboard. El projecte parteix de [Dashdot 5.9.0](https://github.com/MauriceNino/dashdot/commit/0ee87262879e0d663f59d9aacdd308d71743e027). L'atribució i la llicència MIT són al [README](../README.md) i a [LICENSE](../LICENSE).

## Compilar i provar en local

Executa les comandes des de l'arrel del repositori, amb les dependències de desenvolupament instal·lades. La revisió local es va fer amb Node.js 22.12.0.

```powershell
node node_modules/typescript/bin/tsc -p tsconfig.json
npm start
```

[tsconfig.json](../tsconfig.json) configura TypeScript perquè compili de `src/` a `app/`. `npm start` executa `app/index.js`. Repeteix la compilació quan canviïs el TypeScript. `app/` està ignorat per Git, de manera que una còpia neta s'ha de compilar abans d'arrencar. Aquesta compilació conserva el número de versió i les metadades existents.

Per comprovar només els tipus, executa `node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit`.

## Preparar i publicar una versió

1. Compila el TypeScript i comprova els canvis en local.
2. Executa `npm run build` si vols incrementar la versió de pedaç. Aquest script crida `patchup` i genera `version.json`; la compilació correspon al pas anterior. Per incrementar la versió menor o major, executa `npm run minorup` o `npm run versionup`, respectivament, en lloc de `npm run build`.
3. Revisa i fes commit dels canvis de codi i dels fitxers de versió que hagin canviat, habitualment `package.json` i `package-lock.json`. Els scripts de versió fan servir `--no-git-tag-version`, així que el commit i qualsevol etiqueta els gestiones manualment.
4. Si vols que les metadades locals o de l'artefacte indiquin el commit que acabes de crear, regenera-les després del commit amb la comanda següent. El generador llegeix la versió de `package.json` i el hash del `HEAD` actual. El fitxer generat es pot incloure a l'artefacte de desplegament.

   ```powershell
   node ./scripts/updateVers.cjs ./version.json
   ```

5. Puja el commit al remot del projecte quan la branca local i la remota estiguin reconciliades.

El servidor llegeix `version.json` de l'arrel en arrencar i exposa `version` i `buildhash` a `/config`. Si generes el fitxer abans del commit, el hash identifica el commit anterior. Si el regeneres amb el servidor en marxa, reinicia'l per rellegir-lo.

## Orientar-se al repositori

| Fitxer o directori | Què hi ha |
| --- | --- |
| [src/index.ts](../src/index.ts) | Arrencada d'Express, rutes HTTP i esdeveniments de Socket.IO. |
| [src/data/](../src/data/) | Col·lectors de CPU, RAM, discs, xarxa, GPU i sistema operatiu. |
| [src/static-info.ts](../src/static-info.ts) i [src/dynamic-info.ts](../src/dynamic-info.ts) | Inventari en memòria i mostreig periòdic de les mètriques. |
| [src/config.ts](../src/config.ts) | Configuració amb variables `DASHDOT_*`. El port per defecte és el 3001. |
| [scripts/updateVers.cjs](../scripts/updateVers.cjs) | Generació de `version.json` a partir de la versió del paquet i del commit actual. |

Per fer una comprovació manual, consulta `http://localhost:3001/info` per veure l'inventari i `http://localhost:3001/load/cpu` per veure una mostra de càrrega. Executa `npm test` per comprovar el tractament dels discs. La comanda compila les proves a `out-tsc/`, executa les suites de `test/` amb el motor de Node i mostra la cobertura al terminal.

El remot `origin` és `develmts/dashapi`. Per incorporar millores de Dashdot, compara els col·lectors amb la base 5.9.0 i adapta els canvis que afectin les dades o les unitats de l'API.

Els col·lectors, els intervals de mostreig i la memòria de mostres es configuren des del servidor. Per incloure la IP pública del fitxer de speedtest, activa `DASHDOT_INCLUDE_PUBLIC_IP=true`. Si aquesta variable no està definida, el servidor conserva la compatibilitat amb `DASHDOT_NETWORK_LABEL_LIST` quan conté `public_ip`.

## Canvis dels col·lectors de Dashdot 6.3.4

Les millores de [Dashdot 6.3.4](https://github.com/MauriceNino/dashdot/releases/tag/v6.3.4) s'han adaptat al servidor de Dash API, amb `systeminformation` 5.31.1. El servidor continua publicant l'inventari i les mostres per HTTP i Socket.IO.

- `DASHDOT_GPU_BRAND_FILTER` i `DASHDOT_GPU_MODEL_FILTER` accepten llistes separades per comes amb els noms normalitzats que exposa l'inventari de GPU.
- `DASHDOT_DISABLE_BACKGROUND_STATS_COLLECTION=true` activa el mostreig dinàmic quan hi ha consumidors. El comportament per defecte manté el mostreig de fons. La programació del speedtest es governa per separat amb `DASHDOT_SPEED_TEST_INTERVAL_CRON` o `DASHDOT_SPEED_TEST_INTERVAL`.
- Els fitxers de speedtest indiquen `unit: "bit"` per a bits per segon o `unit: "byte"` per a bytes per segon. Els valors que publica l'API en aquest cas són bits per segon. Revisa els fitxers que haguessis ajustat per compensar la conversió antiga.
- En Docker, la distribució i la versió es llegeixen del fitxer `os-release` de l'amfitrió muntat a `/mnt/host`. Si no és accessible, es fan servir les dades locals disponibles.
