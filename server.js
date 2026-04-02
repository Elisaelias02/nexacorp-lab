const express = require('express');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Headers que revelan tecnologia (intencionalmente)
app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'Express 4.18.2');
  res.setHeader('Server', 'Apache/2.4.41 (Ubuntu)');
  res.setHeader('X-Debug-Mode', 'enabled');
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Proteccion de acceso al lab
const LAB_PASSWORD = process.env.LAB_PASSWORD;
if (LAB_PASSWORD) {
  app.use((req, res, next) => {
    if (req.path === '/lab-access') return next();
    const c = req.headers.cookie || '';
    const m = c.match(/lab_key=([^;]+)/);
    if (m && m[1] === Buffer.from(LAB_PASSWORD).toString('base64')) return next();
    res.status(401).send('<!DOCTYPE html><html><head><meta charset=UTF-8><title>NexaShop</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;background:#f5f5f5;display:flex;align-items:center;justify-content:center;min-height:100vh}.card{background:#fff;border-radius:8px;padding:40px;width:360px;box-shadow:0 2px 8px rgba(0,0,0,.1);text-align:center}h2{margin-bottom:8px;font-size:20px}p{color:#666;font-size:14px;margin-bottom:24px}input{width:100%;border:1px solid #ddd;border-radius:6px;padding:10px 12px;font-size:14px;outline:none;margin-bottom:12px}button{width:100%;background:#2563eb;color:#fff;border:none;border-radius:6px;padding:11px;font-size:14px;font-weight:500;cursor:pointer}</style></head><body><div class="card"><h2>NexaShop</h2><p>Acceso para empleados</p><form method=POST action=/lab-access><input type=hidden name=r value="' + req.url + '"><input type=password name=k placeholder="Contraseña corporativa" autofocus><button>Ingresar</button></form></div></body></html>');
  });
  app.post('/lab-access', (req, res) => {
    if (req.body.k === LAB_PASSWORD) {
      res.setHeader('Set-Cookie', 'lab_key=' + Buffer.from(LAB_PASSWORD).toString('base64') + '; Path=/; HttpOnly');
      res.redirect(req.body.r || '/');
    } else {
      res.redirect('/');
    }
  });
}

// Base de datos en memoria
const DB = {
  users: [
    { id:1, username:'admin',    password:'admin123',    role:'admin',   email:'admin@nexashop.com',    phone:'+52 33 1000 0001', address:'Av. Américas 1, GDL',        card:'4111-1111-1111-1111', cvv:'123' },
    { id:2, username:'maria.g',  password:'maria2024',   role:'user',    email:'mgonzalez@gmail.com',   phone:'+52 33 9876 5432', address:'Calle Reforma 20, CDMX',     card:'4532-7891-2345-6789', cvv:'456' },
    { id:3, username:'carlos.r', password:'carlos123',   role:'user',    email:'carlos.ruiz@outlook.com',phone:'+52 55 1234 5678',address:'Insurgentes Sur 500, CDMX',  card:'4916-3456-7890-1234', cvv:'789' },
    { id:4, username:'jdoe',     password:'password1',   role:'user',    email:'jdoe@empresa.com',      phone:'+52 81 8888 9999', address:'Av. Morones 100, MTY',       card:'4024-0071-2345-6789', cvv:'321' },
    { id:5, username:'ana.t',    password:'ana2024!',    role:'manager', email:'ana.torres@nexashop.com',phone:'+52 33 5555 6666',address:'Av. Vallarta 1234, GDL',     card:'4539-1488-0343-6467', cvv:'654' },
  ],
  products: [
    { id:1,  name:'MacBook Pro 14"',          price:32999, stock:15, category:'laptops',    description:'Chip M3 Pro, 18GB RAM, 512GB SSD, pantalla Liquid Retina XDR',    image:'💻', sku:'APL-MBP14-M3'  },
    { id:2,  name:'iPhone 15 Pro',            price:21999, stock:42, category:'phones',     description:'Titanio natural, chip A17 Pro, cámara 48MP, Dynamic Island',       image:'📱', sku:'APL-IP15P-128' },
    { id:3,  name:'Samsung Galaxy S24 Ultra', price:19999, stock:28, category:'phones',     description:'Snapdragon 8 Gen3, 12GB RAM, S Pen incluido, 200MP',              image:'📱', sku:'SAM-S24U-256'  },
    { id:4,  name:'Sony WH-1000XM5',          price:6999,  stock:67, category:'audio',      description:'Cancelación de ruido líder en la industria, 30h de batería',      image:'🎧', sku:'SNY-WH1000XM5' },
    { id:5,  name:'iPad Pro 12.9"',           price:18999, stock:23, category:'tablets',    description:'Chip M2, pantalla Liquid Retina XDR, compatible con Apple Pencil', image:'📲', sku:'APL-IPADP12-M2'},
    { id:6,  name:'Dell XPS 15',              price:28999, stock:11, category:'laptops',    description:'Intel i7-13700H, RTX 4060, 16GB DDR5, OLED 3.5K',                image:'💻', sku:'DEL-XPS15-2024' },
    { id:7,  name:'Apple Watch Series 9',     price:9999,  stock:89, category:'wearables',  description:'Chip S9, pantalla siempre activa, detección de caídas',            image:'⌚', sku:'APL-AWS9-45MM'  },
    { id:8,  name:'LG OLED 4K 65"',          price:24999, stock:8,  category:'tvs',        description:'OLED evo, 120Hz, Dolby Vision IQ, webOS 23, HDMI 2.1',           image:'📺', sku:'LG-OLED65C3-24' },
  ],
  orders: [
    { id:1001, userId:1, items:'MacBook Pro 14" x1', total:32999, status:'Entregado',    date:'2024-10-05', address:'Av. Américas 1, GDL'        },
    { id:1002, userId:2, items:'iPhone 15 Pro x1',   total:21999, status:'En camino',    date:'2024-11-20', address:'Calle Reforma 20, CDMX'     },
    { id:1003, userId:2, items:'Sony WH-1000XM5 x2', total:13998, status:'Entregado',    date:'2024-10-18', address:'Calle Reforma 20, CDMX'     },
    { id:1004, userId:3, items:'Samsung S24 Ultra x1',total:19999,status:'Procesando',   date:'2024-11-22', address:'Insurgentes Sur 500, CDMX'  },
    { id:1005, userId:4, items:'iPad Pro 12.9" x1',  total:18999, status:'Entregado',    date:'2024-09-30', address:'Av. Morones 100, MTY'       },
    { id:1006, userId:4, items:'Apple Watch S9 x1',  total:9999,  status:'Cancelado',    date:'2024-11-01', address:'Av. Morones 100, MTY'       },
    { id:1007, userId:5, items:'LG OLED 65" x1',     total:24999, status:'Entregado',    date:'2024-08-14', address:'Av. Vallarta 1234, GDL'     },
    { id:1008, userId:1, items:'iPhone 15 Pro x10',  total:219990,status:'En camino',    date:'2024-11-21', address:'Bodega Central, GDL'        },
  ],
  reviews: [
    { id:1, productId:1, userId:2, username:'maria.g',  rating:5, body:'Increíble rendimiento. La batería dura todo el día con trabajo pesado.',         date:'2024-10-20' },
    { id:2, productId:2, userId:3, username:'carlos.r', rating:4, body:'Excelente cámara, la mejor que he tenido. El precio es elevado pero vale.',      date:'2024-11-05' },
    { id:3, productId:4, userId:4, username:'jdoe',     rating:5, body:'La cancelación de ruido es impresionante. Perfectos para home office.',          date:'2024-09-15' },
    { id:4, productId:1, userId:4, username:'jdoe',     rating:4, body:'Muy buena laptop, aunque el precio duele un poco. El teclado es excelente.',     date:'2024-11-01' },
  ],
};

// Session helpers
function getSession(req) {
  const raw = req.headers.cookie || '';
  const m = raw.match(/nexashop_session=([^;]+)/);
  if (!m) return null;
  try { return JSON.parse(Buffer.from(decodeURIComponent(m[1]), 'base64').toString()); }
  catch { return null; }
}
function setSession(res, data) {
  const val = encodeURIComponent(Buffer.from(JSON.stringify(data)).toString('base64'));
  res.setHeader('Set-Cookie', `nexashop_session=${val}; Path=/`);
}

// CSS / Layout
const STYLE = `
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--blue:#2563eb;--blue-dark:#1d4ed8;--gray-50:#f9fafb;--gray-100:#f3f4f6;--gray-200:#e5e7eb;--gray-400:#9ca3af;--gray-600:#4b5563;--gray-800:#1f2937;--red:#ef4444;--green:#16a34a;--yellow:#ca8a04}
body{font-family:'Inter',system-ui,sans-serif;background:#f9fafb;color:#111827;font-size:14px;line-height:1.5}
a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}
.nav{background:#fff;border-bottom:1px solid var(--gray-200);padding:0 24px;height:56px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.nav-logo{font-size:18px;font-weight:700;color:#111;display:flex;align-items:center;gap:8px}
.nav-logo span{color:var(--blue)}
.nav-links{display:flex;align-items:center;gap:6px}
.nav-links a{padding:6px 12px;border-radius:6px;font-size:13px;color:var(--gray-600);font-weight:500}
.nav-links a:hover{background:var(--gray-100);color:#111;text-decoration:none}
.nav-right{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--gray-600)}
.nav-user{display:flex;align-items:center;gap:8px}
.avatar{width:28px;height:28px;border-radius:50%;background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600}
.wrap{max-width:1100px;margin:0 auto;padding:32px 24px}
.wrap-sm{max-width:720px;margin:0 auto;padding:32px 24px}
.grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
.card{background:#fff;border:1px solid var(--gray-200);border-radius:10px;overflow:hidden}
.card-body{padding:20px}
.card-sm{background:#fff;border:1px solid var(--gray-200);border-radius:8px;padding:16px}
.product-card{background:#fff;border:1px solid var(--gray-200);border-radius:10px;overflow:hidden;transition:box-shadow .15s,transform .15s;cursor:pointer}
.product-card:hover{box-shadow:0 4px 12px rgba(0,0,0,.1);transform:translateY(-2px)}
.product-img{background:linear-gradient(135deg,#f0f4ff,#e8f0fe);height:160px;display:flex;align-items:center;justify-content:center;font-size:52px}
.product-info{padding:14px}
.product-name{font-weight:600;font-size:14px;margin-bottom:4px;color:#111}
.product-desc{font-size:12px;color:var(--gray-400);margin-bottom:10px;line-height:1.4}
.product-price{font-size:17px;font-weight:700;color:var(--blue)}
.product-sku{font-size:11px;color:var(--gray-400);margin-top:3px}
label{display:block;font-size:13px;font-weight:500;color:var(--gray-800);margin-bottom:5px}
input[type=text],input[type=email],input[type=password],input[type=number],input[type=search],select,textarea{width:100%;border:1px solid var(--gray-200);border-radius:7px;padding:9px 12px;font-size:14px;font-family:inherit;outline:none;background:#fff;color:#111;transition:border .15s}
input:focus,select:focus,textarea:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(37,99,235,.1)}
textarea{resize:vertical;min-height:90px}
.fg{margin-bottom:16px}
.fg-row{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 18px;border-radius:7px;font-size:14px;font-weight:500;font-family:inherit;cursor:pointer;border:none;transition:all .15s;text-decoration:none}
.btn:hover{text-decoration:none}
.btn-primary{background:var(--blue);color:#fff}.btn-primary:hover{background:var(--blue-dark)}
.btn-secondary{background:#fff;border:1px solid var(--gray-200);color:var(--gray-800)}.btn-secondary:hover{background:var(--gray-50)}
.btn-danger{background:var(--red);color:#fff}
.btn-sm{padding:6px 12px;font-size:13px}
.btn-full{width:100%}
.badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:9px;font-size:11px;font-weight:500}
.badge-green{background:#dcfce7;color:var(--green)}
.badge-blue{background:#dbeafe;color:var(--blue)}
.badge-yellow{background:#fef9c3;color:var(--yellow)}
.badge-red{background:#fee2e2;color:var(--red)}
.badge-gray{background:var(--gray-100);color:var(--gray-600)}
.alert{padding:12px 16px;border-radius:8px;font-size:13px;margin-bottom:16px}
.alert-error{background:#fee2e2;border:1px solid #fecaca;color:#991b1b}
.alert-success{background:#dcfce7;border:1px solid #bbf7d0;color:#166534}
.alert-info{background:#dbeafe;border:1px solid #bfdbfe;color:#1e40af}
table{width:100%;border-collapse:collapse}
th{font-size:12px;font-weight:600;color:var(--gray-600);text-align:left;padding:10px 14px;border-bottom:2px solid var(--gray-200);text-transform:uppercase;letter-spacing:.04em}
td{padding:12px 14px;border-bottom:1px solid var(--gray-100);font-size:13px;color:var(--gray-800)}
tr:last-child td{border-bottom:none}
tr:hover td{background:var(--gray-50)}
.page-title{font-size:22px;font-weight:700;margin-bottom:4px}
.page-sub{font-size:14px;color:var(--gray-400);margin-bottom:24px}
.divider{border:none;border-top:1px solid var(--gray-200);margin:20px 0}
.star{color:#f59e0b}
.review{background:#fff;border:1px solid var(--gray-200);border-radius:8px;padding:16px;margin-bottom:12px}
.review-meta{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.review-user{font-weight:600;font-size:13px}
.review-date{font-size:12px;color:var(--gray-400)}
.search-bar{background:#fff;border:1px solid var(--gray-200);border-radius:8px;padding:6px 12px;display:flex;align-items:center;gap:8px;width:280px}
.search-bar input{border:none;outline:none;font-size:14px;width:100%;padding:0;background:transparent}
.sidebar{width:220px;flex-shrink:0}
.filter-group{margin-bottom:20px}
.filter-title{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--gray-600);margin-bottom:10px}
.filter-option{display:flex;align-items:center;gap:8px;padding:6px 0;font-size:13px;color:var(--gray-800);cursor:pointer}
.filter-option:hover{color:var(--blue)}
.filter-option.active{color:var(--blue);font-weight:500}
.breadcrumb{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--gray-400);margin-bottom:20px}
.breadcrumb a{color:var(--gray-400)}.breadcrumb a:hover{color:var(--blue);text-decoration:none}
.footer{background:#fff;border-top:1px solid var(--gray-200);padding:32px 24px;margin-top:60px}
.footer-inner{max-width:1100px;margin:0 auto;display:flex;justify-content:space-between;align-items:center}
.footer-logo{font-size:16px;font-weight:700}
.footer-logo span{color:var(--blue)}
.footer-links{display:flex;gap:20px;font-size:13px;color:var(--gray-400)}
.footer-copy{font-size:12px;color:var(--gray-400)}
@media(max-width:768px){.grid-3,.grid-4{grid-template-columns:1fr 1fr}.fg-row{grid-template-columns:1fr}}
</style>`;

function nav(session) {
  const user = session;
  return `<nav class="nav">
    <a href="/" class="nav-logo">Nexa<span>Shop</span></a>
    <div class="nav-links">
      <a href="/products">Productos</a>
      <a href="/products?category=laptops">Laptops</a>
      <a href="/products?category=phones">Teléfonos</a>
      <a href="/products?category=audio">Audio</a>
    </div>
    <div class="nav-right">
      <form method="GET" action="/products">
        <div class="search-bar">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input type="search" name="q" placeholder="Buscar productos...">
        </div>
      </form>
      ${user
        ? `<div class="nav-user"><div class="avatar">${user.username.slice(0,2).toUpperCase()}</div><span>${user.username}</span> · <a href="/account">Mi cuenta</a> · <a href="/logout">Salir</a></div>`
        : `<a href="/login" class="btn btn-secondary btn-sm">Iniciar sesión</a><a href="/register" class="btn btn-primary btn-sm">Registrarse</a>`}
    </div>
  </nav>`;
}

function footer() {
  return `<footer class="footer">
    <div class="footer-inner">
      <div class="footer-logo">Nexa<span>Shop</span></div>
      <div class="footer-links">
        <a href="#">Ayuda</a><a href="#">Devoluciones</a><a href="#">Términos</a><a href="#">Privacidad</a>
      </div>
      <div class="footer-copy">© 2024 NexaShop · Todos los derechos reservados</div>
    </div>
  </footer>`;
}

function page(title, body, session) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${title} — NexaShop</title>${STYLE}</head><body>${nav(session)}${body}${footer()}</body></html>`;
}

function statusBadge(status) {
  const map = { 'Entregado':'badge-green','En camino':'badge-blue','Procesando':'badge-yellow','Cancelado':'badge-red' };
  return `<span class="badge ${map[status]||'badge-gray'}">${status}</span>`;
}

// ══════════════════════════════════════════
// HOMEPAGE
// ══════════════════════════════════════════
app.get('/', (req, res) => {
  const s = getSession(req);
  const featured = DB.products.slice(0, 4);
  res.send(page('Inicio', `
    <div style="background:linear-gradient(135deg,#1e40af,#2563eb);color:#fff;padding:64px 24px;text-align:center">
      <div style="max-width:600px;margin:0 auto">
        <div style="font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;opacity:.8;margin-bottom:12px">Tecnología de vanguardia</div>
        <h1 style="font-size:42px;font-weight:700;margin-bottom:16px;line-height:1.2">La mejor tecnología,<br>al mejor precio</h1>
        <p style="font-size:16px;opacity:.85;margin-bottom:28px">Laptops, smartphones, audio y más. Envío gratis en compras mayores a $999.</p>
        <div style="display:flex;gap:12px;justify-content:center">
          <a href="/products" class="btn btn-primary" style="background:#fff;color:var(--blue);font-size:15px;padding:12px 28px">Ver catálogo</a>
          <a href="/products?category=phones" class="btn btn-secondary" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3);font-size:15px;padding:12px 28px">Teléfonos</a>
        </div>
      </div>
    </div>
    <div class="wrap">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
        <div>
          <h2 style="font-size:20px;font-weight:700">Productos destacados</h2>
          <p style="color:var(--gray-400);font-size:14px">Los más vendidos esta semana</p>
        </div>
        <a href="/products" class="btn btn-secondary btn-sm">Ver todos →</a>
      </div>
      <div class="grid-4">
        ${featured.map(p => `
          <a href="/product/${p.id}" style="text-decoration:none">
            <div class="product-card">
              <div class="product-img">${p.image}</div>
              <div class="product-info">
                <div class="product-name">${p.name}</div>
                <div class="product-desc">${p.description.substring(0,60)}...</div>
                <div class="product-price">$${p.price.toLocaleString()}</div>
              </div>
            </div>
          </a>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:32px">
        <div class="card-sm" style="display:flex;align-items:center;gap:14px">
          <div style="font-size:28px">🚚</div>
          <div><div style="font-weight:600;font-size:14px">Envío gratis</div><div style="font-size:12px;color:var(--gray-400)">En compras mayores a $999</div></div>
        </div>
        <div class="card-sm" style="display:flex;align-items:center;gap:14px">
          <div style="font-size:28px">🔄</div>
          <div><div style="font-weight:600;font-size:14px">30 días para devolver</div><div style="font-size:12px;color:var(--gray-400)">Sin preguntas</div></div>
        </div>
        <div class="card-sm" style="display:flex;align-items:center;gap:14px">
          <div style="font-size:28px">🔒</div>
          <div><div style="font-weight:600;font-size:14px">Pago seguro</div><div style="font-size:12px;color:var(--gray-400)">Encriptación SSL 256-bit</div></div>
        </div>
      </div>
    </div>
  `, s));
});

// ══════════════════════════════════════════
// PRODUCTS — VULN: SQL Injection en q y sort
// ══════════════════════════════════════════
app.get('/products', (req, res) => {
  const s = getSession(req);
  const { q, category, sort } = req.query;

  let results = [...DB.products];
  let sqlError = null;

  if (category) results = results.filter(p => p.category === category);

  // VULN: sort va directo a ORDER BY sin validacion
  if (sort) {
    const safe = ['price_asc','price_desc','name'];
    if (!safe.includes(sort)) {
      sqlError = `<!-- DEBUG: MySQL error in query: SELECT * FROM products WHERE category='${category||''}' ORDER BY ${sort} -->`;
    } else {
      if (sort === 'price_asc')  results.sort((a,b) => a.price - b.price);
      if (sort === 'price_desc') results.sort((a,b) => b.price - a.price);
      if (sort === 'name')       results.sort((a,b) => a.name.localeCompare(b.name));
    }
  }

  // VULN: q concatenado directamente en query SQL simulado
  if (q) {
    const qU = q.toUpperCase();
    if (q.includes("'") && (qU.includes(' OR ') || qU.includes(' OR\t'))) {
      // OR bypass — devuelve todos
      results = DB.products;
      sqlError = `<!-- DEBUG: SQL warning: unusual query pattern detected for input '${q}' -->`;
    } else if (qU.includes('UNION') && qU.includes('SELECT')) {
      return res.status(500).send(page('Error', `
        <div class="wrap-sm" style="padding-top:60px;text-align:center">
          <div style="font-size:48px;margin-bottom:16px">⚠️</div>
          <h2 style="margin-bottom:8px">Error del servidor</h2>
          <p style="color:var(--gray-400);margin-bottom:20px">Se produjo un error al procesar tu búsqueda.</p>
          <pre style="background:#f3f4f6;border-radius:8px;padding:16px;text-align:left;font-size:12px;overflow-x:auto;color:#374151">MySQL error: The used SELECT statements have a different number of columns
Query: SELECT id,name,price,stock,category,description,sku FROM products WHERE name LIKE '%${q}%'
Hint: UNION SELECT needs same column count (7 columns)</pre>
          <a href="/products" class="btn btn-primary" style="margin-top:20px">Volver al catálogo</a>
        </div>
      `, s));
    } else if (qU.includes('SLEEP') || qU.includes('WAITFOR')) {
      return new Promise(resolve => setTimeout(() => {
        resolve(res.send(page('Búsqueda', `
          <div class="wrap-sm" style="padding-top:60px;text-align:center">
            <p style="color:var(--gray-400)">Sin resultados para "${q}"</p>
            <a href="/products" class="btn btn-secondary btn-sm" style="margin-top:12px">← Volver</a>
          </div>
        `, s)));
      }, 3000));
    } else if (q.includes("'")) {
      return res.status(500).send(page('Error', `
        <div class="wrap-sm" style="padding-top:60px;text-align:center">
          <h2 style="margin-bottom:8px">Error inesperado</h2>
          <pre style="background:#f3f4f6;border-radius:8px;padding:16px;text-align:left;font-size:12px">You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${q}' at line 1</pre>
          <a href="/products" class="btn btn-primary" style="margin-top:20px">Volver</a>
        </div>
      `, s));
    } else {
      results = results.filter(p => p.name.toLowerCase().includes(q.toLowerCase()) || p.description.toLowerCase().includes(q.toLowerCase()));
    }
  }

  const categories = [...new Set(DB.products.map(p => p.category))];
  const catLabels = {laptops:'Laptops',phones:'Teléfonos',audio:'Audio',tablets:'Tablets',wearables:'Wearables',tvs:'Televisores'};

  res.send(page(q ? `Resultados: "${q}"` : 'Productos', `
    ${sqlError || ''}
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / <span>Productos${category ? ' / '+catLabels[category] : ''}</span></div>
      <div style="display:flex;gap:32px">
        <div class="sidebar">
          <div class="filter-group">
            <div class="filter-title">Categorías</div>
            <div class="filter-option ${!category?'active':''}"><a href="/products" style="color:inherit;text-decoration:none">Todos los productos</a></div>
            ${categories.map(c => `<div class="filter-option ${category===c?'active':''}"><a href="/products?category=${c}" style="color:inherit;text-decoration:none">${catLabels[c]||c}</a></div>`).join('')}
          </div>
          <div class="filter-group">
            <div class="filter-title">Ordenar por</div>
            <form method="GET" action="/products">
              ${category ? `<input type="hidden" name="category" value="${category}">` : ''}
              ${q ? `<input type="hidden" name="q" value="${q}">` : ''}
              <select name="sort" onchange="this.form.submit()" style="margin-bottom:0">
                <option value="">Relevancia</option>
                <option value="price_asc" ${sort==='price_asc'?'selected':''}>Precio: menor a mayor</option>
                <option value="price_desc" ${sort==='price_desc'?'selected':''}>Precio: mayor a menor</option>
                <option value="name" ${sort==='name'?'selected':''}>Nombre A-Z</option>
              </select>
            </form>
          </div>
        </div>
        <div style="flex:1">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
            <span style="font-size:14px;color:var(--gray-400)">${results.length} producto${results.length!==1?'s':''} encontrado${results.length!==1?'s':''}</span>
          </div>
          ${results.length === 0 ? `<div style="text-align:center;padding:60px 0;color:var(--gray-400)"><div style="font-size:40px;margin-bottom:12px">🔍</div><p>No encontramos resultados para "${q}"</p></div>` : `
          <div class="grid-3">
            ${results.map(p => `
              <a href="/product/${p.id}" style="text-decoration:none">
                <div class="product-card">
                  <div class="product-img">${p.image}</div>
                  <div class="product-info">
                    <div class="product-name">${p.name}</div>
                    <div class="product-desc">${p.description.substring(0,70)}...</div>
                    <div class="product-price">$${p.price.toLocaleString()}</div>
                    <div class="product-sku">${p.sku}</div>
                  </div>
                </div>
              </a>`).join('')}
          </div>`}
        </div>
      </div>
    </div>
  `, s));
});

// ══════════════════════════════════════════
// PRODUCT DETAIL — VULN: IDOR (IDs secuenciales)
// ══════════════════════════════════════════
app.get('/product/:id', (req, res) => {
  const s = getSession(req);
  const id = req.params.id;

  if (isNaN(id)) {
    return res.status(400).send(page('Error', `
      <div class="wrap-sm" style="padding-top:60px;text-align:center">
        <h2>Error al cargar el producto</h2>
        <pre style="background:#f3f4f6;border-radius:8px;padding:14px;text-align:left;font-size:11px;margin-top:16px">Error: You have an error in your SQL syntax near '${id}'
Query: SELECT * FROM products WHERE id='${id}'</pre>
        <a href="/products" class="btn btn-primary" style="margin-top:20px">Volver</a>
      </div>
    `, s));
  }

  const p = DB.products.find(x => x.id === parseInt(id));
  if (!p) return res.status(404).send(page('No encontrado', `
    <div class="wrap-sm" style="padding-top:60px;text-align:center">
      <div style="font-size:48px;margin-bottom:12px">😕</div>
      <h2>Producto no encontrado</h2>
      <p style="color:var(--gray-400);margin-top:8px">El producto con ID ${id} no existe.</p>
      <a href="/products" class="btn btn-primary" style="margin-top:20px">Ver catálogo</a>
    </div>
  `, s));

  const productReviews = DB.reviews.filter(r => r.productId === parseInt(id));

  res.send(page(p.name, `
    <div class="wrap">
      <div class="breadcrumb"><a href="/">Inicio</a> / <a href="/products">Productos</a> / <a href="/products?category=${p.category}">${p.category}</a> / <span>${p.name}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-bottom:40px">
        <div>
          <div style="background:linear-gradient(135deg,#f0f4ff,#e8f0fe);border-radius:12px;height:360px;display:flex;align-items:center;justify-content:center;font-size:100px">${p.image}</div>
        </div>
        <div>
          <div style="font-size:12px;color:var(--gray-400);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">${p.category} · ${p.sku}</div>
          <h1 style="font-size:26px;font-weight:700;margin-bottom:12px">${p.name}</h1>
          <div style="font-size:28px;font-weight:700;color:var(--blue);margin-bottom:16px">$${p.price.toLocaleString()} <span style="font-size:14px;color:var(--gray-400);font-weight:400">MXN</span></div>
          <p style="color:var(--gray-600);font-size:14px;line-height:1.6;margin-bottom:20px">${p.description}</p>
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:7px;padding:10px 14px;font-size:13px;color:var(--green);margin-bottom:20px">
            ✓ En stock — ${p.stock} unidades disponibles
          </div>
          ${s ? `
            <form method="POST" action="/cart/add">
              <input type="hidden" name="product_id" value="${p.id}">
              <input type="hidden" name="quantity" value="1">
              <button type="submit" class="btn btn-primary btn-full" style="font-size:15px;padding:12px">Agregar al carrito</button>
            </form>` : `
            <a href="/login" class="btn btn-primary btn-full" style="font-size:15px;padding:12px">Inicia sesión para comprar</a>`}
        </div>
      </div>
      <hr class="divider">
      <h2 style="font-size:18px;font-weight:600;margin-bottom:16px">Reseñas de clientes (${productReviews.length})</h2>
      ${productReviews.length > 0 ? productReviews.map(r => `
        <div class="review">
          <div class="review-meta">
            <div class="avatar" style="width:32px;height:32px;font-size:12px">${r.username.slice(0,2).toUpperCase()}</div>
            <div>
              <div class="review-user">${r.username}</div>
              <div class="review-date">${r.date}</div>
            </div>
            <div class="star" style="margin-left:auto">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
          </div>
          <p style="font-size:13px;color:var(--gray-600)">${r.body}</p>
        </div>`).join('') : '<p style="color:var(--gray-400);font-size:14px">Aún no hay reseñas.</p>'}
      ${s ? `
        <div class="card" style="margin-top:20px">
          <div class="card-body">
            <h3 style="font-size:15px;font-weight:600;margin-bottom:16px">Escribir una reseña</h3>
            <form method="POST" action="/product/${p.id}/review">
              <div class="fg">
                <label>Calificación</label>
                <select name="rating"><option value="5">★★★★★</option><option value="4">★★★★☆</option><option value="3">★★★☆☆</option><option value="2">★★☆☆☆</option><option value="1">★☆☆☆☆</option></select>
              </div>
              <div class="fg">
                <label>Tu reseña</label>
                <textarea name="body" placeholder="Comparte tu experiencia con este producto..."></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Publicar reseña</button>
            </form>
          </div>
        </div>` : ''}
    </div>
  `, s));
});

// POST review — VULN: Stored XSS, sin sanitizacion
app.post('/product/:id/review', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');
  const { rating, body } = req.body;
  if (body && body.trim()) {
    DB.reviews.push({
      id: DB.reviews.length + 1,
      productId: parseInt(req.params.id),
      userId: s.userId,
      username: s.username,
      rating: parseInt(rating) || 5,
      body, // VULN: sin sanitizacion → XSS almacenado
      date: new Date().toISOString().split('T')[0]
    });
  }
  res.redirect('/product/' + req.params.id);
});

// ══════════════════════════════════════════
// LOGIN — VULN: brute force, user enumeration
// ══════════════════════════════════════════
app.get('/login', (req, res) => {
  const s = getSession(req);
  if (s) return res.redirect('/account');
  const err = req.query.err;
  const msgs = { nouser:'No existe una cuenta con ese nombre de usuario.', badpass:'Contraseña incorrecta. ¿Olvidaste tu contraseña?' };
  res.send(page('Iniciar sesión', `
    <div class="wrap-sm" style="max-width:420px">
      <div style="text-align:center;margin-bottom:28px">
        <h1 style="font-size:24px;font-weight:700">Bienvenido de vuelta</h1>
        <p style="color:var(--gray-400);margin-top:6px">Inicia sesión para continuar</p>
      </div>
      ${err ? `<div class="alert alert-error">${msgs[err]||'Error al iniciar sesión.'}</div>` : ''}
      <div class="card">
        <div class="card-body">
          <form method="POST" action="/login">
            <div class="fg"><label>Usuario</label><input type="text" name="username" placeholder="tu_usuario" autofocus autocomplete="username"></div>
            <div class="fg"><label>Contraseña</label><input type="password" name="password" placeholder="••••••••" autocomplete="current-password"></div>
            <button type="submit" class="btn btn-primary btn-full" style="font-size:15px;padding:11px">Iniciar sesión</button>
          </form>
        </div>
      </div>
      <p style="text-align:center;margin-top:16px;font-size:13px;color:var(--gray-400)">¿No tienes cuenta? <a href="/register">Regístrate gratis</a></p>
    </div>
  `, null));
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = DB.users.find(u => u.username === username);
  if (!user) return res.redirect('/login?err=nouser');    // VULN: user enumeration
  if (user.password !== password) return res.redirect('/login?err=badpass');
  setSession(res, { userId: user.id, username: user.username, role: user.role });
  res.redirect('/account');
});

app.get('/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'nexashop_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  res.redirect('/');
});

// ══════════════════════════════════════════
// REGISTER
// ══════════════════════════════════════════
app.get('/register', (req, res) => {
  res.send(page('Crear cuenta', `
    <div class="wrap-sm" style="max-width:480px">
      <div style="text-align:center;margin-bottom:28px">
        <h1 style="font-size:24px;font-weight:700">Crear cuenta</h1>
        <p style="color:var(--gray-400);margin-top:6px">Únete a NexaShop y empieza a comprar</p>
      </div>
      <div class="card"><div class="card-body">
        <form method="POST" action="/register">
          <div class="fg-row">
            <div class="fg"><label>Nombre de usuario</label><input type="text" name="username" placeholder="tu_usuario" required></div>
            <div class="fg"><label>Email</label><input type="email" name="email" placeholder="tu@email.com" required></div>
          </div>
          <div class="fg"><label>Contraseña</label><input type="password" name="password" placeholder="Mínimo 8 caracteres" required></div>
          <div class="fg"><label>Dirección de envío</label><input type="text" name="address" placeholder="Calle, número, colonia, ciudad"></div>
          <button type="submit" class="btn btn-primary btn-full" style="font-size:15px;padding:11px">Crear cuenta</button>
        </form>
      </div></div>
      <p style="text-align:center;margin-top:16px;font-size:13px;color:var(--gray-400)">¿Ya tienes cuenta? <a href="/login">Inicia sesión</a></p>
    </div>
  `, null));
});

app.post('/register', (req, res) => {
  const { username, email, password, address } = req.body;
  const newUser = { id: DB.users.length + 1, username, password, role: 'user', email, phone: '', address: address || '', card: '', cvv: '' };
  DB.users.push(newUser);
  setSession(res, { userId: newUser.id, username: newUser.username, role: 'user' });
  res.redirect('/account');
});

// ══════════════════════════════════════════
// ACCOUNT — VULN: IDOR en ?id=
// ══════════════════════════════════════════
app.get('/account', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');

  // VULN: acepta ?id= del query string en lugar de usar siempre la sesion
  const targetId = req.query.id ? parseInt(req.query.id) : s.userId;
  const user = DB.users.find(u => u.id === targetId);
  if (!user) return res.redirect('/account');

  const userOrders = DB.orders.filter(o => o.userId === targetId);

  res.send(page('Mi cuenta', `
    <div class="wrap">
      <div style="display:flex;gap:32px">
        <div class="sidebar">
          <div style="background:#fff;border:1px solid var(--gray-200);border-radius:10px;padding:20px;margin-bottom:16px;text-align:center">
            <div class="avatar" style="width:56px;height:56px;font-size:20px;margin:0 auto 12px">${user.username.slice(0,2).toUpperCase()}</div>
            <div style="font-weight:600">${user.username}</div>
            <div style="font-size:12px;color:var(--gray-400);margin-top:2px">${user.role}</div>
          </div>
          <nav style="background:#fff;border:1px solid var(--gray-200);border-radius:10px;overflow:hidden">
            <a href="/account" style="display:block;padding:12px 16px;font-size:13px;color:var(--gray-800);border-bottom:1px solid var(--gray-100)">👤 Mi perfil</a>
            <a href="/orders" style="display:block;padding:12px 16px;font-size:13px;color:var(--gray-800);border-bottom:1px solid var(--gray-100)">📦 Mis pedidos</a>
            <a href="/account/edit" style="display:block;padding:12px 16px;font-size:13px;color:var(--gray-800);border-bottom:1px solid var(--gray-100)">✏️ Editar perfil</a>
            ${s.role === 'admin' || s.role === 'manager' ? `<a href="/dashboard" style="display:block;padding:12px 16px;font-size:13px;color:var(--blue)">⚙️ Panel de control</a>` : ''}
            <a href="/logout" style="display:block;padding:12px 16px;font-size:13px;color:var(--red)">Cerrar sesión</a>
          </nav>
        </div>
        <div style="flex:1">
          <h1 class="page-title">Mi perfil</h1>
          <p class="page-sub">Información personal y detalles de la cuenta</p>
          <div class="card" style="margin-bottom:16px">
            <div class="card-body">
              <h3 style="font-size:15px;font-weight:600;margin-bottom:16px">Datos personales</h3>
              <div class="fg-row">
                <div class="fg"><label>Usuario</label><input type="text" value="${user.username}" readonly style="background:var(--gray-50)"></div>
                <div class="fg"><label>Email</label><input type="text" value="${user.email}" readonly style="background:var(--gray-50)"></div>
              </div>
              <div class="fg-row">
                <div class="fg"><label>Teléfono</label><input type="text" value="${user.phone||'No registrado'}" readonly style="background:var(--gray-50)"></div>
                <div class="fg"><label>Rol</label><input type="text" value="${user.role}" readonly style="background:var(--gray-50)"></div>
              </div>
              <div class="fg"><label>Dirección de envío</label><input type="text" value="${user.address||'No registrada'}" readonly style="background:var(--gray-50)"></div>
            </div>
          </div>
          <div class="card">
            <div class="card-body">
              <h3 style="font-size:15px;font-weight:600;margin-bottom:16px">Pedidos recientes</h3>
              ${userOrders.length > 0 ? `<table>
                <tr><th>Orden</th><th>Productos</th><th>Total</th><th>Estado</th><th>Fecha</th></tr>
                ${userOrders.map(o => `<tr>
                  <td><a href="/orders/${o.id}">#${o.id}</a></td>
                  <td style="font-size:12px">${o.items}</td>
                  <td>$${o.total.toLocaleString()}</td>
                  <td>${statusBadge(o.status)}</td>
                  <td style="color:var(--gray-400)">${o.date}</td>
                </tr>`).join('')}
              </table>` : '<p style="color:var(--gray-400);font-size:14px">Aún no tienes pedidos.</p>'}
            </div>
          </div>
        </div>
      </div>
    </div>
  `, s));
});

// ══════════════════════════════════════════
// ORDERS — VULN: IDOR en user_id
// ══════════════════════════════════════════
app.get('/orders', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');

  // VULN: user_id viene del query string, no de la sesion
  const uid = req.query.user_id ? parseInt(req.query.user_id) : s.userId;
  const orders = DB.orders.filter(o => o.userId === uid);

  res.send(page('Mis pedidos', `
    <div class="wrap-sm">
      <h1 class="page-title">Mis pedidos</h1>
      <p class="page-sub">Historial de compras</p>
      ${orders.length > 0 ? `
        <div class="card">
          <table>
            <tr><th>Orden #</th><th>Productos</th><th>Total</th><th>Estado</th><th>Fecha</th></tr>
            ${orders.map(o => `<tr>
              <td><a href="/orders/${o.id}">#${o.id}</a></td>
              <td style="font-size:12px;max-width:200px">${o.items}</td>
              <td style="font-weight:600">$${o.total.toLocaleString()}</td>
              <td>${statusBadge(o.status)}</td>
              <td style="color:var(--gray-400)">${o.date}</td>
            </tr>`).join('')}
          </table>
        </div>` : `
        <div style="text-align:center;padding:60px 0;color:var(--gray-400)">
          <div style="font-size:40px;margin-bottom:12px">📦</div>
          <p>No tienes pedidos aún.</p>
          <a href="/products" class="btn btn-primary" style="margin-top:16px">Ir al catálogo</a>
        </div>`}
    </div>
  `, s));
});

// Order detail — VULN: acceso sin verificar propiedad
app.get('/orders/:id', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');
  const order = DB.orders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).send(page('No encontrado','<div class="wrap-sm" style="padding-top:60px;text-align:center"><h2>Pedido no encontrado</h2></div>',s));
  // VULN: no verifica que order.userId === s.userId
  res.send(page(`Pedido #${order.id}`, `
    <div class="wrap-sm">
      <div class="breadcrumb"><a href="/account">Mi cuenta</a> / <a href="/orders">Pedidos</a> / <span>#${order.id}</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
        <h1 class="page-title" style="margin-bottom:0">Pedido #${order.id}</h1>
        ${statusBadge(order.status)}
      </div>
      <div class="card">
        <div class="card-body">
          <div class="fg-row" style="margin-bottom:0">
            <div><label>Productos</label><p style="font-size:14px;margin-top:4px">${order.items}</p></div>
            <div><label>Total</label><p style="font-size:22px;font-weight:700;color:var(--blue);margin-top:4px">$${order.total.toLocaleString()}</p></div>
          </div>
          <hr class="divider">
          <div class="fg-row" style="margin-bottom:0">
            <div><label>Dirección de entrega</label><p style="font-size:14px;margin-top:4px">${order.address}</p></div>
            <div><label>Fecha</label><p style="font-size:14px;margin-top:4px">${order.date}</p></div>
          </div>
        </div>
      </div>
    </div>
  `, s));
});

// ══════════════════════════════════════════
// ACCOUNT EDIT — VULN: Mass Assignment
// ══════════════════════════════════════════
app.get('/account/edit', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');
  const user = DB.users.find(u => u.id === s.userId);
  res.send(page('Editar perfil', `
    <div class="wrap-sm" style="max-width:560px">
      <h1 class="page-title">Editar perfil</h1>
      <p class="page-sub">Actualiza tu información personal</p>
      <div class="card"><div class="card-body">
        <form method="POST" action="/account/edit">
          <div class="fg-row">
            <div class="fg"><label>Email</label><input type="email" name="email" value="${user.email}"></div>
            <div class="fg"><label>Teléfono</label><input type="text" name="phone" value="${user.phone||''}"></div>
          </div>
          <div class="fg"><label>Dirección de envío</label><input type="text" name="address" value="${user.address||''}"></div>
          <div class="fg"><label>Nueva contraseña <span style="color:var(--gray-400);font-weight:400">(dejar vacío para no cambiar)</span></label><input type="password" name="password" placeholder="Nueva contraseña"></div>
          <button type="submit" class="btn btn-primary">Guardar cambios</button>
          <a href="/account" class="btn btn-secondary" style="margin-left:8px">Cancelar</a>
        </form>
      </div></div>
    </div>
  `, s));
});

app.post('/account/edit', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');
  const userIdx = DB.users.findIndex(u => u.id === s.userId);
  // VULN: Mass Assignment — actualiza todos los campos enviados sin whitelist
  // Un atacante puede enviar role=admin en el body
  Object.assign(DB.users[userIdx], req.body);
  if (!req.body.password) delete DB.users[userIdx].password; // si no envió password, no borrar
  // Fix: restaurar password si se borró accidentalmente
  if (!DB.users[userIdx].password) DB.users[userIdx].password = DB.users[userIdx]._oldpass;
  res.redirect('/account');
});

// ══════════════════════════════════════════
// DASHBOARD — VULN: Broken Access Control
// ══════════════════════════════════════════
app.get('/dashboard', (req, res) => {
  const s = getSession(req);
  // VULN: acepta header X-Role o query param role para bypassear
  const xRole = req.headers['x-role'];
  const qRole = req.query.role;
  const isPrivileged = (s && (s.role === 'admin' || s.role === 'manager')) || xRole === 'admin' || qRole === 'admin';

  if (!isPrivileged) {
    return res.status(403).send(page('Acceso restringido', `
      <div class="wrap-sm" style="padding-top:60px;text-align:center">
        <div style="font-size:48px;margin-bottom:16px">🔒</div>
        <h2 style="margin-bottom:8px">Acceso restringido</h2>
        <p style="color:var(--gray-400)">No tienes permisos para acceder a esta sección.</p>
        <a href="/" class="btn btn-primary" style="margin-top:20px">Volver al inicio</a>
      </div>
    `, s));
  }

  res.send(page('Panel de control', `
    <div class="wrap">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
        <div>
          <h1 class="page-title">Panel de control</h1>
          <p style="color:var(--gray-400);font-size:14px">Gestión interna de NexaShop</p>
        </div>
      </div>
      <div class="grid-4" style="margin-bottom:24px">
        <div class="card-sm"><div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Usuarios</div><div style="font-size:26px;font-weight:700">${DB.users.length}</div></div>
        <div class="card-sm"><div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Productos</div><div style="font-size:26px;font-weight:700">${DB.products.length}</div></div>
        <div class="card-sm"><div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Pedidos</div><div style="font-size:26px;font-weight:700">${DB.orders.length}</div></div>
        <div class="card-sm"><div style="font-size:11px;color:var(--gray-400);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Ingresos</div><div style="font-size:26px;font-weight:700;color:var(--green)">$${DB.orders.reduce((a,o)=>a+o.total,0).toLocaleString()}</div></div>
      </div>
      <div class="card">
        <div class="card-body">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px">Usuarios registrados</h3>
          <table>
            <tr><th>ID</th><th>Usuario</th><th>Email</th><th>Contraseña</th><th>Tarjeta</th><th>CVV</th><th>Rol</th></tr>
            ${DB.users.map(u => `<tr>
              <td>${u.id}</td>
              <td style="font-weight:500">${u.username}</td>
              <td>${u.email}</td>
              <td style="font-family:monospace;font-size:12px">${u.password}</td>
              <td style="font-family:monospace;font-size:12px">${u.card||'—'}</td>
              <td style="font-family:monospace">${u.cvv||'—'}</td>
              <td><span class="badge ${u.role==='admin'?'badge-red':u.role==='manager'?'badge-yellow':'badge-gray'}">${u.role}</span></td>
            </tr>`).join('')}
          </table>
        </div>
      </div>
    </div>
  `, s));
});

// ══════════════════════════════════════════
// ROBOTS + BACKUP (info disclosure)
// ══════════════════════════════════════════
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    'User-agent: *\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /backup\nDisallow: /api/internal\n# staging: https://staging-api.nexashop.internal\n# old admin: /admin_nexashop_2023\n'
  );
});

app.get('/backup/db.json', (req, res) => {
  res.json({ timestamp: new Date().toISOString(), users: DB.users, orders: DB.orders });
});

// Cart (funcional básico para completar la experiencia)
app.post('/cart/add', (req, res) => {
  const s = getSession(req);
  if (!s) return res.redirect('/login');
  res.redirect('/product/' + req.body.product_id + '?added=1');
});

// 404
app.use((req, res) => {
  const s = getSession(req);
  res.status(404).send(page('No encontrado', `
    <div class="wrap-sm" style="padding-top:60px;text-align:center">
      <div style="font-size:64px;margin-bottom:16px">404</div>
      <h2>Página no encontrada</h2>
      <p style="color:var(--gray-400);margin-top:8px">La dirección que buscas no existe.</p>
      <a href="/" class="btn btn-primary" style="margin-top:20px">Volver al inicio</a>
    </div>
  `, s));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`NexaShop corriendo en http://localhost:${PORT}`);
});
