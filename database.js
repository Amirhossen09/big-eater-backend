const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./restaurant.db', (err) => {
    if (err) console.error('خطا در اتصال به دیتابیس:', err.message);
    else {
        console.log('✅ به دیتابیس SQLite متصل شد.');
        
        // ساخت تمام جدول‌ها به ترتیب
        db.serialize(() => {
            db.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, is_admin INTEGER DEFAULT 0)');
            db.run('CREATE TABLE IF NOT EXISTS reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, user_email TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, people INTEGER NOT NULL, phone TEXT NOT NULL)');
            db.run('CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_email TEXT NOT NULL, items TEXT NOT NULL, total_price INTEGER NOT NULL, date TEXT NOT NULL, status TEXT DEFAULT "pending", address TEXT NOT NULL, phone TEXT NOT NULL)');
            db.run('CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL, comment_text TEXT NOT NULL, date TEXT NOT NULL)');
            db.run('CREATE TABLE IF NOT EXISTS ratings (id INTEGER PRIMARY KEY AUTOINCREMENT, user_email TEXT NOT NULL, food_id INTEGER NOT NULL, rating INTEGER NOT NULL, UNIQUE(user_email, food_id))');
            
            db.run('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)', () => {
                db.get("SELECT * FROM settings WHERE key = 'delivery_fee'", (err, row) => {
                    if (!row) db.run("INSERT INTO settings (key, value) VALUES ('delivery_fee', '30000')");
                });
            });

            db.run('CREATE TABLE IF NOT EXISTS foods (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, price INTEGER NOT NULL, image TEXT NOT NULL, is_available INTEGER DEFAULT 1)', () => {
                db.get("SELECT count(*) as count FROM foods", (err, row) => {
                    if (row && row.count === 0) {
                        const foods = [
                            { name: "پیتزا پپرونی", price: 260000, image: "images/pizza.jpg" },
                            { name: "همبرگر مخصوص", price: 185000, image: "images/burger.jpg" },
                            { name: "فلافل مخصوص", price: 65000, image: "images/falafel.jpg" },
                            { name: "چلوکباب کوبیده", price: 320000, image: "images/kabab.jpg" },
                            { name: "جوجه کباب زعفرانی", price: 280000, image: "images/joojeh.jpg" },
                            { name: "خورش قیمه", price: 220000, image: "images/gheymeh.jpg" },
                            { name: "زرشک پلو با مرغ", price: 245000, image: "images/zereshk.jpg" },
                            { name: "سالاد فصل", price: 80000, image: "images/salad.jpg" },
                            { name: "دوغ محلی", price: 35000, image: "images/doogh.jpg" },
                            { name: "نوشابه قوطی", price: 25000, image: "images/nooshabeh.jpg" }
                        ];
                        foods.forEach(f => db.run('INSERT INTO foods (name, price, image) VALUES (?, ?, ?)', [f.name, f.price, f.image]));
                    }
                });
            });
            db.run('CREATE TABLE IF NOT EXISTS coupons (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, discount_percent INTEGER NOT NULL, is_active INTEGER DEFAULT 1)', () => {
                db.get("SELECT * FROM coupons WHERE code = 'WELCOME10'", (err, row) => {
                    if (!row) db.run("INSERT INTO coupons (code, discount_percent) VALUES ('WELCOME10', 10)");
                });
            });
        });
    }
});

module.exports = db;
