const express = require('express');
const cors = require('cors');
const http = require('http');
const { createClient } = require('@libsql/client');
const { Server } = require('socket.io');
const cron = require('node-cron');
const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function genOrderCode(len = 8) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

const db = createClient({
  url: process.env.TURSO_URL || 'file:shop.db',
  authToken: process.env.TURSO_TOKEN,
  syncUrl: process.env.TURSO_SYNC_URL,
});

const app = express();
app.use(cors(), express.json());
const srv = http.createServer(app);
const io = new Server(srv, { cors: { origin: '*' } });

const auth = (req, res, next) =>
  req.headers['x-admin-key'] === (process.env.ADMIN_KEY || 'admin123')
    ? next()
    : res.status(401).json({ error: 'مفتاح الإدارة غير صحيح' });

const FLOW_SHOP = {
  received: ['preparing', 'cancelled'],
  preparing: ['on_the_way', 'cancelled'],
  on_the_way: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

const FLOW_DELIVERY = {
  received: ['preparing', 'cancelled'],
  preparing: ['on_the_way', 'cancelled'],
  on_the_way: ['delivered', 'cancelled'],
  delivered: ['returned'],
  returned: [],
  cancelled: [],
};

const q = async (sql, args = []) => (await db.execute({ sql, args })).rows.map((r) => ({ ...r }));

async function addColIfMissing(table, col, def) {
  const cols = await q(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === col)) {
    await db.execute(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

async function init() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS zones(id INTEGER PRIMARY KEY,name TEXT,ship_fee REAL,min_order REAL,eta TEXT,active INTEGER DEFAULT 1)`,
    `CREATE TABLE IF NOT EXISTS branches(id INTEGER PRIMARY KEY,zone_id INT,name TEXT,phone TEXT)`,
    `CREATE TABLE IF NOT EXISTS slots(id INTEGER PRIMARY KEY,branch_id INT,start TEXT,capacity INT)`,
    `CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,kind TEXT,name TEXT,price REAL,old_price REAL,stock INT,strength TEXT,category TEXT,image TEXT,description TEXT,specs TEXT,badge TEXT)`,
    `CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,status TEXT,customer_name TEXT,phone TEXT,zone_id INT,branch_id INT,slot_id INT,slot_date TEXT,address TEXT,notes TEXT,rental_hours INT DEFAULT 4,return_time TEXT,subtotal REAL,ship REAL,total REAL,created TEXT DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS order_items(order_id INT,product_id INT,name TEXT,qty INT,price REAL)`,
    `CREATE TABLE IF NOT EXISTS shisha_units(id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT UNIQUE,name TEXT,branch_id INT,status TEXT DEFAULT 'ready',current_order_id INT,assigned_at TEXT,notes TEXT)`,
    `CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT,product_id INT,author TEXT,rating INT,comment TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP)`,
  ]);

  // Safe migrations for existing shop.db
  await addColIfMissing('products', 'category', 'TEXT');
  await addColIfMissing('products', 'image', 'TEXT');
  await addColIfMissing('products', 'description', 'TEXT');
  await addColIfMissing('products', 'specs', 'TEXT');
  await addColIfMissing('products', 'badge', 'TEXT');
  await addColIfMissing('products', 'rating', 'REAL DEFAULT 4.7');
  await addColIfMissing('products', 'rating_count', 'INT DEFAULT 14');
  await addColIfMissing('products', 'variants', 'TEXT');
  await addColIfMissing('products', 'color', 'TEXT');

  await addColIfMissing('orders', 'customer_name', 'TEXT');
  await addColIfMissing('orders', 'notes', 'TEXT');
  await addColIfMissing('orders', 'rental_hours', 'INT DEFAULT 4');
  await addColIfMissing('orders', 'return_time', 'TEXT');
  await addColIfMissing('orders', 'delivery_time', 'TEXT');
  await addColIfMissing('orders', 'delivered_at', 'TEXT');
  await addColIfMissing('orders', 'order_code', 'TEXT');
  await addColIfMissing('orders', 'coupon_code', 'TEXT');
  await addColIfMissing('orders', 'discount', 'REAL DEFAULT 0');
  await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code)');

  if (!(await q('SELECT 1 FROM zones')).length) {
    await db.batch([
      `INSERT INTO zones VALUES(1,'الشيخ زايد',40,250,'خلال 45-60 دقيقة',1),(2,'6 أكتوبر',50,300,'خلال 60 دقيقة',1),(3,'المهندسين والزمالك',60,350,'خلال 60-75 دقيقة',1)`,
      `INSERT INTO branches VALUES(1,1,'فرع الشيخ زايد','+201000000001'),(2,2,'فرع 6 أكتوبر','+201000000002'),(3,3,'فرع المهندسين','+201000000003')`,
      `INSERT INTO slots(branch_id,start,capacity) VALUES
        (1,'14:00',6),(1,'17:00',6),(1,'20:00',8),(1,'23:00',6),
        (2,'14:00',6),(2,'17:00',6),(2,'20:00',8),(2,'23:00',6),
        (3,'16:00',5),(3,'19:00',6),(3,'22:00',6)`,
    ]);
  }
}

async function seedRichCatalog() {
  // Backfill any legacy orders missing order_code
  const missingCodeOrders = await q("SELECT id FROM orders WHERE order_code IS NULL OR order_code=''");
  for (const row of missingCodeOrders) {
    await db.execute({ sql: 'UPDATE orders SET order_code=? WHERE id=?', args: [genOrderCode(), row.id] });
  }

  // Fix legacy addon migration
  await db.execute("UPDATE products SET kind='addon' WHERE kind='delivery' AND name IN ('إضافة ثلج','فحم إضافي')");
  await db.execute("DELETE FROM products WHERE name='رأس فواكه إضافي'");

  // Upgrade legacy products if they have no images yet
  const legacyCount = (await q("SELECT COUNT(*) c FROM products WHERE image IS NULL OR image=''"))[0]?.c || 0;
  const totalProducts = (await q('SELECT COUNT(*) c FROM products'))[0]?.c || 0;

  if (totalProducts === 0 || (totalProducts <= 10 && legacyCount > 0)) {
    // Clear only if it's the old 8-10 item prototype without images and no orders reference them, or update existing & insert new
    const hasOrders = (await q('SELECT 1 FROM order_items LIMIT 1')).length > 0;
    if (!hasOrders) {
      await db.execute('DELETE FROM products');
    } else {
      // Update existing legacy rows so order history stays intact
      const updates = [
        ['فحم طبيعي 1 كجم', 'فحم وإكسسوارات', '/images/charcoal.svg', 'فحم جوز هند طبيعي 100% سريع الاشتعال، عديم الرائحة والدخان، يدوم حتى 90 دقيقة.', JSON.stringify([{ label: 'الوزن', value: '1 كجم (72 مكعب)' }, { label: 'مدة الاشتعال', value: '90 دقيقة' }, { label: 'الرماد', value: 'أقل من 2%' }]), 'الأكثر مبيعاً'],
        ['خرطوم سيليكون', 'رؤوس وأجزاء', '/images/hose-silicone.svg', 'خرطوم سيليكون طبي مرن غير قابل لامتصاص النكهات مع مقبض ألومنيوم أنيق.', JSON.stringify([{ label: 'الطول', value: '185 سم' }, { label: 'المادة', value: 'سيليكون طبي + ألومنيوم' }, { label: 'قابل للغسل', value: 'نعم' }]), null],
        ['معسل تفاحتين 250 جم', 'معسل ونكهات', '/images/flavor-apple.svg', 'توليفة تفاحتين فاخرة بنكهة غنية وسحب ناعم يدوم طويلاً.', JSON.stringify([{ label: 'الوزن', value: '250 جم' }, { label: 'التركيز', value: 'متوسط' }, { label: 'التعبئة', value: 'عبوة محكمة' }]), 'الأكثر طلباً'],
        ['شيشة تفاحتين', 'نكهات', '/images/flavor-apple.svg', 'نكهة التفاحتين الكلاسيكية الأصيلة بتجهيز احترافي.', JSON.stringify([{ label: 'القوة', value: 'متوسط' }, { label: 'التجهيز', value: 'جاهزة بالفحم والخرطوم المعقم' }]), 'الأكثر مبيعاً'],
        ['شيشة نعناع وليمون', 'نكهات', '/images/flavor-mint.svg', 'مزيج منعش من الليمون الحامض وأوراق النعناع الباردة.', JSON.stringify([{ label: 'القوة', value: 'خفيف' }, { label: 'الإحساس', value: 'منعش وبارد' }]), 'منعش'],
        ['شيشة علكة', 'نكهات', '/images/flavor-mint.svg', 'نكهة العلكة القوية مع لمسة نعناع خفيفة.', JSON.stringify([{ label: 'القوة', value: 'قوي' }]), null],
        ['إضافة ثلج', 'إضافات', '/images/flavor-mint.svg', 'ثلج مجروش نقي داخل القاعدة لتبريد الدخان.', JSON.stringify([{ label: 'التأثير', value: 'سحب بارد وناعم' }]), null],
        ['فحم إضافي', 'إضافات', '/images/charcoal.svg', '6 مكعبات فحم جوز هند جاهزة للإشعال السريع.', JSON.stringify([{ label: 'الكمية', value: '6 مكعبات' }]), null],
        ['رأس عادي', 'رؤوس', '/images/head-clay.svg', 'رأس فخار تقليدي يوزع الحرارة بالتساوي.', JSON.stringify([{ label: 'السعة', value: '18-20 جم' }]), null],
        ['رأس فواكه', 'رؤوس', '/images/head-fruit.svg', 'رأس محفور من الفاكهة الطازجة لنكهة مضاعفة.', JSON.stringify([{ label: 'الفاكهة', value: 'تفاح أو أناناس طازج' }]), 'مميز'],
      ];
      for (const [name, category, image, description, specs, badge] of updates) {
        await db.execute({
          sql: 'UPDATE products SET category=?, image=?, description=?, specs=?, badge=? WHERE name=?',
          args: [category, image, description, specs, badge, name],
        });
      }
    }
  }

  const countNow = (await q('SELECT COUNT(*) c FROM products'))[0]?.c || 0;
  if (countNow < 10) {
    const catalog = [
      // Shop: شيش كاملة
      {
        kind: 'shop', category: 'شيش كاملة', name: 'شيشة ستانلس ستيل برو', price: 2450, old_price: 2900, stock: 12, strength: null,
        image: '/images/shisha-stainless.svg', badge: 'الأكثر مبيعاً',
        description: 'شيشة احترافية مصنوعة بالكامل من الستانلس ستيل المقاوم للصدأ 304 مع قاعدة زجاجية هندسية ثقيلة وخرطوم سيليكون.',
        specs: [{ label: 'الارتفاع', value: '65 سم' }, { label: 'المادة', value: 'ستانلس ستيل 304' }, { label: 'القاعدة', value: 'كريستال هندسي سميك' }, { label: 'المشتملات', value: 'خرطوم + ملقط + رأس' }],
      },
      {
        kind: 'shop', category: 'شيش كاملة', name: 'شيشة كريستال فاخرة', price: 1850, old_price: null, stock: 8, strength: null,
        image: '/images/shisha-crystal.svg', badge: 'جديد',
        description: 'تصميم أنيق يجمع بين الكريستال الصافي وتفاصيل النحاس الذهبي مع أداء سحب خفيف وصامت.',
        specs: [{ label: 'الارتفاع', value: '55 سم' }, { label: 'المادة', value: 'كريستال + نحاس مطلي' }, { label: 'كاتم صوت', value: 'مدمج (دفيوزر)' }],
      },
      // Shop: رؤوس وأجزاء
      {
        kind: 'shop', category: 'رؤوس وأجزاء', name: 'خرطوم سيليكون مات فاخر', price: 180, old_price: 220, stock: 25, strength: null,
        image: '/images/hose-silicone.svg', badge: 'خصم 18%',
        description: 'خرطوم سيليكون طبي لا يحتفظ بأي طعم قديم، مع مقبض ألومنيوم مريح وسهل التنظيف.',
        specs: [{ label: 'الطول', value: '185 سم' }, { label: 'المادة', value: 'سيليكون طبي' }, { label: 'المقبض', value: 'ألومنيوم مؤكسد' }],
      },
      {
        kind: 'shop', category: 'رؤوس وأجزاء', name: 'رأس فخار فانل احترافي', price: 140, old_price: null, stock: 20, strength: null,
        image: '/images/head-clay.svg', badge: null,
        description: 'رأس فانل مزجج يحفظ العصارة داخل المعسل ويمنع تساقطها في الشيشة، مثالي لجلسات طويلة.',
        specs: [{ label: 'النوع', value: 'Phunnel مزجج' }, { label: 'السعة', value: '18-22 جم' }, { label: 'التوافق', value: 'يناسب HMD والقصدير' }],
      },
      // Shop: فحم وإكسسوارات
      {
        kind: 'shop', category: 'فحم وإكسسوارات', name: 'فحم جوز هند طبيعي 1 كجم', price: 95, old_price: 120, stock: 45, strength: null,
        image: '/images/charcoal.svg', badge: 'عرض خاص',
        description: 'فحم قشور جوز الهند الطبيعي 100%، حرارة عالية وثابتة بدون رائحة أو صداع.',
        specs: [{ label: 'الوزن', value: '1 كجم (72 مكعب)' }, { label: 'المقاس', value: '26×26×26 مم' }, { label: 'مدة الاشتعال', value: '90 دقيقة' }],
      },
      {
        kind: 'shop', category: 'فحم وإكسسوارات', name: 'فحم جوز هند طبيعي 3 كجم (توفير)', price: 250, old_price: 310, stock: 20, strength: null,
        image: '/images/charcoal.svg', badge: 'توفير 60 ج',
        description: 'عبوة اقتصادية 3 كيلوجرام من فحم جوز الهند الفاخر للاستخدام المنزلي المتكرر.',
        specs: [{ label: 'الوزن', value: '3 كجم (216 مكعب)' }, { label: 'الرماد', value: 'أبيض ناعم أقل من 2%' }],
      },
      // Shop: معسل ونكهات
      {
        kind: 'shop', category: 'معسل ونكهات', name: 'معسل تفاحتين فاخر 250 جم', price: 220, old_price: null, stock: 30, strength: 'متوسط',
        image: '/images/flavor-apple.svg', badge: 'الأكثر طلباً',
        description: 'نكهة التفاحتين الكلاسيكية المتوازنة بين التفاح الأحمر والأخضر مع لمسة يانسون خفيفة.',
        specs: [{ label: 'الوزن', value: '250 جم' }, { label: 'التركيز', value: 'متوسط' }, { label: 'الدخان', value: 'كثيف وناعم' }],
      },
      {
        kind: 'shop', category: 'معسل ونكهات', name: 'معسل نعناع وليمون مثلج 250 جم', price: 230, old_price: 260, stock: 24, strength: 'خفيف',
        image: '/images/flavor-mint.svg', badge: 'منعش',
        description: 'خلطة صيفية منعشة من الليمون الطبيعي والنعناع البارد.',
        specs: [{ label: 'الوزن', value: '250 جم' }, { label: 'التركيز', value: 'خفيف - بارد' }],
      },
      // Delivery (تأجير شيشة دليفري جاهزة): النكهات
      {
        kind: 'delivery', category: 'نكهات', name: 'شيشة تفاحتين كلاسيك', price: 200, old_price: null, stock: 99, strength: 'متوسط',
        image: '/images/flavor-apple.svg', badge: 'الأكثر طلباً',
        description: 'تصل الشيشة معقمة ومغلفة وجاهزة للاستخدام فوراً بنكهة التفاحتين الأصيلة مع الفحم المشتعل.',
        specs: [{ label: 'القوة', value: 'متوسط' }, { label: 'مدة الجلسة', value: 'حتى 4 ساعات' }, { label: 'يشمل', value: 'شيشة + لي معقم + ملقط + فحم' }],
      },
      {
        kind: 'delivery', category: 'نكهات', name: 'شيشة نعناع وليمون مثلج', price: 210, old_price: null, stock: 99, strength: 'خفيف',
        image: '/images/flavor-mint.svg', badge: 'منعش',
        description: 'نكهة منعشة خفيفة مثالية لأوقات المساء والاجتماعات.',
        specs: [{ label: 'القوة', value: 'خفيف' }, { label: 'الطابع', value: 'بارد ومنعش' }],
      },
      {
        kind: 'delivery', category: 'نكهات', name: 'شيشة علكة بالنعناع', price: 225, old_price: null, stock: 99, strength: 'قوي',
        image: '/images/flavor-mint.svg', badge: null,
        description: 'نكهة علكة غنية مع برودة نعناع واضحة وسحب كثيف.',
        specs: [{ label: 'القوة', value: 'قوي' }],
      },
      {
        kind: 'delivery', category: 'نكهات', name: 'شيشة خوخ وتفاح خاص', price: 230, old_price: null, stock: 99, strength: 'متوسط',
        image: '/images/flavor-apple.svg', badge: 'خلطة خاصة',
        description: 'توليفة الشيف الخاصة من الخوخ الحلو والتفاح الأحمر.',
        specs: [{ label: 'القوة', value: 'متوسط' }],
      },
      // Delivery: الرؤوس
      {
        kind: 'head', category: 'رؤوس', name: 'رأس فخار كلاسيك', price: 0, old_price: null, stock: 99, strength: null,
        image: '/images/head-clay.svg', badge: 'مشمول',
        description: 'رأس فخار تقليدي متوازن الحرارة (مشمول في السعر الأساسي).',
        specs: [{ label: 'التجهيز', value: 'فويل مثقب احترافي' }],
      },
      {
        kind: 'head', category: 'رؤوس', name: 'رأس فانل حراري (HMD)', price: 25, old_price: null, stock: 99, strength: null,
        image: '/images/head-clay.svg', badge: 'موصى به',
        description: 'رأس فانل مع منظم حرارة معدني لجلسة أطول بدون احتراق.',
        specs: [{ label: 'المدة', value: 'أطول بـ 40%' }],
      },
      {
        kind: 'head', category: 'رؤوس', name: 'رأس فواكه طبيعي محفور', price: 50, old_price: null, stock: 99, strength: null,
        image: '/images/head-fruit.svg', badge: 'VIP',
        description: 'رأس محفور يدوياً من تفاحة أو أناناس طازج لنكهة طبيعية غنية.',
        specs: [{ label: 'المذاق', value: 'غني ورطب' }],
      },
      // Delivery: الإضافات
      {
        kind: 'addon', category: 'إضافات', name: 'ثلج مجروش بالقاعدة', price: 20, old_price: null, stock: 99, strength: null,
        image: '/images/flavor-mint.svg', badge: null,
        description: 'إضافة ثلج نقي داخل قاعدة الشيشة لتبريد الدخان.',
        specs: [],
      },
      {
        kind: 'addon', category: 'إضافات', name: 'فحم جوز هند إضافي (6 مكعبات)', price: 25, old_price: null, stock: 99, strength: null,
        image: '/images/charcoal.svg', badge: null,
        description: '6 مكعبات فحم إضافية لتجديد الجلسة.',
        specs: [],
      },
      {
        kind: 'addon', category: 'إضافات', name: 'خرطوم سيليكون معقم إضافي', price: 30, old_price: null, stock: 99, strength: null,
        image: '/images/hose-silicone.svg', badge: null,
        description: 'خرطوم إضافي مغلف ومعقم للاستخدام الشخصي.',
        specs: [],
      },
    ];

    for (const p of catalog) {
      const exists = await q('SELECT id FROM products WHERE name=? AND kind=?', [p.name, p.kind]);
      if (!exists.length) {
        await db.execute({
          sql: 'INSERT INTO products(kind,name,price,old_price,stock,strength,category,image,description,specs,badge) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
          args: [p.kind, p.name, p.price, p.old_price, p.stock, p.strength, p.category, p.image, p.description, JSON.stringify(p.specs), p.badge],
        });
      }
    }
  }

  // Seed shisha_units if empty
  if (!(await q('SELECT 1 FROM shisha_units')).length) {
    const units = [
      ['SH-101', 'شيشة ستانلس برو #101', 1, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-102', 'شيشة ستانلس برو #102', 1, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-103', 'شيشة كريستال #103', 1, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-104', 'شيشة ستانلس برو #104', 1, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-105', 'شيشة كريستال #105', 1, 'in_shop', 'في المحل — جاري التعقيم والتجهيز'],
      ['SH-106', 'شيشة ستانلس برو #106', 1, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-201', 'شيشة ستانلس برو #201', 2, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-202', 'شيشة كريستال #202', 2, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-203', 'شيشة ستانلس برو #203', 2, 'ready', 'نظيفة ومعقمة وجاهزة للخروج'],
      ['SH-204', 'شيشة كريستال #204', 2, 'in_shop', 'في المحل — فحص الجلدة والخرطوم'],
    ];
    for (const [code, name, branch_id, status, notes] of units) {
      await db.execute({
        sql: 'INSERT INTO shisha_units(code,name,branch_id,status,notes) VALUES(?,?,?,?,?)',
        args: [code, name, branch_id, status, notes],
      });
    }
  }

  // Enrich colors & variants if missing on shop products
  await db.execute("UPDATE products SET color='فضي', rating=4.9, rating_count=38, variants=? WHERE name LIKE '%ستانلس%' AND (variants IS NULL OR variants='')", [
    JSON.stringify([{ label: 'الحجم', options: ['وسط ٦٥ سم', 'كبير ٧٥ سم'] }, { label: 'اللون', options: ['فضي', 'أسود', 'ذهبي'] }]),
  ]);
  await db.execute("UPDATE products SET color='ذهبي', rating=4.8, rating_count=24, variants=? WHERE name LIKE '%كريستال%' AND (variants IS NULL OR variants='')", [
    JSON.stringify([{ label: 'اللون', options: ['ذهبي', 'أسود'] }]),
  ]);
  await db.execute("UPDATE products SET color='أسود', rating=4.6, rating_count=19 WHERE color IS NULL OR color=''");

  // Seed sample reviews if empty
  if (!(await q('SELECT 1 FROM reviews')).length) {
    const firstShop = await q("SELECT id FROM products WHERE kind='shop' ORDER BY id LIMIT 4");
    const sampleReviews = [
      ['أحمد محمود', 5, 'خامة ممتازة وسحب ناعم جداً، وصلت مغلفة بشكل احترافي.'],
      ['كريم عادل', 5, 'أفضل تجربة شراء شيشة أونلاين، التوصيل في الشيخ زايد سريع جداً.'],
      ['عمر طارق', 4, 'الجودة عالية والتقفيل ممتاز، أنصح بها بشدة.'],
    ];
    for (const p of firstShop) {
      for (const [author, rating, comment] of sampleReviews) {
        await db.execute({
          sql: 'INSERT INTO reviews(product_id,author,rating,comment) VALUES(?,?,?,?)',
          args: [p.id, author, rating, comment],
        });
      }
    }
  }
}

const COUPONS = {
  MAZAG10: { type: 'percent', value: 10, label: 'خصم ١٠٪' },
  SHISHA50: { type: 'fixed', value: 50, label: 'خصم ٥٠ ج.م' },
};

function calcDiscount(code, subtotal) {
  if (!code) return 0;
  const c = COUPONS[String(code).trim().toUpperCase()];
  if (!c) return 0;
  return c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
}

app.get('/api/coupon/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const c = COUPONS[code];
  if (!c) return res.status(404).json({ error: 'كود الخصم غير صحيح' });
  res.json({ code, ...c });
});

app.get('/api/reviews', async (req, res) => {
  const pid = Number(req.query.product_id);
  const rows = pid
    ? await q('SELECT * FROM reviews WHERE product_id=? ORDER BY id DESC', [pid])
    : await q('SELECT * FROM reviews ORDER BY id DESC LIMIT 12');
  res.json(rows);
});

app.post('/api/reviews', async (req, res) => {
  const { product_id, author, rating, comment } = req.body;
  if (!product_id || !author || !comment) return res.status(400).json({ error: 'أكمل بيانات التقييم' });
  const r = Math.min(5, Math.max(1, Number(rating) || 5));
  await db.execute({
    sql: 'INSERT INTO reviews(product_id,author,rating,comment) VALUES(?,?,?,?)',
    args: [product_id, String(author).trim(), r, String(comment).trim()],
  });
  res.json({ ok: true });
});

app.get('/api/zones', async (_, res) => res.json(await q('SELECT * FROM zones WHERE active=1')));

app.get('/api/catalog', async (req, res) => {
  const kindFilter =
    req.query.kind === 'all'
      ? "'shop','delivery','addon','head'"
      : req.query.kind === 'shop'
      ? "'shop'"
      : "'delivery','addon','head'";
  const args = [];
  let where = `kind IN (${kindFilter}) AND stock>0`;
  if (req.query.category && req.query.category !== 'جميع المنتجات') {
    where += ' AND category=?';
    args.push(req.query.category);
  }
  if (req.query.max_price && Number(req.query.max_price) > 0) {
    where += ' AND price<=?';
    args.push(Number(req.query.max_price));
  }
  const rows = await q(`SELECT * FROM products WHERE ${where} ORDER BY id`, args);
  res.json(
    rows.map((r) => ({
      ...r,
      rating: r.rating ?? 4.7,
      rating_count: r.rating_count ?? 14,
      specs: r.specs ? JSON.parse(r.specs) : [],
      variants: r.variants ? JSON.parse(r.variants) : [],
    }))
  );
});

async function freeSlots(zone) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const tomorrowDate = new Date(now.getTime() + 86400000);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);

  const slots = await q(
    `SELECT s.* FROM slots s JOIN branches b ON b.id=s.branch_id WHERE b.zone_id=? ORDER BY s.start`,
    [zone]
  );

  const todayUsedRows = await q(
    `SELECT slot_id, COUNT(*) c FROM orders WHERE slot_date=? AND status!='cancelled' GROUP BY slot_id`,
    [today]
  );
  const todayUsed = Object.fromEntries(todayUsedRows.map((r) => [r.slot_id, Number(r.c)]));

  const availableToday = slots
    .map((x) => ({ ...x, used: todayUsed[x.id] || 0, date: today, label: `اليوم ${x.start}` }))
    .filter((x) => {
      const [h, m] = x.start.split(':');
      const t = new Date();
      t.setHours(+h, +m, 0, 0);
      return t - now >= 30 * 60000 && x.used < x.capacity;
    });

  if (availableToday.length > 0) return availableToday;

  // If all today's slots have passed, offer tomorrow's slots
  const tomorrowUsedRows = await q(
    `SELECT slot_id, COUNT(*) c FROM orders WHERE slot_date=? AND status!='cancelled' GROUP BY slot_id`,
    [tomorrow]
  );
  const tomorrowUsed = Object.fromEntries(tomorrowUsedRows.map((r) => [r.slot_id, Number(r.c)]));

  return slots
    .map((x) => ({ ...x, used: tomorrowUsed[x.id] || 0, date: tomorrow, label: `غداً ${x.start}` }))
    .filter((x) => x.used < x.capacity);
}

app.get('/api/slots', async (req, res) => res.json(await freeSlots(+req.query.zone)));

app.post('/api/orders', async (req, res) => {
  try {
    const { kind, customer_name, phone, zone_id, delivery_when, delivery_day, delivery_time, address, notes, rental_hours, coupon_code, age_ok, items } = req.body;
    if (!['shop', 'delivery'].includes(kind)) throw 'نوع الطلب غير صحيح';
    if (!/^01[0125]\d{8}$/.test(phone || '')) throw 'رقم الهاتف المصري غير صحيح (01xxxxxxxxx)';
    if (!age_ok) throw 'يجب تأكيد بلوغ السن القانونية (18+)';
    if (!address || String(address).trim().length < 6) throw 'يرجى كتابة العنوان بالتفصيل';
    if (!items?.length) throw 'السلة فارغة';

    const [z] = await q('SELECT * FROM zones WHERE id=? AND active=1', [zone_id]);
    if (!z) throw 'المنطقة خارج التغطية';

    let sub = 0;
    let fl = 0;
    let hd = 0;
    const rows = [];
    for (const i of items) {
      const [p] = await q('SELECT * FROM products WHERE id=?', [i.id]);
      if (!p || !(kind === 'shop' ? ['shop'] : ['delivery', 'addon', 'head']).includes(p.kind)) {
        throw 'لا يجوز خلط منتجات المتجر مع الشيشة الجاهزة في طلب واحد';
      }
      if (p.stock < i.qty) throw `المخزون غير كافٍ: ${p.name}`;
      sub += p.price * i.qty;
      if (p.kind === 'delivery') fl += i.qty;
      if (p.kind === 'head') hd += i.qty;
      rows.push([p, i.qty]);
    }
    if (kind === 'delivery' && (fl < 1 || fl !== hd)) throw 'لكل شيشة نكهة واحدة ونوع رأس واحد';
    if (kind === 'delivery' && z.min_order > 0 && sub < z.min_order) {
      throw `الحد الأدنى للطلب في ${z.name} هو ${z.min_order} ج.م`;
    }

    const [br] = await q('SELECT id FROM branches WHERE zone_id=? LIMIT 1', [zone_id]);
    const branch = br?.id ?? null;

    let date = new Date().toISOString().slice(0, 10);
    let finalDeliveryTime = null;
    if (kind === 'delivery') {
      const isTomorrow = delivery_when === 'later' && delivery_day === 'tomorrow';
      const targetDate = new Date(Date.now() + (isTomorrow ? 86400000 : 0));
      date = targetDate.toISOString().slice(0, 10);
      if (delivery_when === 'later') {
        if (!delivery_time || !/^\d{2}:\d{2}$/.test(delivery_time)) throw 'يرجى تحديد الساعة المناسبة للتوصيل';
        finalDeliveryTime = `${isTomorrow ? 'غداً' : 'اليوم'} الساعة ${delivery_time}`;
      } else {
        finalDeliveryTime = 'الآن (توصيل فوري)';
      }
    }

    const cleanCoupon = coupon_code ? String(coupon_code).trim().toUpperCase() : null;
    if (cleanCoupon && !COUPONS[cleanCoupon]) throw 'كود الخصم غير صحيح';
    const discount = calcDiscount(cleanCoupon, sub);
    const total = Math.max(0, sub - discount) + z.ship_fee;
    const hrs = kind === 'delivery' ? Number(rental_hours) || 4 : null;
    let orderCode = genOrderCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const dup = await q('SELECT 1 FROM orders WHERE order_code=?', [orderCode]);
      if (!dup.length) break;
      orderCode = genOrderCode();
    }
    const result = await db.execute({
      sql: `INSERT INTO orders(order_code,kind,status,customer_name,phone,zone_id,branch_id,slot_id,slot_date,delivery_time,address,notes,rental_hours,coupon_code,discount,subtotal,ship,total)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [orderCode, kind, 'received', (customer_name || 'عميل').trim(), phone, zone_id, branch, null, date, finalDeliveryTime, address.trim(), notes || '', hrs, cleanCoupon, discount, sub, z.ship_fee, total],
    });
    const id = Number(result.lastInsertRowid);
    for (const [p, n] of rows) {
      await db.execute({ sql: 'INSERT INTO order_items VALUES(?,?,?,?,?)', args: [id, p.id, p.name, n, p.price] });
      if (p.kind === 'shop') {
        await db.execute({ sql: 'UPDATE products SET stock=stock-? WHERE id=?', args: [n, p.id] });
      }
    }

    io.emit('order:new', { id, code: orderCode, kind });
    res.json({ id, code: orderCode, kind, total, subtotal: sub, ship: z.ship_fee });
  } catch (e) {
    res.status(400).json({ error: String(e) });
  }
});

app.get('/api/track/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const [o] = await q(
    'SELECT o.*,s.start slot_start,z.name zone_name FROM orders o LEFT JOIN slots s ON s.id=o.slot_id LEFT JOIN zones z ON z.id=o.zone_id WHERE o.order_code=?',
    [code]
  );
  if (!o || o.phone !== String(req.query.phone || '').trim()) {
    return res.status(404).json({ error: 'لا يوجد طلب بهذه البيانات' });
  }
  const br = o.branch_id ? (await q('SELECT name,phone FROM branches WHERE id=?', [o.branch_id]))[0] : null;
  const units = await q('SELECT code,name,status FROM shisha_units WHERE current_order_id=?', [o.id]);
  res.json({
    id: o.id,
    code: o.order_code,
    kind: o.kind,
    status: o.status,
    customer_name: o.customer_name,
    zone_name: o.zone_name,
    address: o.address,
    rental_hours: o.rental_hours,
    subtotal: o.subtotal,
    ship: o.ship,
    total: o.total,
    slot_start: o.slot_start,
    slot_date: o.slot_date,
    delivery_time: o.delivery_time,
    created: o.created,
    branch: br,
    units,
    items: await q('SELECT oi.name,oi.qty,oi.price,p.kind item_kind FROM order_items oi LEFT JOIN products p ON p.id=oi.product_id WHERE oi.order_id=?', [o.id]),
  });
});

// Admin Orders with items & assigned shisha units
app.get('/api/admin/orders', auth, async (_, res) => {
  const orders = await q(
    `SELECT o.*, z.name zone_name, s.start slot_start, b.name branch_name
     FROM orders o
     LEFT JOIN zones z ON z.id=o.zone_id
     LEFT JOIN slots s ON s.id=o.slot_id
     LEFT JOIN branches b ON b.id=o.branch_id
     ORDER BY o.id DESC LIMIT 120`
  );
  const items = await q('SELECT oi.*, p.kind item_kind FROM order_items oi LEFT JOIN products p ON p.id=oi.product_id');
  const units = await q("SELECT id,code,name,status,current_order_id FROM shisha_units WHERE current_order_id IS NOT NULL");

  const itemsByOrder = {};
  for (const it of items) {
    (itemsByOrder[it.order_id] ||= []).push(it);
  }
  const unitsByOrder = {};
  for (const u of units) {
    (unitsByOrder[u.current_order_id] ||= []).push(u);
  }

  res.json(
    orders.map((o) => ({
      ...o,
      items: itemsByOrder[o.id] || [],
      assigned_units: unitsByOrder[o.id] || [],
    }))
  );
});

app.patch('/api/orders/:id/status', auth, async (req, res) => {
  const [o] = await q('SELECT * FROM orders WHERE id=?', [req.params.id]);
  if (!o) return res.sendStatus(404);
  const to = req.body.status;
  const hasRental = o.kind === 'delivery' || o.kind === 'mixed';
  const flow = hasRental ? FLOW_DELIVERY : FLOW_SHOP;
  if (!flow[o.status]?.includes(to)) {
    return res.status(400).json({ error: `انتقال غير مسموح: ${o.status} → ${to}` });
  }

  // Handle Shisha Fleet assignment & return for rental/mixed orders
  if (hasRental) {
    if (to === 'on_the_way' || to === 'delivered') {
      const already = await q('SELECT id FROM shisha_units WHERE current_order_id=?', [o.id]);
      if (!already.length) {
        const neededRows = await q(
          "SELECT SUM(oi.qty) c FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=? AND p.kind='delivery'",
          [o.id]
        );
        const needed = Number(neededRows[0]?.c || 1);
        let unitIds = Array.isArray(req.body.unit_ids) ? req.body.unit_ids.map(Number) : [];
        if (!unitIds.length) {
          // Auto-pick ready units (prefer same branch first)
          const ready = await q(
            `SELECT id FROM shisha_units WHERE status='ready' ORDER BY (branch_id = ?) DESC, id ASC LIMIT ?`,
            [o.branch_id || 1, needed]
          );
          if (ready.length < needed) {
            return res.status(400).json({
              error: `لا يوجد عدد كافٍ من الشيش الجاهزة للخروج (مطلوب ${needed}، متاح ${ready.length}). جهّز شيشاً من تبويب إدارة الشيش أولاً.`,
            });
          }
          unitIds = ready.map((u) => u.id);
        }
        const nowIso = new Date().toISOString();
        const codeLabel = o.order_code || o.id;
        for (const uid of unitIds) {
          await db.execute({
            sql: "UPDATE shisha_units SET status='with_customer', current_order_id=?, assigned_at=?, notes=? WHERE id=?",
            args: [o.id, nowIso, `خارج في طلب #${codeLabel} (${o.customer_name || o.phone})`, uid],
          });
        }
      }
    } else if (to === 'returned') {
      const nowIso = new Date().toISOString();
      const codeLabel = o.order_code || o.id;
      await db.execute({
        sql: 'UPDATE orders SET return_time=? WHERE id=?',
        args: [nowIso, o.id],
      });
      await db.execute({
        sql: "UPDATE shisha_units SET status='in_shop', current_order_id=NULL, assigned_at=NULL, notes=? WHERE current_order_id=?",
        args: [`عادت من طلب #${codeLabel} — تحتاج تنظيف وتعقيم`, o.id],
      });
    } else if (to === 'cancelled') {
      await db.execute({
        sql: "UPDATE shisha_units SET status='ready', current_order_id=NULL, assigned_at=NULL, notes='جاهزة للخروج' WHERE current_order_id=?",
        args: [o.id],
      });
    }
  }

  if (to === 'delivered') {
    await db.execute({ sql: 'UPDATE orders SET status=?, delivered_at=? WHERE id=?', args: [to, new Date().toISOString(), o.id] });
  } else {
    await db.execute({ sql: 'UPDATE orders SET status=? WHERE id=?', args: [to, o.id] });
  }
  io.emit('order:status', { id: o.id, code: o.order_code, status: to });
  io.emit('units:update');
  res.json({ ok: true });
});

// Shisha Fleet Management Endpoints
app.get('/api/admin/units', auth, async (_, res) => {
  const units = await q(
    `SELECT u.*, b.name branch_name, o.order_code, o.customer_name, o.phone order_phone, o.address order_address, o.status order_status, o.rental_hours
     FROM shisha_units u
     LEFT JOIN branches b ON b.id=u.branch_id
     LEFT JOIN orders o ON o.id=u.current_order_id
     ORDER BY CASE u.status WHEN 'with_customer' THEN 1 WHEN 'in_shop' THEN 2 ELSE 3 END, u.code`
  );
  res.json(units);
});

app.post('/api/admin/units', auth, async (req, res) => {
  try {
    const { code, name, branch_id, status, notes } = req.body;
    if (!code || !name) return res.status(400).json({ error: 'الكود والاسم مطلوبان' });
    const r = await db.execute({
      sql: 'INSERT INTO shisha_units(code,name,branch_id,status,notes) VALUES(?,?,?,?,?)',
      args: [code.trim(), name.trim(), Number(branch_id) || 1, status || 'ready', notes || ''],
    });
    io.emit('units:update');
    res.json({ id: Number(r.lastInsertRowid) });
  } catch (e) {
    res.status(400).json({ error: 'كود الشيشة مستخدم بالفعل أو بيانات غير صحيحة' });
  }
});

app.patch('/api/admin/units/:id', auth, async (req, res) => {
  const [u] = await q('SELECT * FROM shisha_units WHERE id=?', [req.params.id]);
  if (!u) return res.sendStatus(404);
  const { status, notes, name, branch_id } = req.body;
  const nextStatus = status || u.status;
  const clearOrder = nextStatus !== 'with_customer';
  const prevOrderId = u.current_order_id;

  await db.execute({
    sql: `UPDATE shisha_units SET status=?, notes=?, name=?, branch_id=?, current_order_id=${clearOrder ? 'NULL' : 'current_order_id'}, assigned_at=${clearOrder ? 'NULL' : 'assigned_at'} WHERE id=?`,
    args: [nextStatus, notes ?? u.notes, name ?? u.name, branch_id ?? u.branch_id, u.id],
  });

  // Keep linked order synchronized when unit is returned from fleet tab
  if (clearOrder && prevOrderId) {
    const remaining = await q('SELECT 1 FROM shisha_units WHERE current_order_id=?', [prevOrderId]);
    if (!remaining.length) {
      const [ord] = await q('SELECT id, order_code, status, kind FROM orders WHERE id=?', [prevOrderId]);
      if (ord && (ord.kind === 'delivery' || ord.kind === 'mixed') && (ord.status === 'delivered' || ord.status === 'on_the_way')) {
        await db.execute({
          sql: "UPDATE orders SET status='returned', return_time=? WHERE id=?",
          args: [new Date().toISOString(), ord.id],
        });
        io.emit('order:status', { id: ord.id, code: ord.order_code, status: 'returned' });
      }
    }
  }

  io.emit('units:update');
  res.json({ ok: true });
});

app.delete('/api/admin/units/:id', auth, async (req, res) => {
  const [u] = await q('SELECT * FROM shisha_units WHERE id=?', [req.params.id]);
  if (!u) return res.sendStatus(404);
  if (u.status === 'with_customer') return res.status(400).json({ error: 'لا يمكن حذف شيشة لدى عميل حالياً' });
  await db.execute({ sql: 'DELETE FROM shisha_units WHERE id=?', args: [u.id] });
  io.emit('units:update');
  res.json({ ok: true });
});

const COLS = {
  zones: ['name', 'ship_fee', 'min_order', 'eta', 'active'],
  branches: ['zone_id', 'name', 'phone'],
  slots: ['branch_id', 'start', 'capacity'],
  products: ['kind', 'category', 'name', 'price', 'old_price', 'stock', 'strength', 'image', 'description', 'badge'],
};
const tbl = (req, res, next) => (COLS[req.params.t] ? next() : res.sendStatus(404));

app.get('/api/admin/:t', auth, tbl, async (req, res) => res.json(await q(`SELECT * FROM ${req.params.t} ORDER BY id`)));
app.post('/api/admin/:t', auth, tbl, async (req, res) => {
  const c = COLS[req.params.t];
  const x = await db.execute({
    sql: `INSERT INTO ${req.params.t}(${c}) VALUES(${c.map(() => '?')})`,
    args: c.map((k) => req.body[k] ?? null),
  });
  res.json({ id: Number(x.lastInsertRowid) });
});
app.put('/api/admin/:t/:id', auth, tbl, async (req, res) => {
  const c = COLS[req.params.t];
  await db.execute({
    sql: `UPDATE ${req.params.t} SET ${c.map((k) => k + '=?')} WHERE id=?`,
    args: [...c.map((k) => req.body[k] ?? null), req.params.id],
  });
  res.json({ ok: true });
});
app.delete('/api/admin/:t/:id', auth, tbl, async (req, res) => {
  await db.execute({ sql: `DELETE FROM ${req.params.t} WHERE id=?`, args: [req.params.id] });
  res.json({ ok: true });
});

io.on('connection', (s) => s.on('track', (id) => s.join('o' + id)));

cron.schedule('0 4 * * *', () => {
  try {
    fs.mkdirSync('backups', { recursive: true });
    const z = new AdmZip();
    if (fs.existsSync('shop.db')) z.addLocalFile('shop.db');
    z.writeZip(`backups/${new Date().toISOString().slice(0, 10)}.zip`);
  } catch (e) {
    console.error(e);
  }
});

app.get('/favicon.ico', (_, res) => res.redirect('/images/shisha-stainless.svg'));

const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  console.warn('Warning: dist/ folder not found. Run "npm run build" for production.');
}

const PORT = Number(process.env.PORT) || 3001;
init()
  .then(seedRichCatalog)
  .then(() => srv.listen(PORT, '0.0.0.0', () => console.log(`API :${PORT}`)));
