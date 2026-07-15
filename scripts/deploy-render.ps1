# Деплой backend на Render (один раз)
#
# 1. Открой: https://dashboard.render.com/blueprint/new
# 2. Подключи GitHub → репозиторий NfeanorN/hospitalLine
# 3. Нажми "Apply" — Render создаст hospitalline-api
# 4. Скопируй URL (например https://hospitalline-api.onrender.com)
# 5. GitHub → hospitalLine → Settings → Secrets and variables → Actions → Variables
#    NEXT_PUBLIC_API_URL = твой URL
# 6. Actions → Deploy to GitHub Pages → Re-run workflow

Start-Process "https://dashboard.render.com/blueprint/new"
