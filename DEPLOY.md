# Деплой на Railway (бесплатно, без VPS и Docker)

## Локальный запуск

```bash
cd eat-tracker
cp .env.example .env
# Отредактируй .env — поставь свой JWT_SECRET
npm install
npm start
# Открой: http://localhost:3000
```

## Деплой на Railway

**Railway** — хостинг для Node.js приложений. Бесплатный план: 500 часов/месяц.

### 1. Подготовь репозиторий

```bash
cd eat-tracker
git init
git add .
git commit -m "init"
```

Создай репозиторий на GitHub и запушь:
```bash
git remote add origin https://github.com/ТВО_ИМЯ/eat-tracker.git
git push -u origin main
```

### 2. Задеплой на Railway

1. Зайди на [railway.app](https://railway.app) → войди через GitHub
2. **New Project** → **Deploy from GitHub repo** → выбери `eat-tracker`
3. Railway автоматически определит Node.js и запустит `npm start`

### 3. Настрой переменную окружения

В Railway → твой проект → **Variables** → добавь:
```
JWT_SECRET = любая-длинная-случайная-строка-минимум-32-символа
```

### 4. Постоянное хранилище (важно!)

SQLite файл хранится внутри контейнера — при переезде Railway он сотрётся.

Добавь Volume:
- Railway → твой проект → **Volumes** → **Add Volume**
- Mount path: `/app/data`

Это сохранит `data/tracker.db` навсегда.

### 5. Получи URL

Railway выдаст адрес вида `https://eat-tracker-production.up.railway.app`  
Открывай с любого устройства — мобильного, десктопа — работает везде.

---

## Альтернативный бесплатный хостинг: Render

1. Зайди на [render.com](https://render.com)
2. **New Web Service** → подключи GitHub репо
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment: добавь `JWT_SECRET`
6. Для хранилища: **New Disk** → mount path `/opt/render/project/src/data`
