# NexaCorp Vulnerable Lab
## AEGIS | H4ck The World — Práctica con Burp Suite

> ⚠️ **SOLO para uso educativo en laboratorio. NUNCA desplegar en producción.**

---

## Requisitos

- Node.js 16+ instalado ([nodejs.org](https://nodejs.org))
- Burp Suite Community o Professional ([portswigger.net](https://portswigger.net/burp))

---

## Instalación y arranque

```bash
# 1. Entrar a la carpeta
cd nexacorp-lab

# 2. Instalar dependencias (solo la primera vez)
npm install

# 3. Iniciar el servidor
npm start

# El servidor arranca en: http://localhost:3000
```

---

## Configurar Burp Suite

```
1. Abrir Burp Suite
2. Proxy → Proxy settings → Proxy listeners
   Puerto: 8080  /  Bind to: 127.0.0.1
3. Abrir el navegador de Burp: Proxy → Open Browser
4. En ese navegador, ir a: http://localhost:3000
5. Activar Intercept: ON en la tab Proxy
```

Ahora cada click en la app genera una petición HTTP real que Burp intercepta.

---

## Vulnerabilidades plantadas

| # | Tipo | Endpoint | Severidad |
|---|------|----------|-----------|
| 1 | SQL Injection (OR bypass, UNION, time-based) | `GET /api/search?q=` | Critical |
| 2 | SQL Injection (ORDER BY injection) | `GET /api/products?sort=` | High |
| 3 | Stored XSS | `POST /api/comments` | High |
| 4 | IDOR + datos sensibles (SSN, salario) | `GET /api/users/:id/profile` | Critical |
| 5 | IDOR en query param | `GET /api/orders?user_id=` | High |
| 6 | Broken Access Control | `GET /api/admin/*` | Critical |
| 7 | JWT sin verificación de firma | `POST /api/auth/login` | Critical |
| 8 | Mass Assignment | `PUT /api/users/:id` | High |
| 9 | Information Disclosure | `/api/debug`, `/api/admin/config`, `/backup/users.json`, `/robots.txt` | Medium/Critical |

---

## Credenciales de prueba

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| jdoe | password1 | user |
| superadmin | Admin@2024! | admin |
| jsmith | smith2024 | manager |

---

## Flujo recomendado para la clase

1. **Reconocimiento**: Usa Burp Spider/Crawl contra `http://localhost:3000`
2. **Revisión de `/robots.txt`**: Descubre rutas "privadas"
3. **Login**: Captura la petición POST y analiza el JWT con Decoder
4. **SQLi en búsqueda**: Envía a Repeater, prueba OR bypass y UNION SELECT
5. **IDOR en perfil**: Intruder con Numbers 1-10, observa SSN/salario
6. **Admin bypass**: Agrega `X-Role: admin` header en Repeater
7. **JWT manipulation**: Modifica role en Decoder, verifica bypass
