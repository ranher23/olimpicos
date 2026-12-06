# 🏅 Olímpicos — Plataforma Gamificada de Entrenamiento para Olimpiadas

**Olímpicos** es una aplicación web full-stack estilo Duolingo para que estudiantes de **3° a 8° grado** entrenen para olimpiadas académicas (Matemáticas ES/EN, 7 Laboratorios Interactivos, Deletreo / Spelling Bee ES/EN, y módulos extensibles como Química y Robótica).

## Despliegue en la Nube (1 clic en Render)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/ranher23/olimpicos)

1. Haz clic en el botón **Deploy to Render** (o entra a `https://render.com` → **New +** → **Blueprint** → selecciona `ranher23/olimpicos`).
2. Haz clic en **Apply** y espera ~3 minutos mientras se construye el contenedor Docker.
3. Abre la URL pública `https://olimpicos-app.onrender.com` desde cualquier celular, tablet o PC.

## Cómo ejecutarlo en tu red Wi-Fi local (PC + Celulares + Tablets)

### Requisitos previos
- Tener **Node.js 20 o 22 LTS** instalado en tu computadora ([https://nodejs.org](https://nodejs.org)).

### Opción rápida en Windows (1 clic)
1. Descomprime la carpeta `olimpicos`.
2. Haz doble clic en **`iniciar-olimpicos.bat`**.
3. Si aparece el aviso del **Firewall de Windows Defender**, marca **Redes privadas** y haz clic en **Permitir acceso** (esto permite que otros dispositivos del mismo Wi-Fi se conecten).
4. En la consola verás una dirección como:
   ```
   📱 En celulares / tablets del mismo Wi-Fi:
      → http://192.168.1.45:5173
   ```
5. Abre esa dirección en el navegador de cualquier celular, tablet o computadora conectada al **mismo Wi-Fi**.

### Opción desde terminal (Windows / Mac / Linux)
```bash
npm run install:all
npm run seed
npm run dev
```

*(En Mac/Linux también puedes ejecutar `chmod +x iniciar-olimpicos.sh && ./iniciar-olimpicos.sh`.)*

---

## Cuentas Demo Precargadas (clave: `olimpicos123`)

| Rol | Correo | Detalle |
| :--- | :--- | :--- |
| **Administrador** | `admin@olimpicos.edu` | Gestión de usuarios, roles y módulos |
| **Profesor** | `profe@olimpicos.edu` | Aula activa `OLIM-2026`, misiones y editor bilingüe |
| **Estudiante (4°)** | `sofia@olimpicos.edu` | Nivel Ecolier |
| **Estudiante (6°)** | `mateo@olimpicos.edu` | Nivel Benjamin |
| **Estudiante (8°)** | `valentina@olimpicos.edu` | Nivel Cadet |

## Pruebas y Compilación
```bash
npm test
npm run build
```
