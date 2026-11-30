<?php
// NIGHTSPACE Standalone PHP Admin Panel (connected directly to MySQL via PDO)
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth_guard.php';
require_once __DIR__ . '/../includes/validation.php';

$pdo = null;
$dbError = null;
try {
    $pdo = Database::getConnection();
} catch (Throwable $e) {
    $dbError = $e->getMessage();
}

$flash = null;
$flashType = 'success';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $pdo) {
    $action = $_POST['action'] ?? '';

    if ($action === 'login') {
        $identifier = cleanText($_POST['username'] ?? '', 120);
        $password = (string)($_POST['password'] ?? '');
        $stmt = $pdo->prepare('SELECT id, username, email, password_hash, full_name, role FROM admins WHERE username = ? OR email = ? LIMIT 1');
        $stmt->execute([$identifier, $identifier]);
        $admin = $stmt->fetch();
        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['nightspace_admin'] = [
                'id' => (int)$admin['id'],
                'username' => $admin['username'],
                'email' => $admin['email'],
                'full_name' => $admin['full_name'],
                'role' => $admin['role'],
            ];
            header('Location: index.php');
            exit;
        }
        $flash = 'Invalid administrator username or password.';
        $flashType = 'error';
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_destroy();
        header('Location: index.php');
        exit;
    } elseif (!empty($_SESSION['nightspace_admin'])) {
        if ($action === 'update_reservation') {
            $stmt = $pdo->prepare('UPDATE reservations SET status = ? WHERE id = ?');
            $stmt->execute([cleanText($_POST['status'] ?? 'reviewed', 20), (int)$_POST['id']]);
            $flash = 'Reservation status updated.';
        } elseif ($action === 'delete_reservation') {
            $stmt = $pdo->prepare('DELETE FROM reservations WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            $flash = 'Reservation removed.';
        } elseif ($action === 'add_menu') {
            $stmt = $pdo->prepare('INSERT INTO menu_items (category_id, name, description, price, image_url, badge, ingredients, taste_profile, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                (int)$_POST['category_id'],
                cleanText($_POST['name'], 140),
                cleanText($_POST['description'], 800),
                (float)$_POST['price'],
                cleanText($_POST['image_url'], 255),
                cleanText($_POST['badge'] ?? '', 60) ?: null,
                cleanText($_POST['ingredients'] ?? '', 255) ?: null,
                cleanText($_POST['taste_profile'] ?? '', 140) ?: null,
                isset($_POST['is_featured']) ? 1 : 0,
            ]);
            $flash = 'Menu item added.';
        } elseif ($action === 'delete_menu') {
            $stmt = $pdo->prepare('DELETE FROM menu_items WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            $flash = 'Menu item deleted.';
        } elseif ($action === 'add_event') {
            $stmt = $pdo->prepare('INSERT INTO events (title, event_date, event_time, category, dj_or_act, description, image_url, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                cleanText($_POST['title'], 160),
                cleanText($_POST['event_date'], 20),
                cleanText($_POST['event_time'], 40),
                cleanText($_POST['category'], 80),
                cleanText($_POST['dj_or_act'] ?? '', 120) ?: null,
                cleanText($_POST['description'], 1000),
                cleanText($_POST['image_url'], 255),
                cleanText($_POST['status'] ?? 'upcoming', 20),
            ]);
            $flash = 'Event created.';
        } elseif ($action === 'delete_event') {
            $stmt = $pdo->prepare('DELETE FROM events WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            $flash = 'Event deleted.';
        } elseif ($action === 'add_gallery') {
            $stmt = $pdo->prepare('INSERT INTO gallery (title, category, image_url, caption, aspect_ratio) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([
                cleanText($_POST['title'], 140),
                cleanText($_POST['category'], 80),
                cleanText($_POST['image_url'], 255),
                cleanText($_POST['caption'] ?? '', 255) ?: null,
                cleanText($_POST['aspect_ratio'] ?? 'square', 20),
            ]);
            $flash = 'Gallery image added.';
        } elseif ($action === 'delete_gallery') {
            $stmt = $pdo->prepare('DELETE FROM gallery WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            $flash = 'Gallery image deleted.';
        } elseif ($action === 'update_enquiry') {
            $stmt = $pdo->prepare('UPDATE enquiries SET status = ? WHERE id = ?');
            $stmt->execute([cleanText($_POST['status'] ?? 'replied', 20), (int)$_POST['id']]);
            $flash = 'Enquiry status updated.';
        } elseif ($action === 'delete_enquiry') {
            $stmt = $pdo->prepare('DELETE FROM enquiries WHERE id = ?');
            $stmt->execute([(int)$_POST['id']]);
            $flash = 'Enquiry deleted.';
        }
    }
}

$admin = $_SESSION['nightspace_admin'] ?? null;
$categories = $menuItems = $reservations = $events = $enquiries = $gallery = [];

if ($admin && $pdo) {
    $categories = $pdo->query('SELECT * FROM categories ORDER BY sort_order ASC')->fetchAll();
    $menuItems = $pdo->query('SELECT m.*, c.name AS category_name FROM menu_items m INNER JOIN categories c ON m.category_id = c.id ORDER BY m.id DESC')->fetchAll();
    $reservations = $pdo->query('SELECT * FROM reservations ORDER BY created_at DESC')->fetchAll();
    $events = $pdo->query('SELECT * FROM events ORDER BY event_date ASC')->fetchAll();
    $enquiries = $pdo->query('SELECT e.*, ev.title AS event_title FROM enquiries e LEFT JOIN events ev ON e.event_id = ev.id ORDER BY e.created_at DESC')->fetchAll();
    $gallery = $pdo->query('SELECT * FROM gallery ORDER BY id DESC')->fetchAll();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NIGHTSPACE — Admin Control Panel</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#05030a] text-white min-h-screen font-sans antialiased">
  <div class="max-w-7xl mx-auto px-4 py-8">
    <header class="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/20 pb-6 mb-8">
      <div>
        <span class="text-xs tracking-[0.35em] uppercase text-cyan-400">Nightspace Backend</span>
        <h1 class="text-3xl font-bold tracking-wider bg-gradient-to-r from-purple-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
          ADMIN CONTROL DECK
        </h1>
      </div>
      <?php if ($admin): ?>
        <div class="flex items-center gap-4">
          <span class="text-sm text-purple-200/80">Signed in as <strong><?= htmlspecialchars($admin['full_name']) ?></strong></span>
          <form method="POST">
            <input type="hidden" name="action" value="logout" />
            <button class="px-4 py-2 rounded-full border border-pink-500/40 text-pink-300 hover:bg-pink-500/10 text-sm">Log Out</button>
          </form>
        </div>
      <?php endif; ?>
    </header>

    <?php if ($dbError): ?>
      <div class="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 mb-6">
        Database connection error: <?= htmlspecialchars($dbError) ?>. Import <code>database/database.sql</code> into MySQL first.
      </div>
    <?php endif; ?>

    <?php if ($flash): ?>
      <div class="p-4 rounded-xl mb-6 border <?= $flashType === 'error' ? 'bg-red-950/60 border-red-500/40 text-red-200' : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' ?>">
        <?= htmlspecialchars($flash) ?>
      </div>
    <?php endif; ?>

    <?php if (!$admin): ?>
      <div class="max-w-md mx-auto mt-16 p-8 rounded-2xl bg-[#10091e] border border-purple-500/30 shadow-2xl">
        <h2 class="text-2xl font-bold mb-2">Administrator Sign In</h2>
        <p class="text-sm text-gray-400 mb-6">Default seed credentials: <code>admin</code> / <code>Nightspace@2026</code></p>
        <form method="POST" class="space-y-4">
          <input type="hidden" name="action" value="login" />
          <div>
            <label class="block text-xs uppercase tracking-widest text-gray-400 mb-1">Username or Email</label>
            <input type="text" name="username" required class="w-full px-4 py-3 rounded-xl bg-black/50 border border-purple-500/30 focus:outline-none focus:border-cyan-400" />
          </div>
          <div>
            <label class="block text-xs uppercase tracking-widest text-gray-400 mb-1">Password</label>
            <input type="password" name="password" required class="w-full px-4 py-3 rounded-xl bg-black/50 border border-purple-500/30 focus:outline-none focus:border-cyan-400" />
          </div>
          <button type="submit" class="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 font-semibold tracking-wide hover:opacity-90">
            Access Dashboard
          </button>
        </form>
      </div>
    <?php else: ?>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        <div class="p-4 rounded-2xl bg-[#10091e] border border-purple-500/20"><div class="text-xs text-gray-400">Reservations</div><div class="text-2xl font-bold text-cyan-300"><?= count($reservations) ?></div></div>
        <div class="p-4 rounded-2xl bg-[#10091e] border border-purple-500/20"><div class="text-xs text-gray-400">Menu Items</div><div class="text-2xl font-bold text-purple-300"><?= count($menuItems) ?></div></div>
        <div class="p-4 rounded-2xl bg-[#10091e] border border-purple-500/20"><div class="text-xs text-gray-400">Events</div><div class="text-2xl font-bold text-pink-300"><?= count($events) ?></div></div>
        <div class="p-4 rounded-2xl bg-[#10091e] border border-purple-500/20"><div class="text-xs text-gray-400">Gallery</div><div class="text-2xl font-bold text-amber-300"><?= count($gallery) ?></div></div>
        <div class="p-4 rounded-2xl bg-[#10091e] border border-purple-500/20"><div class="text-xs text-gray-400">Enquiries</div><div class="text-2xl font-bold text-emerald-300"><?= count($enquiries) ?></div></div>
      </div>

      <!-- Reservations -->
      <section class="mb-12 p-6 rounded-2xl bg-[#10091e]/80 border border-purple-500/20">
        <h2 class="text-xl font-bold mb-4 text-cyan-300">Table Reservation Enquiries (Demo)</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="text-xs uppercase text-gray-400 border-b border-white/10">
              <tr><th class="py-3 pr-4">Guest</th><th class="py-3 pr-4">Date & Time</th><th class="py-3 pr-4">Guests</th><th class="py-3 pr-4">Requests</th><th class="py-3 pr-4">Status</th><th class="py-3">Actions</th></tr>
            </thead>
            <tbody class="divide-y divide-white/5">
              <?php foreach ($reservations as $r): ?>
              <tr>
                <td class="py-3 pr-4"><div class="font-semibold"><?= htmlspecialchars($r['full_name']) ?></div><div class="text-xs text-gray-400"><?= htmlspecialchars($r['email']) ?> · <?= htmlspecialchars($r['phone']) ?></div></td>
                <td class="py-3 pr-4"><?= htmlspecialchars($r['reservation_date']) ?> @ <?= htmlspecialchars($r['reservation_time']) ?></td>
                <td class="py-3 pr-4"><?= (int)$r['guests'] ?></td>
                <td class="py-3 pr-4 max-w-xs truncate"><?= htmlspecialchars($r['special_requests'] ?? '—') ?></td>
                <td class="py-3 pr-4">
                  <form method="POST" class="inline-flex gap-2">
                    <input type="hidden" name="action" value="update_reservation" />
                    <input type="hidden" name="id" value="<?= (int)$r['id'] ?>" />
                    <select name="status" class="bg-black/60 border border-purple-500/30 rounded px-2 py-1 text-xs">
                      <?php foreach (['pending', 'reviewed', 'archived'] as $st): ?>
                        <option value="<?= $st ?>" <?= $r['status'] === $st ? 'selected' : '' ?>><?= ucfirst($st) ?></option>
                      <?php endforeach; ?>
                    </select>
                    <button class="px-2 py-1 rounded bg-purple-600/60 text-xs">Save</button>
                  </form>
                </td>
                <td class="py-3">
                  <form method="POST" onsubmit="return confirm('Delete this reservation?')">
                    <input type="hidden" name="action" value="delete_reservation" />
                    <input type="hidden" name="id" value="<?= (int)$r['id'] ?>" />
                    <button class="text-xs text-pink-400 hover:underline">Delete</button>
                  </form>
                </td>
              </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Menu & Events Add Forms + Lists -->
      <div class="grid lg:grid-cols-2 gap-8 mb-12">
        <section class="p-6 rounded-2xl bg-[#10091e]/80 border border-purple-500/20">
          <h2 class="text-xl font-bold mb-4 text-purple-300">Add Menu Item</h2>
          <form method="POST" class="space-y-3">
            <input type="hidden" name="action" value="add_menu" />
            <div class="grid grid-cols-2 gap-3">
              <select name="category_id" class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm">
                <?php foreach ($categories as $c): ?>
                  <option value="<?= (int)$c['id'] ?>"><?= htmlspecialchars($c['name']) ?></option>
                <?php endforeach; ?>
              </select>
              <input name="price" type="number" step="0.01" placeholder="Price (USD)" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            </div>
            <input name="name" placeholder="Item Name" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            <input name="image_url" value="/images/drink-nebula-martini.jpg" placeholder="Image Path" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            <textarea name="description" rows="2" placeholder="Description" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm"></textarea>
            <button class="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-sm font-semibold">Add Item</button>
          </form>
          <div class="mt-6 space-y-2 max-h-72 overflow-y-auto">
            <?php foreach ($menuItems as $m): ?>
              <div class="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5 text-sm">
                <div><strong><?= htmlspecialchars($m['name']) ?></strong> <span class="text-xs text-gray-400">(<?= htmlspecialchars($m['category_name']) ?> · $<?= number_format((float)$m['price'], 2) ?>)</span></div>
                <form method="POST"><input type="hidden" name="action" value="delete_menu" /><input type="hidden" name="id" value="<?= (int)$m['id'] ?>" /><button class="text-xs text-pink-400">Delete</button></form>
              </div>
            <?php endforeach; ?>
          </div>
        </section>

        <section class="p-6 rounded-2xl bg-[#10091e]/80 border border-purple-500/20">
          <h2 class="text-xl font-bold mb-4 text-pink-300">Manage Events</h2>
          <form method="POST" class="space-y-3">
            <input type="hidden" name="action" value="add_event" />
            <input name="title" placeholder="Event Title" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            <div class="grid grid-cols-2 gap-3">
              <input name="event_date" type="date" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
              <input name="event_time" placeholder="22:00 - 03:00" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <input name="category" placeholder="Weekend DJ Night" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
              <input name="dj_or_act" placeholder="Artist / DJ" class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            </div>
            <input name="image_url" value="/images/exp-dj-nights.jpg" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            <textarea name="description" rows="2" placeholder="Event Description" required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm"></textarea>
            <button class="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-sm font-semibold">Publish Event</button>
          </form>
          <div class="mt-6 space-y-2 max-h-72 overflow-y-auto">
            <?php foreach ($events as $ev): ?>
              <div class="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5 text-sm">
                <div><strong><?= htmlspecialchars($ev['title']) ?></strong> <span class="text-xs text-gray-400">(<?= htmlspecialchars($ev['event_date']) ?>)</span></div>
                <form method="POST"><input type="hidden" name="action" value="delete_event" /><input type="hidden" name="id" value="<?= (int)$ev['id'] ?>" /><button class="text-xs text-pink-400">Delete</button></form>
              </div>
            <?php endforeach; ?>
          </div>
        </section>
      </div>

      <!-- Gallery & Enquiries -->
      <div class="grid lg:grid-cols-2 gap-8">
        <section class="p-6 rounded-2xl bg-[#10091e]/80 border border-purple-500/20">
          <h2 class="text-xl font-bold mb-4 text-amber-300">Gallery Images</h2>
          <form method="POST" class="space-y-3 mb-4">
            <input type="hidden" name="action" value="add_gallery" />
            <div class="grid grid-cols-2 gap-3">
              <input name="title" placeholder="Title" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
              <input name="category" placeholder="Interiors / Cocktails" required class="px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            </div>
            <input name="image_url" placeholder="/images/..." required class="w-full px-3 py-2 rounded-lg bg-black/60 border border-purple-500/30 text-sm" />
            <button class="px-5 py-2 rounded-lg bg-amber-500 text-black text-sm font-semibold">Add Photo</button>
          </form>
          <div class="space-y-2 max-h-60 overflow-y-auto">
            <?php foreach ($gallery as $g): ?>
              <div class="flex items-center justify-between p-2 rounded bg-black/40 text-sm">
                <span><?= htmlspecialchars($g['title']) ?> (<?= htmlspecialchars($g['category']) ?>)</span>
                <form method="POST"><input type="hidden" name="action" value="delete_gallery" /><input type="hidden" name="id" value="<?= (int)$g['id'] ?>" /><button class="text-xs text-pink-400">Delete</button></form>
              </div>
            <?php endforeach; ?>
          </div>
        </section>

        <section class="p-6 rounded-2xl bg-[#10091e]/80 border border-purple-500/20">
          <h2 class="text-xl font-bold mb-4 text-emerald-300">Customer & Event Enquiries</h2>
          <div class="space-y-3 max-h-80 overflow-y-auto">
            <?php foreach ($enquiries as $enq): ?>
              <div class="p-3 rounded-lg bg-black/40 border border-white/5 text-sm">
                <div class="flex justify-between">
                  <strong><?= htmlspecialchars($enq['name']) ?> — <?= htmlspecialchars($enq['subject']) ?></strong>
                  <form method="POST"><input type="hidden" name="action" value="delete_enquiry" /><input type="hidden" name="id" value="<?= (int)$enq['id'] ?>" /><button class="text-xs text-pink-400">Delete</button></form>
                </div>
                <p class="text-xs text-gray-400 mt-1"><?= htmlspecialchars($enq['email']) ?> · <?= htmlspecialchars($enq['message']) ?></p>
              </div>
            <?php endforeach; ?>
          </div>
        </section>
      </div>
    <?php endif; ?>
  </div>
</body>
</html>
