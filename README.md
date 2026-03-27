# SS301 Protocol Driver (Starter)

Initial empty scaffold for:
- `apps/web`: React + TypeScript (Vite)
- `apps/server`: Node.js + TypeScript

No meter protocol/business logic is implemented yet.

## Run

```bash
npm install
npm run dev
```

Web: `http://localhost:5173`  
Server: `http://localhost:3001`

## Server configuration

Server communication settings are stored in `apps/server/.env`.

If you run the app on another computer, update:

- `METER_COM_PORT` to the local adapter port, for example `COM3`, `COM5`, `COM8`

Quick steps on Windows:

1. Open Device Manager
2. Expand "Ports (COM & LPT)"
3. Find your USB-RS485 adapter COM number
4. Set the same value in `apps/server/.env`
