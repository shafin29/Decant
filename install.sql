-- Decant Perfume Sample Ordering App
-- Database Installation Script

CREATE DATABASE IF NOT EXISTS decant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE decant_db;

-- Perfumes table
CREATE TABLE IF NOT EXISTS perfumes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    brand_name VARCHAR(100) NOT NULL,
    perfume_name VARCHAR(150) NOT NULL,
    is_best_seller TINYINT(1) NOT NULL DEFAULT 0,
    is_new TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_brand_name (brand_name),
    INDEX idx_perfume_name (perfume_name),
    INDEX idx_best_seller (is_best_seller)
) ENGINE=InnoDB;

-- Perfume sizes table
CREATE TABLE IF NOT EXISTS perfume_sizes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    perfume_id INT UNSIGNED NOT NULL,
    size ENUM('3ml','5ml','8ml','10ml','20ml','30ml') NOT NULL,
    price INT UNSIGNED NOT NULL DEFAULT 0,
    is_available TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (perfume_id) REFERENCES perfumes(id) ON DELETE CASCADE,
    UNIQUE KEY unique_perfume_size (perfume_id, size)
) ENGINE=InnoDB;

-- Orders table (for logging WhatsApp orders)
CREATE TABLE IF NOT EXISTS orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_json TEXT NOT NULL,
    total_amount INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- Admin users table
CREATE TABLE IF NOT EXISTS admin_users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Default admin: username=admin, password=admin123
INSERT INTO admin_users (username, password_hash) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Sample data
INSERT INTO perfumes (brand_name, perfume_name, is_best_seller, is_new) VALUES
('Dior', 'Sauvage', 1, 0),
('Dior', 'Miss Dior', 0, 0),
('Chanel', 'Bleu de Chanel', 1, 0),
('Chanel', 'Coco Mademoiselle', 0, 1),
('Lattafa', 'Asad', 1, 0),
('Lattafa', 'Raghba', 0, 0),
('YSL', 'Black Opium', 1, 1),
('YSL', 'La Nuit de l Homme', 0, 0),
('Versace', 'Eros', 0, 0),
('Tom Ford', 'Black Orchid', 1, 1);

-- Sample sizes for each perfume
INSERT INTO perfume_sizes (perfume_id, size, price, is_available) VALUES
(1,'3ml',300,1),(1,'5ml',500,1),(1,'8ml',750,1),(1,'10ml',900,1),(1,'20ml',1500,1),(1,'30ml',2000,1),
(2,'3ml',280,1),(2,'5ml',450,1),(2,'8ml',700,0),(2,'10ml',850,1),(2,'20ml',1400,1),(2,'30ml',1900,0),
(3,'3ml',320,1),(3,'5ml',520,1),(3,'8ml',780,1),(3,'10ml',950,1),(3,'20ml',1600,1),(3,'30ml',2100,1),
(4,'3ml',300,1),(4,'5ml',500,0),(4,'8ml',750,1),(4,'10ml',900,1),(4,'20ml',1500,0),(4,'30ml',2000,1),
(5,'3ml',200,1),(5,'5ml',320,1),(5,'8ml',480,1),(5,'10ml',600,1),(5,'20ml',1000,1),(5,'30ml',1400,1),
(6,'3ml',180,1),(6,'5ml',290,1),(6,'8ml',430,1),(6,'10ml',550,1),(6,'20ml',900,1),(6,'30ml',1200,1),
(7,'3ml',350,1),(7,'5ml',550,1),(7,'8ml',800,1),(7,'10ml',1000,1),(7,'20ml',1700,1),(7,'30ml',2300,1),
(8,'3ml',310,1),(8,'5ml',490,0),(8,'8ml',730,1),(8,'10ml',880,1),(8,'20ml',1450,1),(8,'30ml',1950,0),
(9,'3ml',250,1),(9,'5ml',400,1),(9,'8ml',600,1),(9,'10ml',750,1),(9,'20ml',1250,1),(9,'30ml',1700,1),
(10,'3ml',400,1),(10,'5ml',650,1),(10,'8ml',950,1),(10,'10ml',1200,1),(10,'20ml',2000,1),(10,'30ml',2700,1);
