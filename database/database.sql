-- NIGHTSPACE 3D Bar & Pub Database Schema (MySQL 8+ / MariaDB 10.4+)
CREATE DATABASE IF NOT EXISTS nightspace_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nightspace_db;

-- 1. Admins Table
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('superadmin', 'manager') NOT NULL DEFAULT 'manager',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Menu Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Menu Items Table
CREATE TABLE IF NOT EXISTS menu_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(140) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  badge VARCHAR(60) DEFAULT NULL,
  ingredients VARCHAR(255) DEFAULT NULL,
  taste_profile VARCHAR(140) DEFAULT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_menu_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Reservations Table (Demo Reservation Enquiry System)
CREATE TABLE IF NOT EXISTS reservations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(140) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  reservation_date DATE NOT NULL,
  reservation_time VARCHAR(20) NOT NULL,
  guests INT UNSIGNED NOT NULL DEFAULT 2,
  special_requests TEXT DEFAULT NULL,
  status ENUM('pending', 'reviewed', 'archived') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Upcoming Events Table
CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  event_date DATE NOT NULL,
  event_time VARCHAR(40) NOT NULL,
  category VARCHAR(80) NOT NULL,
  dj_or_act VARCHAR(120) DEFAULT NULL,
  description TEXT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  status ENUM('upcoming', 'featured', 'past') NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Customer & Event Enquiries Table
CREATE TABLE IF NOT EXISTS enquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(140) NOT NULL,
  phone VARCHAR(40) DEFAULT NULL,
  subject VARCHAR(160) NOT NULL,
  event_id INT UNSIGNED DEFAULT NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'replied', 'closed') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiry_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Gallery Table
CREATE TABLE IF NOT EXISTS gallery (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  category VARCHAR(80) NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  caption VARCHAR(255) DEFAULT NULL,
  aspect_ratio ENUM('tall', 'wide', 'square') NOT NULL DEFAULT 'square',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ==========================================================
-- SEED DATA
-- ==========================================================

-- Default Admin Account (username: admin | password: Nightspace@2026)
INSERT INTO admins (username, email, password_hash, full_name, role)
VALUES (
  'admin',
  'admin@nightspace.demo',
  '$2y$10$khd5Lot1kQgdpRndCJnCOu5IO6BaSIWc0NbB8dxoVm6oh19EuX6CS',
  'NIGHTSPACE Creative Director',
  'superadmin'
)
ON DUPLICATE KEY UPDATE email = VALUES(email);

-- Categories
INSERT INTO categories (id, name, slug, description, sort_order) VALUES
(1, 'Signature Cocktails', 'signature-cocktails', 'Molecular craft infusions with theatrical smoke and neon aromatics.', 1),
(2, 'Mocktails', 'mocktails', 'Zero-proof botanical elixirs crafted with futuristic precision.', 2),
(3, 'Premium Beverages', 'premium-beverages', 'Rare reserve pours, aged vintages, and artisanal bottle rituals.', 3),
(4, 'Special Drinks', 'special-drinks', 'Limited nocturnal pours designed for midnight moments.', 4),
(5, 'Bar Snacks', 'bar-snacks', 'Chef-curated nocturnal plates engineered for cocktail pairing.', 5)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Menu Items (Fictional Demo Products & Prices)
INSERT INTO menu_items (category_id, name, description, price, image_url, badge, ingredients, taste_profile, is_featured) VALUES
(1, 'Nebula Velvet Martini', 'Iridescent butterfly-pea spirit layered with cold-distilled bergamot, elderflower mist, and edible cosmic shimmer.', 22.00, '/images/drink-nebula-martini.jpg', 'House Icon', 'Botanical Gin, Bergamot Vapor, Butterfly Pea, Elderflower', 'Floral · Crisp · Silky', 1),
(1, 'Champagne Eclipse', 'Smoked aged rye, 24k gold leaf, black walnut bitters, and burnt rosemary mist served over a hand-carved prism.', 26.00, '/images/drink-champagne-eclipse.jpg', 'Gold Reserve', 'Reserve Rye, Champagne Syrup, Rosemary Smoke, Gold Leaf', 'Smoky · Spiced · Velvety', 1),
(1, 'Obsidian Old Fashioned', 'Charred cacao nib bourbon stirred with dark cherry reduction and aromatic cedar smoke.', 24.00, '/images/drink-obsidian-old-fashioned.jpg', 'Smoked', 'Small-Batch Bourbon, Cacao Bitters, Black Cherry', 'Rich · Woody · Warm', 0),
(2, 'Cyber Rose Elixir', 'Zero-proof Damascus rose distillate, hibiscus fizz, white peach nectar, and chilled orchid ice.', 15.00, '/images/drink-cyber-rose.jpg', 'Zero Proof', 'Damascus Rose, Hibiscus, White Peach, Botanical Tonic', 'Lively · Tart · Aromatic', 1),
(2, 'Zero-Gravity Mint', 'Electric blue spirulina, yuzu press, crushed garden mint, and effervescent Himalayan mineral tonic.', 14.00, '/images/drink-zero-gravity.jpg', 'Refreshing', 'Yuzu, Spirulina, Garden Mint, Mineral Spark', 'Bright · Citrus · Cool', 0),
(3, 'Royal Obsidian Reserve', 'Single-estate midnight vintage poured tableside from a frosted crystal decanter with chilled volcanic stones.', 38.00, '/images/drink-royal-reserve.jpg', 'VIP Pour', 'Aged Single Estate Spirit, Volcanic Chill Stones', 'Deep · Complex · Oak', 1),
(4, 'Plasma Aurora Flight', 'Trio of ultraviolet, neon rose, and electric cyan molecular shots suspended in aromatic dry-ice vapor.', 29.00, '/images/drink-plasma-shooter.jpg', 'Table Ritual', 'Passionfruit Mist, Lychee Nectar, Violet Liqueur', 'Vibrant · Fruity · Theatrical', 1),
(5, 'Black Truffle Wagyu Sliders', 'Seared Wagyu medallions on toasted charcoal-gold brioche with truffle aioli and aged gruyère.', 24.00, '/images/snack-truffle-sliders.jpg', 'Chef Favorite', 'Wagyu Beef, Black Truffle Aioli, Brioche, Gruyère', 'Savory · Umami · Tender', 1),
(5, 'Gold-Dusted Crispy Calamari', 'Crisp flash-seared calamari rings with black garlic emulsion, chili threads, and charred lime.', 19.00, '/images/snack-crispy-calamari.jpg', 'Late Night', 'Calamari, Black Garlic Emulsion, Yuzu Chili', 'Crispy · Zesty · Bold', 0);

-- Upcoming Events (Fictional Demo Info)
INSERT INTO events (title, event_date, event_time, category, dj_or_act, description, image_url, status) VALUES
('NEON HORIZON: WEEKEND DJ NIGHT', '2026-12-05', '22:00 - 03:30', 'Weekend DJ Night', 'DJ KAELEN VEX', 'A high-voltage melodic techno and deep house odyssey synchronized with custom volumetric laser architecture.', '/images/exp-dj-nights.jpg', 'featured'),
('VELVET FREQUENCY: LIVE SAX & SYNTH', '2026-12-08', '20:30 - 00:30', 'Live Music Night', 'NOVA & THE ECLIPSE QUARTET', 'Immersive live saxophone fused with analog modular synthesizers and bespoke smoked cocktail pairings.', '/images/exp-live-music.jpg', 'upcoming'),
('AURORA PRIVATE SUITE TAKEOVER', '2026-12-12', '21:00 - 02:30', 'Private Party', 'PRIVATE CONCIERGE HOSTED', 'Curated glass-walled private party experience featuring dedicated mixologist service and custom lighting moods.', '/images/exp-private-party.jpg', 'upcoming'),
('CHAMPAGNE SUPERNOVA CELEBRATIONS', '2026-12-18', '21:30 - 03:00', 'Birthday Celebration', 'DJ VESPER', 'Elevated birthday tables with sparkler bottle parades, personalized neon signage, and VIP concierge hospitality.', '/images/exp-birthday.jpg', 'upcoming'),
('MIDNIGHT SOLSTICE: SPECIAL EDITION', '2026-12-24', '22:00 - 04:00', 'Special Night Events', 'KAELEN VEX B2B NOVA', 'Our flagship late-night sensory takeover with limited-edition Aurora cocktails and 360-degree visual mapping.', '/images/gallery-crowd-lasers.jpg', 'featured');

-- Gallery Items
INSERT INTO gallery (title, category, image_url, caption, aspect_ratio, sort_order) VALUES
('The Obsidian Bar Architecture', 'Interiors', '/images/about-bar-interior.jpg', 'Curved neon-ribbed ceiling above the monolithic obsidian bar.', 'wide', 1),
('Volumetric Laser Dancefloor', 'Nightlife', '/images/gallery-crowd-lasers.jpg', 'Synchronized purple and electric cyan beams at peak midnight.', 'tall', 2),
('Nebula Velvet Pour', 'Cocktails', '/images/drink-nebula-martini.jpg', 'Iridescent botanical mixology shrouded in cold vapor.', 'square', 3),
('Skyline Penthouse VIP Lounge', 'VIP Lounge', '/images/exp-vip.jpg', 'Velvet booths overlooking the illuminated nocturnal skyline.', 'wide', 4),
('DJ Kaelen Vex Live Set', 'DJ Performances', '/images/dj-kaelen.jpg', 'Resident sound architect commanding the main booth.', 'tall', 5),
('Illuminated Bottle Sanctuary', 'Interiors', '/images/gallery-bottle-display.jpg', 'Three-story backlit rare spirits gallery in champagne gold.', 'tall', 6),
('Sparkler VIP Table Ritual', 'Party Scenes', '/images/exp-birthday.jpg', 'Signature celebration service inside the VIP enclave.', 'square', 7),
('Craft Mixology Theater', 'Cocktails', '/images/about-mixology.jpg', 'Precision pouring over hand-carved crystal prism ice.', 'square', 8),
('DJ Nova Midnight Session', 'DJ Performances', '/images/dj-nova.jpg', 'Electric synth-house energy in the main neon atrium.', 'square', 9);
