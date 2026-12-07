require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./database'); 
const notifier = require('./notifier'); // 🌟 این خط برای ارسال ایمیل/پیامک خیلی مهمه

const app = express();
const PORT = process.env.PORT || 3000; // 🌟 رفع مشکل 

app.use(express.json());
app.use(cors());

// ==========================================
// 1. ثبت‌نام
// ==========================================
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'لطفا همه فیلدها را پر کنید' });

    const isAdmin = (email === 'amir@hossein.8282.com') ? 1 : 0;
    const query = 'INSERT INTO users (name, email, password, is_admin) VALUES (?, ?, ?, ?)';
    
    db.run(query, [name, email, password, isAdmin], function(err) {
        if (err) return res.status(400).json({ message: 'این ایمیل قبلا ثبت شده است' });
        res.status(201).json({ message: 'ثبت نام با موفقیت انجام شد', user: { id: this.lastID, name: name, email: email, is_admin: isAdmin } });
    });
});

// ==========================================
// 2. ورود
// ==========================================
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'لطفا ایمیل و رمز عبور را وارد کنید' });

    const query = 'SELECT * FROM users WHERE email = ? AND password = ?';
    
    db.get(query, [email.trim(), password], (err, row) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        if (!row) return res.status(401).json({ message: 'ایمیل یا رمز عبور اشتباه است' });
        
        res.status(200).json({ 
            message: 'ورود موفقیت‌آمیز بود', 
            user: { id: row.id, name: row.name, email: row.email, is_admin: row.is_admin } 
        });
    });
});

// ==========================================
// 3. رزروها
// ==========================================
app.post('/api/reserve', (req, res) => {
    const { user_email, date, time, people, phone } = req.body;
    if (!user_email || !date || !time || !people || !phone) return res.status(400).json({ message: 'لطفا همه فیلدها را پر کنید' });
    const query = 'INSERT INTO reservations (user_email, date, time, people, phone) VALUES (?, ?, ?, ?, ?)';
    db.run(query, [user_email, date, time, people, phone], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در ثبت رزرو' });
        res.status(201).json({ message: 'رزرو با موفقیت ثبت شد' });
    });
});

app.get('/api/my-reservations', (req, res) => {
    const userEmail = req.query.email; 
    if (!userEmail) return res.status(400).json({ message: 'ایمیل کاربر یافت نشد' });
    const query = 'SELECT * FROM reservations WHERE user_email = ? ORDER BY id DESC';
    db.all(query, [userEmail], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا در خواندن رزروها' });
        res.status(200).json(rows); 
    });
});

app.delete('/api/reserve/:id', (req, res) => {
    db.run('DELETE FROM reservations WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در لغو رزرو' });
        res.status(200).json({ message: 'رزرو با موفقیت لغو شد' });
    });
});

// ==========================================
// 4. سفارش‌ها
// ==========================================
app.post('/api/order', (req, res) => {
    const { user_email, items, total_price, date, address, phone } = req.body;
    if (!user_email || !items || !total_price || !date || !address || !phone) return res.status(400).json({ message: 'اطلاعات سفارش ناقص است' });
    const itemsString = JSON.stringify(items);
    const query = `INSERT INTO orders (user_email, items, total_price, date, status, address, phone) VALUES (?, ?, ?, ?, "pending", ?, ?)`;
    db.run(query, [user_email, itemsString, total_price, date, address, phone], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'خطا در ثبت سفارش' });
        }
        res.status(201).json({ message: 'سفارش با موفقیت ثبت شد' });
    }); 
});

app.get('/api/my-orders', (req, res) => {
    const userEmail = req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'ایمیل کاربر یافت نشد' });
    const query = 'SELECT * FROM orders WHERE user_email = ? ORDER BY id DESC';
    db.all(query, [userEmail], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا در خواندن سفارش‌ها' });
        const parsedRows = rows.map(row => { row.items = JSON.parse(row.items); return row; });
        res.status(200).json(parsedRows); 
    });
});

app.delete('/api/order/:id', (req, res) => {
    db.run('DELETE FROM orders WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در لغو سفارش' });
        res.status(200).json({ message: 'سفارش با موفقیت لغو شد' });
    });
});

app.put('/api/pay/:id', (req, res) => {
    db.run('UPDATE orders SET status = "paid" WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در پرداخت سفارش' });
        res.status(200).json({ message: 'پرداخت با موفقیت انجام شد' });
    });
});

// ==========================================
// 5. نظرات و امتیازها
// ==========================================
app.post('/api/comments', (req, res) => {
    const { user_name, comment_text, date } = req.body;
    if (!user_name || !comment_text || !date) return res.status(400).json({ message: 'لطفا همه فیلدها را پر کنید' });
    const query = 'INSERT INTO comments (user_name, comment_text, date) VALUES (?, ?, ?)';
    db.run(query, [user_name, comment_text, date], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در ثبت نظر' });
        res.status(201).json({ message: 'نظر با موفقیت ثبت شد' });
    });
});

app.get('/api/comments', (req, res) => {
    db.all('SELECT * FROM comments ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا در خواندن نظرات' });
        res.status(200).json(rows);
    });
});

app.post('/api/ratings', (req, res) => {
    const { user_email, food_id, rating } = req.body;
    if (!user_email || !food_id || !rating) return res.status(400).json({ message: 'اطلاعات ناقص است' });
    const query = 'INSERT OR REPLACE INTO ratings (user_email, food_id, rating) VALUES (?, ?, ?)';
    db.run(query, [user_email, food_id, rating], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در ثبت امتیاز' });
        res.status(200).json({ message: 'امتیاز با موفقیت ثبت شد' });
    });
});

// ==========================================
// 6. APIهای ادمین
// ==========================================
app.get('/api/admin/orders', (req, res) => {
    db.all('SELECT * FROM orders ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        const parsedRows = rows.map(row => { row.items = JSON.parse(row.items); return row; });
        res.status(200).json(parsedRows);
    });
});

app.put('/api/admin/orders/:id', (req, res) => {
    const { status } = req.body;
    db.run('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'تغییر کرد' });
        
        if(status === 'shipping') {
            db.get('SELECT * FROM orders WHERE id = ?', [req.params.id], (err, order) => {
                if(order) {
                    notifier.sendEmail(order.user_email, "سفارش در حال ارسال", "سفارش شما ارسال شد.").catch(e => console.log(e));
                    notifier.sendSMS(order.phone, "Big Eater: سفارش شما ارسال شد.").catch(e => console.log(e));
                }
            });
        }
    });
});
app.delete('/api/admin/orders/:id', (req, res) => {
    db.run('DELETE FROM orders WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'حذف شد' });
    });
});

app.get('/api/admin/users', (req, res) => {
    db.all('SELECT id, name, email, is_admin FROM users ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json(rows);
    });
});

app.get('/api/admin/comments', (req, res) => {
    db.all('SELECT * FROM comments ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json(rows);
    });
});

app.delete('/api/admin/comments/:id', (req, res) => {
    db.run('DELETE FROM comments WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'حذف شد' });
    });
});

app.get('/api/foods', (req, res) => {
    const query = 'SELECT f.*, IFNULL(AVG(r.rating), 0) as avg_rating, COUNT(r.id) as total_votes FROM foods f LEFT JOIN ratings r ON f.id = r.food_id WHERE f.is_available = 1 GROUP BY f.id';
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json(rows);
    });
});

app.get('/api/admin/all-foods', (req, res) => {
    db.all('SELECT * FROM foods', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json(rows);
    });
});

app.put('/api/admin/foods/:id', (req, res) => {
    db.run('UPDATE foods SET price = ? WHERE id = ?', [req.body.price, req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'آپدیت شد' });
    });
});

app.put('/api/admin/foods/:id/toggle', (req, res) => {
    db.run('UPDATE foods SET is_available = ? WHERE id = ?', [req.body.is_available, req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'تغییر کرد' });
    });
});

app.get('/api/settings/delivery-fee', (req, res) => {
    db.get("SELECT value FROM settings WHERE key = 'delivery_fee'", (err, row) => {
        if (err || !row) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ fee: parseInt(row.value) });
    });
});

app.put('/api/admin/settings/delivery-fee', (req, res) => {
    db.run("UPDATE settings SET value = ? WHERE key = 'delivery_fee'", [req.body.fee], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'تغییر کرد' });
    });
});

app.get('/api/admin/coupons', (req, res) => {
    db.all("SELECT * FROM coupons", [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json(rows);
    });
});

app.post('/api/admin/coupons', (req, res) => {
    db.run("INSERT INTO coupons (code, discount_percent) VALUES (?, ?)", [req.body.code, req.body.discount_percent], function(err) {
        if (err) return res.status(400).json({ message: 'تکراری است' });
        res.status(200).json({ message: 'ساخته شد' });
    });
});

app.delete('/api/admin/coupons/:id', (req, res) => {
    db.run("DELETE FROM coupons WHERE id = ?", [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا' });
        res.status(200).json({ message: 'حذف شد' });
    });
});

app.post('/api/coupons/validate', (req, res) => {
    db.get("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1", [req.body.code], (err, row) => {
        if (err || !row) return res.status(404).json({ message: 'نامعتبر است' });
        res.status(200).json({ discount_percent: row.discount_percent });
    });
});
// ==========================================
// 7. ارسال پیام سفارشی توسط ادمین
// ==========================================
app.post('/api/admin/send-custom-message', async (req, res) => {
    const { target, type, subject, message } = req.body;

    if (!target || !type || !message) {
        return res.status(400).json({ message: 'لطفاً گیرنده، نوع ارسال و متن پیام را وارد کنید' });
    }

    try {
        if (type === 'email' || type === 'both') {
            await notifier.sendEmail(target, subject || 'پیام از رستوران Big Eater', message);
        }
        if (type === 'sms' || type === 'both') {
            await notifier.sendSMS(target, message);
        }
        res.status(200).json({ message: 'پیام با موفقیت ارسال شد' });
    } catch (error) {
        console.error("خطا در ارسال پیام سفارشی:", error);
        res.status(500).json({ message: 'خطا در ارسال پیام. لاگ‌های سرور را بررسی کنید.' });
    }
});

// ==========================================
// روشن کردن سرور (باید همیشه آخرین خط باشد)
// ==========================================
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});