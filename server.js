const express = require('express');
const cors = require('cors');
const db = require('./database'); 
const notifier = require('./notifier');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

app.get('/', (req, res) => {
    res.send('سرور Big Eater با موفقیت روشن شد! 🚀');
});

// 1. API ثبت‌نام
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

// 2. API ورود
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'لطفا ایمیل و رمز عبور را وارد کنید' });

    const query = 'SELECT * FROM users WHERE email = ? AND password = ?';
    db.get(query, [email, password], (err, row) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        if (!row) return res.status(401).json({ message: 'ایمیل یا رمز عبور اشتباه است' });
        res.status(200).json({ message: 'ورود موفقیت‌آمیز بود', user: { id: row.id, name: row.name, email: row.email, is_admin: row.is_admin } });
    });
});

// 3. API رزروها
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

// 4. API سفارش‌ها (با آپدیت آدرس و تلفن)
app.post('/api/order', (req, res) => {
    // دریافت address و phone از فرانت‌اند
    const { user_email, items, total_price, date, address, phone } = req.body;

    if (!user_email || !items || !total_price || !date || !address || !phone) {
        return res.status(400).json({ message: 'اطلاعات سفارش ناقص است (آدرس و تلفن الزامی است)' });
    }

    const itemsString = JSON.stringify(items);
    // اضافه کردن address و phone به کوئری دیتابیس
    const query = 'INSERT INTO orders (user_email, items, total_price, date, status, address, phone) VALUES (?, ?, ?, ?, "pending", ?, ?)';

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
    const query = 'SELECT * FROM orders WHERE user_email = ? ORDER BY id DESC';db.all(query, [userEmail], (err, rows) => {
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

// 5. API نظرات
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

// ==========================================
// 6. APIهای مخصوص پنل ادمین (این بخش قبلا جا افتاده بود)
// ==========================================

// 🌟 دریافت تمام سفارش‌ها برای نمایش در جدول
app.get('/api/admin/orders', (req, res) => {
    const query = 'SELECT * FROM orders ORDER BY id DESC';
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطا در خواندن سفارش‌ها' });
        const parsedRows = rows.map(row => { row.items = JSON.parse(row.items); return row; });
        res.status(200).json(parsedRows);
    });
});

// تغییر وضعیت سفارش
// تغییر وضعیت سفارش
app.put('/api/admin/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const { status } = req.body;
    
    if (!status) return res.status(400).json({ message: 'وضعیت جدید مشخص نشده است' });

    // ۱. آپدیت وضعیت در دیتابیس
    db.run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در تغییر وضعیت سفارش' });
        
        // ۲. اگر وضعیت به "در حال ارسال" تغییر کرد، به کاربر اطلاع بده
        if (status === 'shipping') {
            db.get('SELECT * FROM orders WHERE id = ?', [orderId], (err, order) => {
                if (!err && order) {
                    // ارسال ایمیل
                    notifier.sendEmail(
                        order.user_email, 
                        "سفارش شما در حال ارسال است 🚀", 
                        "سفارش شما با کد " + order.id + " آماده شد و با پیک به سمت شما ارسال گردید."
                    ).catch(err => console.log("Email error:", err));
                    
                    // ارسال پیامک
                    notifier.sendSMS(
                        order.phone, 
                        "Big Eater: سفارش شما با کد " + order.id + " ارسال شد."
                    ).catch(err => console.log("SMS error:", err));
                }
            });
        }
        
        // ۳. ارسال پاسخ موفقیت به فرانت‌اند
        res.status(200).json({ message: 'وضعیت سفارش با موفقیت تغییر کرد' });
    });
});
// حذف سفارش توسط ادمین
app.delete('/api/admin/orders/:id', (req, res) => {
    db.run('DELETE FROM orders WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در حذف سفارش' });
        res.status(200).json({ message: 'سفارش حذف شد' });
    });
});

// دریافت لیست کاربران
app.get('/api/admin/users', (req, res) => {
    db.all('SELECT id, name, email, is_admin FROM users ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        res.status(200).json(rows);
    });
});

// دریافت لیست نظرات برای ادمین
app.get('/api/admin/comments', (req, res) => {
    db.all('SELECT * FROM comments ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        res.status(200).json(rows);
    });
});

// حذف یک نظر توسط ادمین
app.delete('/api/admin/comments/:id', (req, res) => {
    db.run('DELETE FROM comments WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در حذف نظر' });
        res.status(200).json({ message: 'نظر حذف شد' });
    });
});

// دریافت لیست غذاها برای مشتری (همراه با میانگین امتیاز)
app.get('/api/foods', (req, res) => {
    const query = 'SELECT f.*, IFNULL(AVG(r.rating), 0) as avg_rating, COUNT(r.id) as total_votes FROM foods f LEFT JOIN ratings r ON f.id = r.food_id WHERE f.is_available = 1 GROUP BY f.id';
    
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        res.status(200).json(rows);
    });
});
// دریافت لیست همه غذاها برای ادمین (موجود و ناموجود)
app.get('/api/admin/all-foods', (req, res) => {
    db.all('SELECT * FROM foods', [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        res.status(200).json(rows);
    });
});

// ویرایش قیمت غذا توسط ادمین
app.put('/api/admin/foods/:id', (req, res) => {
    const { price } = req.body;
    db.run('UPDATE foods SET price = ? WHERE id = ?', [price, req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در ویرایش قیمت' });
        res.status(200).json({ message: 'قیمت با موفقیت آپدیت شد' });
    });
});

// تغییر وضعیت موجودی غذا (موجود / ناموجود)
app.put('/api/admin/foods/:id/toggle', (req, res) => {
    const { is_available } = req.body;
    db.run('UPDATE foods SET is_available = ? WHERE id = ?', [is_available, req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در تغییر وضعیت غذا' });
        res.status(200).json({ message: 'وضعیت غذا تغییر کرد' });
    });
});

// روشن کردن سرور
// ==========================================
// 13. API پرداخت سفارش توسط کاربر
// ==========================================
app.put('/api/pay/:id', (req, res) => {
    const orderId = req.params.id;

    // وضعیت را از pending به paid تغییر می‌دهیم
    const query = 'UPDATE orders SET status = "paid" WHERE id = ?';
    
    db.run(query, [orderId], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'خطا در پرداخت سفارش' });
        }
        res.status(200).json({ message: 'پرداخت با موفقیت انجام شد' });
    });
});
// ==========================================
// 7. APIهای هزینه ارسال (Delivery Fee)
// ==========================================

// دریافت هزینه ارسال (برای مشتری)
app.get('/api/settings/delivery-fee', (req, res) => {
    db.get("SELECT value FROM settings WHERE key = 'delivery_fee'", (err, row) => {
        if (err || !row) return res.status(500).json({ message: 'خطا در خواندن هزینه ارسال' });
        res.status(200).json({ fee: parseInt(row.value) });
    });
});

// تغییر هزینه ارسال (برای ادمین)
app.put('/api/admin/settings/delivery-fee', (req, res) => {
    const { fee } = req.body;
    if (fee === undefined) return res.status(400).json({ message: 'مبلغ ارسال مشخص نشده است' });
    
    db.run("UPDATE settings SET value = ? WHERE key = 'delivery_fee'", [fee], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در تغییر هزینه ارسال' });
        res.status(200).json({ message: 'هزینه ارسال با موفقیت تغییر کرد' });
    });
});
// ==========================================
// 8. APIهای کد تخفیف (Coupons)
// ==========================================

// اعتبارسنجی کد تخفیف توسط کاربر
app.post('/api/coupons/validate', (req, res) => {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: 'کد تخفیف را وارد کنید' });

    db.get("SELECT * FROM coupons WHERE code = ? AND is_active = 1", [code.toUpperCase()], (err, row) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        if (!row) return res.status(404).json({ message: 'کد تخفیف نامعتبر یا غیرفعال است' });
        
        res.status(200).json({ 
            message: 'کد تخفیف با موفقیت اعمال شد', 
            discount_percent: row.discount_percent 
        });
    });
});

// دریافت لیست کدهای تخفیف (برای ادمین)
app.get('/api/admin/coupons', (req, res) => {
    db.all("SELECT * FROM coupons ORDER BY id DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ message: 'خطای سرور' });
        res.status(200).json(rows);
    });
});

// ساخت کد تخفیف جدید (توسط ادمین)
app.post('/api/admin/coupons', (req, res) => {
    const { code, discount_percent } = req.body;
    if (!code || !discount_percent) return res.status(400).json({ message: 'لطفا همه فیلدها را پر کنید' });

    const query = 'INSERT INTO coupons (code, discount_percent) VALUES (?, ?)';
    db.run(query, [code.toUpperCase(), discount_percent], function(err) {
        if (err) return res.status(400).json({ message: 'این کد تخفیف قبلا وجود دارد' });
        res.status(201).json({ message: 'کد تخفیف با موفقیت ساخته شد' });
    });
});

// حذف کد تخفیف (توسط ادمین)
app.delete('/api/admin/coupons/:id', (req, res) => {
    db.run('DELETE FROM coupons WHERE id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ message: 'خطا در حذف کد تخفیف' });
        res.status(200).json({ message: 'کد تخفیف حذف شد' });
    });
});
// ==========================================
// 9. API ثبت امتیاز برای غذا
// ==========================================
app.post('/api/ratings', (req, res) => {
    const { user_email, food_id, rating } = req.body;

    if (!user_email || !food_id || !rating) {
        return res.status(400).json({ message: 'اطلاعات امتیاز ناقص است' });
    }

    // INSERT OR REPLACE باعث می‌شود اگر کاربر قبلا امتیاز داده بود، امتیاز جدید جایگزین شود
    const query = 'INSERT OR REPLACE INTO ratings (user_email, food_id, rating) VALUES (?, ?, ?)';
    
    db.run(query, [user_email, food_id, rating], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'خطا در ثبت امتیاز' });
        }
        res.status(200).json({ message: 'امتیاز با موفقیت ثبت شد' });
    });
});
// ==========================================
// 10. API ارسال پیام سفارشی توسط ادمین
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
app.listen(PORT, () => {
    console.log('Server is running on http://localhost:' + PORT);
});