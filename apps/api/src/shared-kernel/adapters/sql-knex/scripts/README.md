# Scripts de maintenance

## initialize-site-actions

Initialise les actions affichées dans "suivi du site" pour tous les sites existants dans la base de données.

Ce script :

1. Crée une liste d'actions pour chaque site (EVALUATE_COMPATIBILITY, EVALUATE_RECONVERSION_SOCIOECONOMIC_IMPACTS, etc.)
2. Marque EVALUATE_RECONVERSION_SOCIOECONOMIC_IMPACTS comme "done" si le site a au moins un projet de reconversion
3. Marque EVALUATE_COMPATIBILITY comme "done" si le site a une évaluation de compatibilité

### Dev

```sh
npx tsx src/shared-kernel/adapters/sql-knex/scripts/initialize-site-actions.ts
```

---

## initialize-or-update-city-stats

Initialisation ou mise à jour des données de la table `city_stats`.

### Dev

```sh
npx tsx src/shared-kernel/adapters/sql-knex/scripts/initialize-or-update-city-stats.ts
```

### Prod

```sh
scalingo --region osc-secnum-fr1 --app benefriches-api-production run "node apps/api/dist/src/shared-kernel/adapters/sql-knex/scripts/initialize-or-update-city-stats.js"
```

Les données sont issues du fichier [/packages/reference-data/city-stats/cityStats.csv](/packages/reference-data/data/seeds/city-stats/cityStats.csv), généré grâce au script [/packages/reference-data/data/seeds/city-stats/build-city-stats-csv.ts](/packages/reference-data/data/seeds/city-stats/build-city-stats-csv.ts)

## initialize-or-update-cities

Initialisation ou mise à jour des données de la table `cities`.

### Dev

```sh
npx tsx src/shared-kernel/adapters/sql-knex/scripts/initialize-or-update-cities.ts
```

### Prod

```sh
scalingo --region osc-secnum-fr1 --app benefriches-api-production run "node apps/api/dist/src/shared-kernel/adapters/sql-knex/scripts/initialize-or-update-cities.js"
```

Les données sont issues du fichier [/data/sqlCities.csv](./../../../../../data/sqlCities.csv), généré grâce au script [/data/build-cities-csv.ts](./../../../../../data/build-cities-csv.ts)
