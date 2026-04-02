<?php
// Database Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'decant_db');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// App Configuration
define('APP_NAME', 'Decant');
define('APP_TAGLINE', 'Premium Perfume Samples');
define('WHATSAPP_NUMBER', '919978740471');
define('CURRENCY', '₹');

// Discount configuration
define('DISCOUNT_THRESHOLD', 2000);  // Apply discount above this cart total
define('DISCOUNT_PERCENT', 5);       // 5% discount

// Timezone
date_default_timezone_set('Asia/Kolkata');

// Error reporting (set to 0 in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);
