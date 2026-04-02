<?php
// This file is included by perfumes.php when action=upload
// auth.php already included

$msg     = '';
$msgType = 'success';
$sizes   = ['3ml','5ml','8ml','10ml','20ml','30ml'];

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['csv_file'])) {
    $file = $_FILES['csv_file'];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        $msg = 'File upload error. Please try again.';
        $msgType = 'error';
    } elseif (strtolower(pathinfo($file['name'], PATHINFO_EXTENSION)) !== 'csv') {
        $msg = 'Please upload a valid CSV file.';
        $msgType = 'error';
    } else {
        $handle = fopen($file['tmp_name'], 'r');
        if ($handle === false) {
            $msg = 'Could not open file.';
            $msgType = 'error';
        } else {
            $pdo = getDB();
            $count = 0;
            $rowNum = 0;
            $errors = [];

            // Upsert perfume
            $insertPerfume = $pdo->prepare(
                'INSERT INTO perfumes (brand_name, perfume_name) VALUES (?,?)
                 ON DUPLICATE KEY UPDATE brand_name=VALUES(brand_name), perfume_name=VALUES(perfume_name)'
            );
            // Get perfume id
            $selectId = $pdo->prepare('SELECT id FROM perfumes WHERE brand_name=? AND perfume_name=? LIMIT 1');
            // Upsert size
            $upsertSize = $pdo->prepare(
                'INSERT INTO perfume_sizes (perfume_id, size, price, is_available) VALUES (?,?,?,1)
                 ON DUPLICATE KEY UPDATE price=VALUES(price), is_available=1'
            );

            while (($row = fgetcsv($handle)) !== false) {
                $rowNum++;
                // Skip header row
                if ($rowNum === 1 && strtolower(trim($row[0])) === 'brand') continue;
                if (count($row) < 2) continue;

                $brand   = trim($row[0]);
                $perfume = trim($row[1]);
                if (!$brand || !$perfume) continue;

                try {
                    $insertPerfume->execute([$brand, $perfume]);
                    $selectId->execute([$brand, $perfume]);
                    $pid = (int)$selectId->fetchColumn();

                    foreach ($sizes as $i => $sz) {
                        $col = $i + 2;
                        $price = isset($row[$col]) ? (int)trim($row[$col]) : 0;
                        if ($price > 0) {
                            $upsertSize->execute([$pid, $sz, $price]);
                        }
                    }
                    $count++;
                } catch (PDOException $e) {
                    $errors[] = "Row $rowNum: " . htmlspecialchars($e->getMessage());
                }
            }
            fclose($handle);

            if ($errors) {
                $msg = "Imported $count perfumes with " . count($errors) . " error(s):<br>" . implode('<br>', array_slice($errors, 0, 5));
                $msgType = 'error';
            } else {
                header("Location: /admin/perfumes.php?imported=$count");
                exit;
            }
        }
    }
}

include __DIR__ . '/../includes/admin_header.php';
?>
<div class="page-header">
    <h1 class="page-title">Import CSV</h1>
    <a href="/admin/perfumes.php" class="btn btn-secondary">&#8592; Back</a>
</div>

<?php if ($msg): ?>
    <div class="alert alert-<?= $msgType ?>"><?= $msg ?></div>
<?php endif; ?>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;max-width:900px">
    <div class="card">
        <div class="card-title" style="margin-bottom:16px">Upload CSV File</div>
        <form method="POST" enctype="multipart/form-data">
            <label class="upload-zone" for="csv_file" id="uploadZone">
                <input type="file" id="csv_file" name="csv_file" accept=".csv,text/csv" onchange="updateLabel(this)">
                <div class="upload-icon">&#128196;</div>
                <p id="uploadLabel">Click to select CSV file</p>
                <p style="font-size:11px;color:#555;margin-top:4px">Max 5MB</p>
            </label>
            <button type="submit" class="btn btn-primary" style="margin-top:16px;width:100%">&#8679; Upload & Import</button>
        </form>
    </div>

    <div class="card">
        <div class="card-title" style="margin-bottom:12px">CSV Format Guide</div>
        <p style="font-size:13px;color:#888;margin-bottom:12px">Your CSV must follow this exact format:</p>
        <pre style="background:#111;padding:12px;border-radius:6px;font-size:12px;color:#c9a84c;overflow-x:auto">Brand,Perfume,3ml,5ml,8ml,10ml,20ml,30ml
Dior,Sauvage,300,500,700,900,1500,2000
Chanel,Bleu,320,520,780,950,1600,2100</pre>
        <ul style="margin-top:12px;font-size:12px;color:#888;padding-left:16px;line-height:2">
            <li>First row can be a header (auto-detected)</li>
            <li>Price columns = price in INR</li>
            <li>Use 0 or leave blank to skip a size</li>
            <li>Existing perfumes will be updated</li>
            <li>Brand + Perfume combination must be unique</li>
        </ul>
        <a href="/admin/export_csv.php" class="btn btn-secondary btn-sm" style="margin-top:16px">Download Current CSV as Template</a>
    </div>
</div>

<script>
function updateLabel(input) {
    const label = document.getElementById('uploadLabel');
    if (input.files.length) {
        label.textContent = input.files[0].name;
    }
}
</script>

<?php include __DIR__ . '/../includes/admin_footer.php'; ?>
