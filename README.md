# Decant — Perfume Sample Ordering App

A lightweight, mobile-first perfume sample ordering web app built with Core PHP, MySQL, and Vanilla JS. Optimized for WhatsApp checkout.

## Tech Stack
- **Backend:** Core PHP (no frameworks)
- **Frontend:** HTML5, CSS3, Vanilla JS + AJAX
- **Database:** MySQL
- **Checkout:** WhatsApp deep link

---

## Setup Instructions

### 1. Database
```sql
-- Run install.sql in phpMyAdmin or MySQL CLI
mysql -u root -p < install.sql
```

### 2. Configuration
Edit `config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'decant_db');
define('DB_USER', 'your_db_user');
define('DB_PASS', 'your_db_password');
define('WHATSAPP_NUMBER', '919978740471'); // your WhatsApp number with country code
```

### 3. Deploy
Upload all files to your cPanel `public_html` (or a subdirectory). Ensure:
- PHP 7.4+ with PDO and PDO_MySQL extensions
- MySQL 5.7+ or MariaDB 10.3+
- mod_rewrite enabled (Apache)

---

## Admin Panel

**URL:** `/admin/`  
**Default credentials:** `admin` / `admin123`

> **Change the password** immediately after first login via phpMyAdmin:
> ```sql
> UPDATE admin_users SET password_hash = '$2y$10$...' WHERE username = 'admin';
> ```
> Generate a hash with: `echo password_hash('newpassword', PASSWORD_DEFAULT);`

### Admin Features
- Dashboard with stats
- Add / Edit / Delete perfumes
- Set price & availability per size
- Bulk import via CSV
- Export all data as CSV
- View order log

---

## CSV Import Format
```
Brand,Perfume,3ml,5ml,8ml,10ml,20ml,30ml
Dior,Sauvage,300,500,700,900,1500,2000
Lattafa,Asad,200,320,480,600,1000,1400
```
- Leave size columns blank or 0 to mark as unavailable
- Existing entries are updated (not duplicated)

---

## WhatsApp Checkout Flow
1. Customer browses perfumes and sets quantities
2. Cart stores in `localStorage` (persists on reload)
3. "Order on WhatsApp" generates a formatted message
4. App opens `wa.me/919978740471?text=...` 
5. Customer sends the pre-filled order message

### Discount Logic
- Orders above ₹2,000 get 5% off automatically
- Configurable in `config.php` via `DISCOUNT_THRESHOLD` and `DISCOUNT_PERCENT`

---

## Project Structure
```
/
├── index.php               # Customer frontend
├── config.php              # App & DB configuration
├── db.php                  # PDO connection
├── install.sql             # Database schema + sample data
├── .htaccess               # Security & performance rules
├── assets/
│   ├── css/
│   │   ├── style.css       # Frontend styles
│   │   └── admin.css       # Admin styles
│   └── js/
│       ├── cart.js         # Cart logic + WhatsApp checkout
│       └── main.js         # Search, filter, AJAX table
├── includes/
│   ├── header.php          # Frontend header
│   ├── footer.php          # Frontend footer
│   ├── admin_header.php    # Admin nav header
│   └── admin_footer.php    # Admin footer
├── ajax/
│   ├── get_perfumes.php    # AJAX: fetch/filter perfumes
│   └── log_order.php       # AJAX: save order to DB
└── admin/
    ├── auth.php            # Session guard (included by all admin pages)
    ├── login.php           # Admin login
    ├── logout.php          # Session destroy
    ├── index.php           # Dashboard
    ├── perfumes.php        # List + Add + Edit + Delete
    ├── upload_csv.php      # CSV import handler
    ├── export_csv.php      # CSV export download
    └── orders.php          # Order log viewer
```
