# SMTP & TURN/STUN Server Project

## Описание проекта

Этот проект представляет собой готовое решение для WebRTC-приложений с динамическими TURN-кредами и встроенным SMTP-сервером для тестовой отправки писем. Он включает:

- **Coturn (TURN/STUN сервер)** — обеспечивает передачу медиа через NAT/Firewall.
- **Turn-Cred-API** — сервис для генерации временных учетных данных TURN для каждого пользователя.
- **NATS с JetStream** — брокер сообщений для передачи событий между клиентами и сервисами.
- **MailDev (SMTP сервер)** — тестовый SMTP сервер с веб-интерфейсом для просмотра писем.

Проект полностью контейнеризирован с помощью Docker и готов к развертыванию на удаленном сервере.

---

## Структура проекта

```
project/
├── docker-compose.yml
├── .env
├── turn-cred-api/
│   ├── Dockerfile
│   ├── package.json
│   └── index.js
├── nats-data/          # Данные NATS JetStream
├── smtp-data/          # Данные MailDev (SMTP)
└── certs/              # SSL сертификаты для TURN/TLS
```

---

## Настройка `.env`

```env
# TURN/STUN
TURN_REALM=YOUR_DOMAIN_OR_IP
TURN_SECRET=supersecretkey123

# NATS
NATS_URL=nats://nats:4222

# PORT
PORT=3030
```

- `TURN_REALM` может быть доменом или публичным IP.
- `TURN_SECRET` — общий секрет для генерации временных учетных данных.
- `NATS_URL` — URL вашего NATS сервера.

---

## Развертывание проекта

1. Копируем проект на сервер:

```bash
scp -r project/ user@your-server:/home/user/
cd project
```

2. Создаем `.env` с параметрами проекта (домен/IP, секреты).

3. Собираем образы Docker:

```bash
docker-compose build
```

4. Запускаем контейнеры:

```bash
docker-compose up -d
```

5. Проверяем работу сервисов:

- TURN/STUN: `stun:TURN_REALM:3478`
- TURN с TLS: `turns:TURN_REALM:5349`
- TURN credentials API: `https://<server>:3030/turn-credentials/alice`
- SMTP (MailDev веб): `http://<server>:1080`, SMTP: `<server>:1025`
- NATS мониторинг: `http://<server>:8222`

---

## Использование TURN в WebRTC

Пример получения динамических учетных данных:

```javascript
async function getTurnConfig(userId) {
  const res = await fetch(`https://<server>:3030/turn-credentials/${userId}`);
  return await res.json();
}

const creds = await getTurnConfig("alice");

const pc = new RTCPeerConnection({
  iceServers: [creds]
});
```

---

## Использование SMTP

- SMTP сервер доступен на порту `1025`.
- Веб-интерфейс для просмотра писем — `1080`.
- Для продакшн рекомендуем заменить MailDev на полноценный SMTP сервер (Postfix, SendGrid, Amazon SES и др.).

---

## Безопасность и рекомендации

1. **TLS/HTTPS:**
   - Использовать сертификаты для TURN/TLS и для API turn-cred-api.

2. **Секреты:**
   - Хранить TURN_SECRET и пароли в `.env`, не хранить в коде.

3. **Ограничение доступа:**
   - Firewall для портов TURN/STUN, NATS и SMTP.
   - Ограничить доступ к TURN-cred-api по IP или CORS.

4. **Мониторинг:**
   - Следить за логами и доступом к NATS и TURN для безопасности.

5. **Обновления:**
   - Регулярно обновлять Docker образы и зависимости Node.js.

---

## Лицензия

MIT License