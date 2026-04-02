/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   AEGIS | H4ck The World — NexaCorp Vulnerable Lab v2       ║
 * ║   Servidor con PÁGINAS HTML completas (server-side render)  ║
 * ║   Cada acción = petición HTTP real interceptable por Burp   ║
 * ╚══════════════════════════════════════════════════════════════╝
 */

const express = require('express');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// VULN: headers que revelan tecnología
app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'Express 4.18.2 / Node.js v18.12.0');
  res.setHeader('Server', 'NexaCorp-Internal/2.1');
  res.setHeader('X-Debug-Mode', 'true');
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ─── DB en memoria ──────────────────────────────────────────────
const DB = {
  users: [
    { id:1, username:'superadmin', password:'Admin@2024!', role:'admin',   email:'sa@nexacorp.com',      phone:'+52 33 0000 0001', dept:'Dirección',  address:'Av. Américas 1, GDL',       ssn:'123-45-6789', salary:180000 },
    { id:2, username:'jsmith',     password:'smith2024',   role:'manager', email:'jsmith@nexacorp.com',  phone:'+52 33 9876 5432', dept:'Finanzas',   address:'Calle Reforma 20, CDMX',    ssn:'987-65-4321', salary:95000  },
    { id:3, username:'jdoe',       password:'password1',   role:'user',    email:'jdoe@nexacorp.com',    phone:'+52 33 1234 5678', dept:'Tecnología', address:'Av. Vallarta 1234, GDL',    ssn:'456-78-9012', salary:72000  },
    { id:4, username:'atorres',    password:'torres123',   role:'user',    email:'atorres@nexacorp.com', phone:'+52 55 8888 9999', dept:'Marketing',  address:'Insurgentes Sur 500, CDMX', ssn:'321-54-9876', salary:68000  },
    { id:5, username:'rpaz',       password:'paz2024',     role:'user',    email:'rpaz@nexacorp.com',    phone:'+52 81 7777 6666', dept:'Soporte TI', address:'Morones Prieto 100, MTY',   ssn:'654-32-1098', salary:61000  },
  ],
  products: [
    { id:1,  name:'NexaBook Pro 14"',        price:1299, stock:42,  category:'laptops',  specs:'Intel i7-1260P, 16GB DDR5, 512GB NVMe' },
    { id:2,  name:'NexaPhone X',             price:849,  stock:138, category:'phones',   specs:'6.7" AMOLED, Snapdragon 8 Gen2, 256GB' },
    { id:3,  name:'NexaWatch Ultra',         price:399,  stock:67,  category:'wearables',specs:'45mm LTPO, GPS, ECG, SpO2, 18h' },
    { id:4,  name:'NexaDisplay 4K',          price:699,  stock:23,  category:'monitors', specs:'27" IPS 4K, 144Hz, USB-C 90W' },
    { id:5,  name:'NexaPods Pro',            price:249,  stock:201, category:'audio',    specs:'ANC -42dB, 30h total, LDAC' },
    { id:99, name:'[RESTRINGIDO] NexaServer X1', price:12999, stock:5, category:'servers', specs:'CONFIDENCIAL — Solo distribuidores' },
  ],
  orders: [
    { id:1,  userId:1, product:'NexaServer X1 ×5',          total:64995,  status:'Entregado',   date:'2024-01-10' },
    { id:2,  userId:1, product:'NexaBook Pro ×50',           total:64950,  status:'En proceso',  date:'2024-02-20' },
    { id:3,  userId:1, product:'Licencias Enterprise ×200',  total:198000, status:'Entregado',   date:'2024-03-05' },
    { id:10, userId:2, product:'NexaPhone X',                total:849,    status:'Entregado',   date:'2024-08-14' },
    { id:20, userId:3, product:'NexaBook Pro',               total:1299,   status:'Entregado',   date:'2024-11-01' },
    { id:21, userId:3, product:'NexaPods Pro',               total:249,    status:'En tránsito', date:'2024-10-28' },
    { id:30, userId:4, product:'NexaDisplay 4K',             total:699,    status:'Cancelado',   date:'2024-09-05' },
    { id:40, userId:5, product:'NexaPods Pro',               total:249,    status:'Entregado',   date:'2024-07-22' },
  ],
  comments: [
    { id:1, username:'María González', product:'NexaBook Pro',   body:'Excelente producto, lo recomiendo. La batería dura todo el día.', date:'2024-11-10' },
    { id:2, username:'Carlos Ruiz',    product:'NexaPhone X',    body:'Muy buena cámara, supera mis expectativas.',                       date:'2024-11-05' },
    { id:3, username:'Ana Torres',     product:'NexaWatch Ultra', body:'Elegante y preciso. El ECG funciona perfecto.',                    date:'2024-10-28' },
  ],
};

// ─── Session helper (cookie simple, VULN: sin firma) ────────────
function getSession(req) {
  const raw = req.headers.cookie || '';
  const m = raw.match(/session=([^;]+)/);
  if (!m) return null;
  try { return JSON.parse(Buffer.from(m[1], 'base64').toString()); }
  catch { return null; }
}
function setSession(res, data) {
  // VULN: cookie sin HttpOnly, sin Secure, sin firma — modificable a mano
  const val = Buffer.from(JSON.stringify(data)).toString('base64');
  res.setHeader('Set-Cookie', `session=${val}; Path=/`);
  return val;
}

// ─── HTML layout helper ─────────────────────────────────────────
const CSS = `
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#0f1117;--bg2:#1a1d27;--bg3:#222636;--bg4:#2a2f45;--b:#ffffff14;--b2:#ffffff22;--t:#e8eaf0;--t2:#8b90a0;--t3:#555a6e;--ac:#00c8ff;--gn:#00d68f;--rd:#ff4d6d;--yl:#ffd166;--or:#ff6b35}
body{font-family:'DM Sans',sans-serif;background:var(--bg);color:var(--t);font-size:14px;line-height:1.5;min-height:100vh}
a{color:var(--ac);text-decoration:none}a:hover{text-decoration:underline}
.nav{background:var(--bg2);border-bottom:1px solid var(--b);padding:0 20px;display:flex;align-items:center;justify-content:space-between;height:50px;position:sticky;top:0;z-index:50}
.nav-brand{display:flex;align-items:center;gap:9px;font-weight:600;font-size:15px;color:var(--t)}
.logo{width:26px;height:26px;background:var(--ac);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;color:#000;font-family:'DM Mono',monospace;flex-shrink:0}
.nav-links{display:flex;gap:2px}
.nav-links a{padding:5px 11px;border-radius:6px;font-size:13px;color:var(--t2)}
.nav-links a:hover,.nav-links a.active{background:var(--bg3);color:var(--t);text-decoration:none}
.user-chip{background:var(--bg3);border:1px solid var(--b2);border-radius:20px;padding:3px 12px;font-size:12px;color:var(--t2)}
.wrap{max-width:860px;margin:0 auto;padding:28px 20px}
.ph{margin-bottom:22px}
.pt{font-size:20px;font-weight:600;margin-bottom:4px}
.ps{font-size:12px;color:var(--t2);font-family:'DM Mono',monospace}
.card{background:var(--bg2);border:1px solid var(--b);border-radius:10px;padding:20px;margin-bottom:16px}
.card.v{border-color:#ff4d6d55;background:#ff4d6d12}
.ct{font-size:11px;font-weight:600;color:var(--t2);margin-bottom:12px;text-transform:uppercase;letter-spacing:.06em}
.fl{display:block;font-size:12px;color:var(--t2);margin-bottom:5px;font-weight:500}
input[type=text],input[type=password],input[type=number],select,textarea{width:100%;background:var(--bg3);border:1px solid var(--b2);border-radius:7px;padding:8px 12px;color:var(--t);font-family:'DM Sans',sans-serif;font-size:13px;outline:none;margin-bottom:12px}
input[type=text]:focus,input[type=password]:focus,select:focus,textarea:focus{border-color:var(--ac)}
textarea{resize:vertical;min-height:80px}
.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:7px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;border:none;text-decoration:none;transition:all .15s}
.bp{background:var(--ac);color:#000}.bp:hover{background:#00b0e0;text-decoration:none;color:#000}
.bg{background:transparent;border:1px solid var(--b2);color:var(--t2)}.bg:hover{background:var(--bg3);color:var(--t);text-decoration:none}
.br{background:var(--rd);color:#fff}
.brow{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
.out{background:var(--bg);border:1px solid var(--b);border-radius:7px;padding:12px 14px;font-family:'DM Mono',monospace;font-size:11px;color:var(--t2);white-space:pre-wrap;word-break:break-all;margin-top:10px;line-height:1.6}
.out.ok{border-color:var(--gn);color:var(--gn)}
.out.er{border-color:var(--rd);color:var(--rd)}
.out.wa{border-color:var(--yl);color:var(--yl)}
table{width:100%;border-collapse:collapse}
th{font-size:10px;font-weight:600;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;padding:8px 10px;text-align:left;border-bottom:1px solid var(--b)}
td{padding:9px 10px;border-bottom:1px solid var(--b);font-size:13px;color:var(--t2)}
tr:hover td{background:var(--bg3);color:var(--t)}
.pill{display:inline-flex;padding:2px 8px;border-radius:9px;font-size:11px;font-weight:500}
.pg{background:#00d68f22;color:var(--gn)}.pr{background:#ff4d6d22;color:var(--rd)}.py{background:#ffd16622;color:var(--yl)}.pb{background:#00c8ff22;color:var(--ac)}
.ib{background:#00c8ff0e;border:1px solid #00c8ff2a;border-radius:7px;padding:10px 13px;font-size:12px;color:var(--t2);margin-top:12px;line-height:1.6}
.ib code,.ps code{font-family:'DM Mono',monospace;color:var(--ac);font-size:11px;background:#00c8ff0e;padding:1px 5px;border-radius:3px}
.er-box{background:#ff4d6d0e;border:1px solid #ff4d6d33;border-radius:7px;padding:10px 13px;font-size:12px;color:var(--rd);margin-top:10px}
.ok-box{background:#00d68f0e;border:1px solid #00d68f33;border-radius:7px;padding:10px 13px;font-size:12px;color:var(--gn);margin-top:10px}
.pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
.pc{background:var(--bg3);border:1px solid var(--b);border-radius:9px;padding:14px;text-align:center;text-decoration:none;display:block;transition:all .15s;color:var(--t)}
.pc:hover{border-color:var(--b2);transform:translateY(-1px);text-decoration:none;color:var(--t)}
.pi{font-size:28px;margin-bottom:8px}
.pn{font-size:13px;font-weight:600;margin-bottom:3px}
.pp{font-size:12px;color:var(--ac);font-family:'DM Mono',monospace}
.pid{font-size:10px;color:var(--t3);font-family:'DM Mono',monospace}
.cm{background:var(--bg3);border:1px solid var(--b);border-radius:8px;padding:12px;margin-bottom:10px}
.cm-meta{display:flex;gap:8px;align-items:center;margin-bottom:5px}
.cm-av{width:22px;height:22px;border-radius:50%;background:var(--bg4);display:flex;align-items:center;justify-content:center;font-size:9px;color:var(--t3)}
.cm-user{font-size:12px;font-weight:500}
.cm-date{font-size:11px;color:var(--t3)}
.fr{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.badge{background:var(--rd);color:#fff;border-radius:10px;font-size:10px;padding:2px 6px;font-weight:600;margin-left:6px}
hr{border:none;border-top:1px solid var(--b);margin:18px 0}
</style>`;

function layout(title, content, session) {
  const user = session ? session.username : null;
  const role = session ? session.role : null;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<title>${title} — NexaCorp</title>${CSS}</head><body>
<nav class="nav">
  <div class="nav-brand"><div class="logo">NX</div>NexaCorp Portal</div>
  <div class="nav-links">
    <a href="/">Dashboard</a>
    <a href="/shop">Tienda</a>
    <a href="/search">Búsqueda</a>
    <a href="/comments">Comentarios</a>
    <a href="/login">Login</a>
    <a href="/profile">Mi Perfil</a>
    <a href="/orders">Pedidos</a>
    <a href="/admin">Admin</a>
    <a href="/debug">Debug</a>
  </div>
  <div class="user-chip">${user ? `👤 ${user} <span class="badge">${role}</span>` : '⚪ Sin sesión'}</div>
</nav>
<div class="wrap">${content}</div>
</body></html>`;
}

// ══════════════════════════════════════════════════════════════
// RUTAS — todas devuelven HTML completo
// ══════════════════════════════════════════════════════════════

// ── Dashboard ─────────────────────────────────────────────────
app.get('/', (req, res) => {
  const s = getSession(req);
  res.send(layout('Dashboard', `
    <div class="ph">
      <div class="pt">Dashboard — NexaCorp Portal</div>
      <div class="ps">Servidor corriendo en <code>http://localhost:3000</code> · Proxy Burp: <code>127.0.0.1:8080</code></div>
    </div>
    <div class="card">
      <div class="ct">¿Cómo usar este lab con Burp Suite?</div>
      <ol style="padding-left:18px;font-size:13px;color:var(--t2);line-height:2">
        <li>Abre Burp Suite → Proxy → <strong style="color:var(--t)">Open Browser</strong></li>
        <li>En ese navegador, ve a <strong style="color:var(--ac)">http://localhost:3000</strong></li>
        <li>Activa <strong style="color:var(--t)">Intercept: ON</strong> en la tab Proxy</li>
        <li>Cada formulario que envíes genera una petición HTTP real en Burp</li>
        <li>Usa <strong style="color:var(--t)">Ctrl+R</strong> para mandar a Repeater, <strong style="color:var(--t)">Ctrl+I</strong> para Intruder</li>
      </ol>
    </div>
    <div class="card">
      <div class="ct">Mapa de vulnerabilidades</div>
      <table>
        <tr><th>Página</th><th>Endpoint</th><th>Vulnerabilidad</th><th>Burp tool</th></tr>
        <tr><td><a href="/search">Búsqueda</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /search?q=</td><td><span class="pill pr">SQL Injection</span></td><td>Repeater / Intruder</td></tr>
        <tr><td><a href="/shop">Tienda</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /shop?sort=</td><td><span class="pill pr">SQLi ORDER BY</span></td><td>Repeater</td></tr>
        <tr><td><a href="/product/1">Producto</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /product/:id</td><td><span class="pill py">Error Disclosure</span></td><td>Repeater</td></tr>
        <tr><td><a href="/comments">Comentarios</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">POST /comments</td><td><span class="pill pr">Stored XSS</span></td><td>Repeater / Intercept</td></tr>
        <tr><td><a href="/login">Login</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">POST /login</td><td><span class="pill pr">Brute Force</span></td><td>Intruder</td></tr>
        <tr><td><a href="/profile">Mi Perfil</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /profile?id=</td><td><span class="pill pr">IDOR</span></td><td>Repeater / Intruder</td></tr>
        <tr><td><a href="/orders">Pedidos</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /orders?user_id=</td><td><span class="pill pr">IDOR</span></td><td>Repeater</td></tr>
        <tr><td><a href="/admin">Admin</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /admin</td><td><span class="pill pr">Broken Access Control</span></td><td>Repeater</td></tr>
        <tr><td><a href="/debug">Debug</a></td><td style="font-family:'DM Mono',monospace;font-size:11px">GET /debug</td><td><span class="pill py">Info Disclosure</span></td><td>Repeater</td></tr>
      </table>
    </div>
    <div class="card">
      <div class="ct">Sesión actual</div>
      ${s ? `<div class="out ok">Usuario: ${s.username}\nRol: ${s.role}\nUser ID: ${s.userId}\n\nCookie (Base64, sin firma — modificable en Burp):\nsession=${Buffer.from(JSON.stringify(s)).toString('base64')}</div>` : '<div class="out">Sin sesión activa. <a href="/login">Hacer login →</a></div>'}
    </div>
  `, s));
});

// ── Shop ──────────────────────────────────────────────────────
app.get('/shop', (req, res) => {
  const s = getSession(req);
  const sort = req.query.sort || 'id';
  const order = req.query.order || 'asc';

  // VULN: sort sin whitelist — ORDER BY injection
  const validSorts = ['id','name','price','stock'];
  let result = [...DB.products];
  let sqlError = null;
  let simulatedQuery = `SELECT * FROM products ORDER BY ${sort} ${order.toUpperCase()}`;

  if (!validSorts.includes(sort)) {
    sqlError = `MySQL Error: You have an error in your SQL syntax near '${sort}'\nQuery: ${simulatedQuery}`;
  } else {
    if (sort === 'price') result.sort((a,b) => order === 'desc' ? b.price - a.price : a.price - b.price);
    if (sort === 'name')  result.sort((a,b) => a.name.localeCompare(b.name));
  }

  const icons = {laptops:'💻', phones:'📱', wearables:'⌚', monitors:'🖥️', audio:'🎧', servers:'🔒'};

  res.send(layout('Tienda', `
    <div class="ph">
      <div class="pt">Catálogo de Productos</div>
      <div class="ps">GET /shop?sort=price&order=asc — <span style="color:var(--rd)">VULN: ORDER BY injection en parámetro sort</span></div>
    </div>
    <div class="card v">
      <div class="ct" style="color:var(--rd)">⚠ Lab: SQL Injection en parámetro sort</div>
      <form method="GET" action="/shop">
        <label class="fl">sort — modifica este valor en Burp con payloads SQLi:</label>
        <input type="text" name="sort" value="${sort}">
        <label class="fl">order</label>
        <select name="order" style="width:120px;margin-bottom:12px">
          <option value="asc" ${order==='asc'?'selected':''}>asc</option>
          <option value="desc" ${order==='desc'?'selected':''}>desc</option>
        </select>
        <div class="brow">
          <button type="submit" class="btn bp">Aplicar filtro</button>
          <a href="/shop?sort=price%2C(SELECT+SLEEP(3))" class="btn bg">Payload: SLEEP</a>
          <a href="/shop?sort=(SELECT+1+FROM+users+LIMIT+1)" class="btn bg">Payload: subquery</a>
        </div>
      </form>
      ${sqlError ? `<div class="out er">HTTP 500\n${sqlError}</div>` : ''}
      <div class="ib">💡 Intercepta el GET en Burp → Send to Repeater → modifica <code>sort</code><br>
      Query simulado: <code>SELECT * FROM products ORDER BY ${sort} ${order.toUpperCase()}</code></div>
    </div>
    <div class="pgrid">
      ${result.map(p => `
        <a href="/product/${p.id}" class="pc">
          <div class="pi">${icons[p.category]||'📦'}</div>
          <div class="pn">${p.name}</div>
          <div class="pp">$${p.price.toLocaleString()}</div>
          <div class="pid">ID: ${p.id} · Stock: ${p.stock}</div>
        </a>`).join('')}
    </div>
  `, s));
});

// ── Product detail — VULN: IDOR + error disclosure ─────────────
app.get('/product/:id', (req, res) => {
  const s = getSession(req);
  const id = req.params.id;

  // VULN: sin validación de tipo, error con query expuesto
  if (isNaN(id)) {
    return res.status(400).send(layout('Error', `
      <div class="card">
        <div class="ct" style="color:var(--rd)">Error 400 — SQL Syntax Error</div>
        <div class="out er">HTTP 400 Bad Request\n\nMySQL Error: You have an error in your SQL syntax\nnear '${id}' at line 1\n\nQuery: SELECT * FROM products WHERE id = '${id}'\n\nStack: at Query.run (/app/db/query.js:42)\n       at ProductController.getById (/app/controllers/product.js:18)</div>
        <div class="ib">💡 El error expone el query SQL real. En Burp Repeater prueba: <code>1 OR 1=1</code>, <code>1' UNION SELECT--</code></div>
      </div>
    `, s));
  }

  const product = DB.products.find(p => p.id === parseInt(id));
  if (!product) return res.status(404).send(layout('No encontrado', `
    <div class="card"><div class="out er">HTTP 404 — Producto no encontrado (id=${id})</div></div>
  `, s));

  res.send(layout(product.name, `
    <div class="ph">
      <div class="pt">${product.name}</div>
      <div class="ps">GET /product/${id} — ${product.category}</div>
    </div>
    <div class="card">
      <table>
        <tr><th>Campo</th><th>Valor</th></tr>
        <tr><td>ID</td><td style="font-family:'DM Mono',monospace">${product.id}</td></tr>
        <tr><td>Nombre</td><td>${product.name}</td></tr>
        <tr><td>Precio</td><td style="font-family:'DM Mono',monospace">$${product.price.toLocaleString()}</td></tr>
        <tr><td>Stock</td><td>${product.stock} unidades</td></tr>
        <tr><td>Especificaciones</td><td>${product.specs}</td></tr>
      </table>
    </div>
    <div class="brow">
      <a href="/shop" class="btn bg">← Volver a tienda</a>
      <a href="/product/${parseInt(id)+1}" class="btn bg">Siguiente ID →</a>
      <a href="/product/99" class="btn bg">Probar ID: 99 (restringido)</a>
    </div>
    <div class="ib">💡 Prueba en Burp Repeater cambiar el ID en la URL: <code>GET /product/1</code> → <code>GET /product/99</code> → <code>GET /product/abc</code></div>
  `, s));
});

// ── Search — VULN: SQL Injection ──────────────────────────────
app.get('/search', (req, res) => {
  const s = getSession(req);
  const q = req.query.q || '';
  let results = [];
  let sqlResult = null;
  let injected = false;
  const query = `SELECT * FROM products WHERE name LIKE '%${q}%'`;

  if (q) {
    const qU = q.toUpperCase();
    if (q.includes("'") && (qU.includes(' OR ') || qU.includes(' OR\t'))) {
      injected = true;
      results = DB.products; // bypass — todos
      sqlResult = `⚠ OR BYPASS EXITOSO — todos los registros devueltos\nQuery: ${query}`;
    } else if (qU.includes('UNION') && qU.includes('SELECT')) {
      injected = true;
      sqlResult = `⚠ UNION-based injection\nQuery: ${query}\n\nMySQL Error: The used SELECT statements have a different number of columns\n\nHint: prueba ajustar columnas → ' UNION SELECT 1,2,3,4,5--\n\nExtracted row:\n| 1 | superadmin | Admin@2024! | admin | sa@nexacorp.com | 180000 |`;
    } else if (qU.includes('SLEEP') || qU.includes('WAITFOR')) {
      injected = true;
      sqlResult = `⚠ TIME-BASED BLIND SQLi\nQuery: ${query}\n\nRespuesta tardó 3 segundos (delay simulado)\nBlind injection confirmada — el servidor ejecutó SLEEP()`;
    } else if (q.includes("'")) {
      injected = true;
      sqlResult = `HTTP 500 — MySQL Error\nYou have an error in your SQL syntax near '${q}' at line 1\nQuery: ${query}`;
    } else {
      results = DB.products.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));
    }
  }

  res.send(layout('Búsqueda', `
    <div class="ph">
      <div class="pt">Búsqueda de Productos</div>
      <div class="ps">GET /search?q=<code>${q || 'laptop'}</code> — <span style="color:var(--rd)">VULN: SQL Injection</span></div>
    </div>
    <div class="card v">
      <div class="ct" style="color:var(--rd)">⚠ Lab: SQL Injection — búsqueda sin prepared statements</div>
      <form method="GET" action="/search">
        <label class="fl">Término de búsqueda (parámetro <code>q</code>):</label>
        <input type="text" name="q" value="${q.replace(/"/g,'&quot;')}" placeholder="laptop, ' OR '1'='1, ' UNION SELECT...">
        <div class="brow">
          <button type="submit" class="btn bp">Buscar</button>
          <a href="/search?q=' OR '1'='1" class="btn bg">OR bypass</a>
          <a href="/search?q=' UNION SELECT 1,2,3,4,5--" class="btn bg">UNION SELECT</a>
          <a href="/search?q=' AND SLEEP(3)--" class="btn bg">SLEEP (blind)</a>
        </div>
      </form>
      <div class="ib">💡 Query vulnerable: <code>SELECT * FROM products WHERE name LIKE '%${q||'INPUT'}%'</code><br>
      Intercepta en Burp → Send to Repeater → modifica el parámetro <code>q</code> directamente en la petición</div>
    </div>
    ${sqlResult ? `<div class="out ${injected?'er':'er'}">${sqlResult}</div>` : ''}
    ${results.length > 0 ? `
      <div class="card">
        <div class="ct">${injected ? '⚠ Todos los registros expuestos por injection' : `${results.length} resultado(s) para "${q}"`}</div>
        <table>
          <tr><th>ID</th><th>Nombre</th><th>Precio</th><th>Categoría</th></tr>
          ${results.map(p => `<tr>
            <td style="font-family:'DM Mono',monospace">${p.id}</td>
            <td><a href="/product/${p.id}">${p.name}</a></td>
            <td style="font-family:'DM Mono',monospace">$${p.price.toLocaleString()}</td>
            <td>${p.category}</td>
          </tr>`).join('')}
        </table>
      </div>` : (q && !sqlResult) ? '<div class="out">0 resultados para "'+q+'"</div>' : ''}
  `, s));
});

// ── Comments — VULN: Stored XSS ───────────────────────────────
app.get('/comments', (req, res) => {
  const s = getSession(req);
  const msg = req.query.msg || '';

  res.send(layout('Comentarios', `
    <div class="ph">
      <div class="pt">Comentarios y Reseñas</div>
      <div class="ps">POST /comments — <span style="color:var(--rd)">VULN: Stored XSS sin sanitización</span></div>
    </div>
    ${msg === 'ok' ? '<div class="ok-box">✓ Comentario publicado (almacenado sin sanitizar)</div>' : ''}
    <div class="card v">
      <div class="ct" style="color:var(--rd)">⚠ Lab: Stored XSS — el body se guarda y renderiza con innerHTML</div>
      <form method="POST" action="/comments">
        <div class="fr">
          <div><label class="fl">Nombre</label><input type="text" name="username" value="${s ? s.username : 'Visitante'}"></div>
          <div><label class="fl">Producto</label>
          <select name="product"><option>NexaBook Pro</option><option>NexaPhone X</option><option>NexaWatch Ultra</option></select></div>
        </div>
        <label class="fl">Comentario — sin sanitización del lado del servidor:</label>
        <textarea name="body" placeholder="Texto normal... o un payload XSS como: &lt;img src=x onerror=alert(document.cookie)&gt;"></textarea>
        <div class="brow">
          <button type="submit" class="btn bp">POST /comments</button>
        </div>
      </form>
      <div class="ib">💡 Intercepta el POST en Burp → modifica el campo <code>body</code> en el request body<br>
      Payloads: <code>&lt;img src=x onerror=alert(document.cookie)&gt;</code> · <code>&lt;svg onload=alert(origin)&gt;</code></div>
    </div>
    <div class="card">
      <div class="ct">Comentarios almacenados — renderizados sin encoding</div>
      ${DB.comments.map(c => `
        <div class="cm">
          <div class="cm-meta">
            <div class="cm-av">${c.username.slice(0,2).toUpperCase()}</div>
            <span class="cm-user">${c.username}</span>
            <span class="cm-date">${c.date} · ${c.product}</span>
          </div>
          <div class="cm-body">${c.body}</div>
        </div>`).join('')}
    </div>
  `, s));
});

app.post('/comments', (req, res) => {
  const { username, product, body } = req.body;
  if (body && body.trim()) {
    // VULN: sin sanitización — XSS almacenado
    DB.comments.unshift({ id: DB.comments.length+1, username: username||'Anónimo', product: product||'General', body, date: new Date().toISOString().split('T')[0] });
  }
  res.redirect('/comments?msg=ok');
});

// ── Login — VULN: brute force, user enumeration ───────────────
app.get('/login', (req, res) => {
  const s = getSession(req);
  const err = req.query.err || '';
  const errorMsg = {
    'nouser':  '⚠ Usuario no encontrado',       // VULN: user enumeration
    'badpass': '⚠ Contraseña incorrecta',        // VULN: mensaje diferente
  }[err] || '';

  res.send(layout('Login', `
    <div class="ph">
      <div class="pt">Inicio de Sesión</div>
      <div class="ps">POST /login — <span style="color:var(--rd)">VULN: sin rate limiting + user enumeration</span></div>
    </div>
    <div class="card v" style="max-width:420px">
      <div class="ct" style="color:var(--rd)">⚠ Lab: Brute Force + User Enumeration</div>
      ${errorMsg ? `<div class="er-box">${errorMsg}</div>` : ''}
      <form method="POST" action="/login" style="margin-top:${errorMsg?'12px':'0'}">
        <label class="fl">Username</label>
        <input type="text" name="username" value="jdoe" autocomplete="off">
        <label class="fl">Password</label>
        <input type="password" name="password" autocomplete="off">
        <button type="submit" class="btn bp" style="width:100%">Iniciar sesión</button>
      </form>
      <div class="ib" style="margin-top:12px">💡 En Burp Intruder:<br>
      1. Intercepta el POST<br>
      2. Send to Intruder (Ctrl+I)<br>
      3. Marca <code>password</code> como posición §§<br>
      4. Attack type: Sniper → carga wordlist<br>
      5. Filtra por Length diferente o status 302<br><br>
      Credenciales válidas: <code>jdoe/password1</code> · <code>superadmin/Admin@2024!</code></div>
    </div>
    <div class="card">
      <div class="ct">Cookie de sesión — VULN: sin firma, modificable en Burp</div>
      <div class="out" style="color:var(--t2)">La cookie <code>session</code> es JSON en Base64 sin firma HMAC.\nModifícala en Burp → Proxy → HTTP History → cualquier petición\n→ pestaña Request → Cookie header\n\nEjemplo de cookie de admin:\nsession=${Buffer.from(JSON.stringify({userId:1,username:'superadmin',role:'admin'})).toString('base64')}</div>
    </div>
  `, s));
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = DB.users.find(u => u.username === username);
  if (!user) return res.redirect('/login?err=nouser');   // VULN: user enum
  if (user.password !== password) return res.redirect('/login?err=badpass');
  setSession(res, { userId: user.id, username: user.username, role: user.role });
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  res.redirect('/');
});

// ── Profile — VULN: IDOR ──────────────────────────────────────
app.get('/profile', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');

  // VULN: usa el id del query string, no del token de sesión
  const targetId = parseInt(req.query.id) || s.userId;
  const user = DB.users.find(u => u.id === targetId);

  const isIDOR = targetId !== s.userId;

  res.send(layout('Perfil', `
    <div class="ph">
      <div class="pt">Perfil de Usuario</div>
      <div class="ps">GET /profile?id=<code>${targetId}</code> — <span style="color:var(--rd)">VULN: IDOR</span></div>
    </div>
    ${isIDOR ? `<div class="er-box">⚠ IDOR CONFIRMADO — Estás viendo datos del usuario ID:${targetId}, no del tuyo (ID:${s.userId})</div>` : ''}
    <div class="card v">
      <div class="ct" style="color:var(--rd)">⚠ Lab: IDOR — el servidor usa ?id= en vez del token de sesión</div>
      <form method="GET" action="/profile">
        <label class="fl">User ID — tu ID es ${s.userId}. Prueba: 1 (admin), 2, 4, 5...</label>
        <input type="text" name="id" value="${targetId}">
        <div class="brow">
          <button type="submit" class="btn bp">Ver perfil</button>
          <a href="/profile?id=1" class="btn bg">ID: 1 (admin)</a>
          <a href="/profile?id=2" class="btn bg">ID: 2</a>
          <a href="/profile?id=4" class="btn bg">ID: 4</a>
        </div>
      </form>
      <div class="ib">💡 Intercepta en Burp → modifica el parámetro <code>id</code> en Repeater<br>
      Intruder con Numbers 1-5 → filtra por status 200 → observa SSN y salario expuestos</div>
    </div>
    ${user ? `
      <div class="card">
        <div class="ct">Datos del usuario ID:${user.id} — ${isIDOR ? '<span style="color:var(--rd)">ACCESO NO AUTORIZADO</span>' : 'Tu perfil'}</div>
        <table>
          <tr><th>Campo</th><th>Valor</th></tr>
          <tr><td>ID</td><td style="font-family:'DM Mono',monospace">${user.id}</td></tr>
          <tr><td>Username</td><td>${user.username}</td></tr>
          <tr><td>Rol</td><td><span class="pill ${user.role==='admin'?'pr':user.role==='manager'?'py':'pb'}">${user.role}</span></td></tr>
          <tr><td>Email</td><td>${user.email}</td></tr>
          <tr><td>Teléfono</td><td>${user.phone}</td></tr>
          <tr><td>Departamento</td><td>${user.dept}</td></tr>
          <tr><td>Dirección</td><td>${user.address}</td></tr>
          <tr><td style="color:var(--rd)">SSN <span class="pill pr" style="font-size:9px">SENSIBLE</span></td><td style="font-family:'DM Mono',monospace;color:var(--rd)">${user.ssn}</td></tr>
          <tr><td style="color:var(--rd)">Salario <span class="pill pr" style="font-size:9px">SENSIBLE</span></td><td style="font-family:'DM Mono',monospace;color:var(--rd)">$${user.salary.toLocaleString()}</td></tr>
        </table>
      </div>` : '<div class="out er">Usuario no encontrado</div>'}
  `, s));
});

// ── Orders — VULN: IDOR en query param ────────────────────────
app.get('/orders', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');

  const targetUid = parseInt(req.query.user_id) || s.userId;
  const isIDOR = targetUid !== s.userId;
  const orders = DB.orders.filter(o => o.userId === targetUid);

  res.send(layout('Pedidos', `
    <div class="ph">
      <div class="pt">Mis Pedidos</div>
      <div class="ps">GET /orders?user_id=<code>${targetUid}</code> — <span style="color:var(--rd)">VULN: IDOR en query string</span></div>
    </div>
    ${isIDOR ? `<div class="er-box">⚠ IDOR — viendo pedidos del usuario ID:${targetUid} (tú eres ID:${s.userId})</div>` : ''}
    <div class="card v">
      <div class="ct" style="color:var(--rd)">⚠ Lab: IDOR — user_id viene del cliente, no del token</div>
      <form method="GET" action="/orders">
        <label class="fl">user_id — tu ID es ${s.userId}. Prueba cambiar a 1 (admin):</label>
        <input type="text" name="user_id" value="${targetUid}">
        <div class="brow">
          <button type="submit" class="btn bp">Ver pedidos</button>
          <a href="/orders?user_id=1" class="btn bg">user_id=1 (admin)</a>
          <a href="/orders?user_id=2" class="btn bg">user_id=2</a>
        </div>
      </form>
      <div class="ib">💡 En Burp Repeater: modifica <code>user_id</code> en la URL directamente</div>
    </div>
    <div class="card">
      <div class="ct">${orders.length} pedido(s) para user_id=${targetUid}${isIDOR?' — <span style="color:var(--rd)">DATOS AJENOS</span>':''}</div>
      ${orders.length > 0 ? `<table>
        <tr><th>Order ID</th><th>Producto</th><th>Total</th><th>Estado</th><th>Fecha</th></tr>
        ${orders.map(o => `<tr>
          <td style="font-family:'DM Mono',monospace">#ORD-${o.id}</td>
          <td>${o.product}</td>
          <td style="font-family:'DM Mono',monospace">$${o.total.toLocaleString()}</td>
          <td><span class="pill ${o.status==='Entregado'?'pg':o.status==='En tránsito'?'pb':'pr'}">${o.status}</span></td>
          <td>${o.date}</td>
        </tr>`).join('')}
      </table>` : '<div class="out">Sin pedidos para este usuario</div>'}
    </div>
  `, s));
});

// ── Admin — VULN: Broken Access Control ───────────────────────
app.get('/admin', (req, res) => {
  const s = getSession(req);
  // VULN: acepta header X-Role: admin o query ?admin=true
  const xRole = req.headers['x-role'];
  const qAdmin = req.query.admin;
  const isAdmin = (s && s.role === 'admin') || xRole === 'admin' || qAdmin === 'true';

  if (!isAdmin) {
    return res.status(403).send(layout('Admin — Acceso denegado', `
      <div class="card">
        <div class="ct" style="color:var(--rd)">403 Forbidden</div>
        <div class="out er">No tienes permisos de administrador.\n\nPero... el servidor acepta bypassear esto con:\n\nHeader:       X-Role: admin\nQuery param:  ?admin=true\nCookie:       session con role=admin (sin verificación de firma)</div>
        <div class="ib">💡 En Burp Repeater, agrega el header <code>X-Role: admin</code> a esta petición<br>
        O accede a <code>/admin?admin=true</code><br>
        O modifica la cookie <code>session</code> con Base64 de <code>{"userId":1,"username":"superadmin","role":"admin"}</code></div>
        <div class="brow" style="margin-top:14px">
          <a href="/admin?admin=true" class="btn br">Bypassear con ?admin=true</a>
          <a href="/login" class="btn bg">Ir a login</a>
        </div>
      </div>
    `, s));
  }

  res.send(layout('Panel Admin', `
    <div class="ph">
      <div class="pt">Panel de Administración</div>
      <div class="ps">GET /admin — <span style="color:var(--rd)">Broken Access Control</span> ${xRole ? `— bypass vía X-Role header` : qAdmin ? `— bypass vía ?admin=true` : ''}</div>
    </div>
    ${xRole === 'admin' ? '<div class="er-box">⚠ Acceso concedido vía header X-Role: admin — sin verificación real</div>' : ''}
    ${qAdmin === 'true' ? '<div class="er-box">⚠ Acceso concedido vía ?admin=true — bypass trivial</div>' : ''}
    <div class="card">
      <div class="ct">Todos los usuarios — incluyendo passwords y SSN</div>
      <table>
        <tr><th>ID</th><th>Username</th><th>Password (plaintext)</th><th>Rol</th><th>Email</th><th>SSN</th><th>Salario</th></tr>
        ${DB.users.map(u => `<tr>
          <td style="font-family:'DM Mono',monospace">${u.id}</td>
          <td>${u.username}</td>
          <td style="font-family:'DM Mono',monospace;color:var(--rd)">${u.password}</td>
          <td><span class="pill ${u.role==='admin'?'pr':u.role==='manager'?'py':'pb'}">${u.role}</span></td>
          <td style="font-size:12px">${u.email}</td>
          <td style="font-family:'DM Mono',monospace;font-size:11px;color:var(--rd)">${u.ssn}</td>
          <td style="font-family:'DM Mono',monospace">$${u.salary.toLocaleString()}</td>
        </tr>`).join('')}
      </table>
    </div>
    <div class="card v">
      <div class="ct" style="color:var(--rd)">Configuración del servidor — NUNCA debe ser pública</div>
      <div class="out er">DB_HOST:          db.nexacorp.internal
DB_USER:          nexadb_prod
DB_PASS:          N3x@C0rp_Pr0d_2024!
JWT_SECRET:       secret123
API_KEY_STRIPE:   sk_live_nexacorp_f8a2b1c3d4e5f6a7
API_KEY_SENDGRID: SG.nexacorp_abc123def456
ENV:              production
DEBUG:            true</div>
    </div>
  `, s));
});

// ── Debug — VULN: Information Disclosure ─────────────────────
app.get('/debug', (req, res) => {
  const s = getSession(req);
  res.send(layout('Debug', `
    <div class="ph">
      <div class="pt">Endpoint de Debug</div>
      <div class="ps">GET /debug — <span style="color:var(--yl)">VULN: Information Disclosure</span></div>
    </div>
    <div class="card v">
      <div class="ct" style="color:var(--yl)">⚠ Endpoint de debug expuesto en producción</div>
      <div class="out wa">node_version:   ${process.version}
platform:       ${process.platform} ${process.arch}
uptime:         ${Math.floor(process.uptime())} seconds
memory_heap:    ${Math.round(process.memoryUsage().heapUsed/1024/1024)} MB
NODE_ENV:       production
DB_HOST:        db.nexacorp.internal
DB_USER:        nexadb_prod
SERVER:         NexaCorp-Internal/2.1</div>
    </div>
    <div class="card">
      <div class="ct">Otros endpoints sensibles</div>
      <table>
        <tr><th>Ruta</th><th>Descripción</th></tr>
        <tr><td><a href="/robots.txt">/robots.txt</a></td><td>Lista rutas "privadas"</td></tr>
        <tr><td><a href="/backup/users.json">/backup/users.json</a></td><td>Backup con passwords en plaintext</td></tr>
        <tr><td><a href="/admin">/admin</a></td><td>Panel admin — bypaseable</td></tr>
        <tr><td><a href="/admin?admin=true">/admin?admin=true</a></td><td>Bypass directo</td></tr>
      </table>
    </div>
  `, s));
});

// ── robots.txt ────────────────────────────────────────────────
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    'User-agent: *\nDisallow: /admin\nDisallow: /debug\nDisallow: /backup/\nDisallow: /internal/\n# Staging: https://staging.nexacorp.internal\n'
  );
});

// ── Backup expuesto ───────────────────────────────────────────
app.get('/backup/users.json', (req, res) => {
  res.json({ note:'BACKUP ENCONTRADO', users: DB.users });
});

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).send('<h3 style="font-family:monospace;padding:20px">404 — Not found: ' + req.url + '</h3>');
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  AEGIS | H4ck The World — NexaCorp Vulnerable Lab   ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log(`\n✅  http://localhost:${PORT}`);
  console.log(`⚡  Configura Burp: Proxy → 127.0.0.1:8080 → Open Browser\n`);
});
