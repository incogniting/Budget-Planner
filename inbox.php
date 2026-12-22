<?php
// Single-owner queue. Configure independent random secrets on the server.
declare(strict_types=1);
header('Content-Type: application/json');
header('Cache-Control: no-store');
function reply(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload);
    exit;
}
function checkRequest($ok, int $status, string $reason): void {
    if (!$ok) reply($status, ['error'=>$reason]);
}
set_exception_handler(function(Throwable $e) { reply(500, ['error'=>'Inbox unavailable']); });
ini_set('display_errors','0');
$local = PHP_SAPI === 'cli-server' && in_array($_SERVER['REMOTE_ADDR'], ['127.0.0.1','::1'], true);
checkRequest($local || in_array($_SERVER['HTTPS'] ?? '', ['on','1'],true),403,'HTTPS required');
checkRequest($_SERVER['REQUEST_METHOD']==='POST',405,'POST required');
checkRequest(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0]))==='application/json',415,'JSON required');
$write = getenv('BP_WRITE');
$read = getenv('BP_READ');
$key = getenv('BP_KEY');
$dir = realpath(getenv('BP_DIR') ?: 'missing-directory');
foreach ([$write,$read,$key] as $secret) checkRequest(is_string($secret) && preg_match('/^[a-f0-9]{64}$/D',$secret),503,'Configure inbox');
$root = realpath($_SERVER['DOCUMENT_ROOT']);
checkRequest(count(array_unique([$read,$write,$key]))===3 && $dir && $root &&
    !str_starts_with(strtolower($dir.DIRECTORY_SEPARATOR),strtolower($root.DIRECTORY_SEPARATOR)),503,'Check private storage');
$key = hex2bin($key);
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$reader = hash_equals('Bearer '.$read,$auth);
checkRequest($reader || hash_equals('Bearer '.$write,$auth),401,'Invalid token');
$body = file_get_contents('php://input',false,null,0,2049);
checkRequest(strlen($body)<=2048,413,'Too large');
$input = json_decode($body,true);
checkRequest(is_array($input),400,'Expected JSON object');
$action = $input['action'] ?? 'capture';
checkRequest($reader ? in_array($action,['list','ack'],true) : $action==='capture',403,'Wrong token scope');
umask(0077);
$db = new PDO('sqlite:'.$dir.'/inbox.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE,PDO::ERRMODE_EXCEPTION);
$db->exec('PRAGMA busy_timeout=3000');
$db->exec('CREATE TABLE IF NOT EXISTS inbox (id TEXT PRIMARY KEY, created INTEGER, payload TEXT)');
$db->exec('DELETE FROM inbox WHERE created < '.(time()-604800));
if ($action==='ack') {
    checkRequest(is_string($input['id'] ?? null),400,'Missing ID');
    $db->prepare('UPDATE inbox SET payload=NULL WHERE id=?')->execute([$input['id']]);
    reply(200,['ok'=>true]);
}
if ($reader) {
    $items = [];
    foreach ($db->query('SELECT id,payload FROM inbox WHERE payload IS NOT NULL ORDER BY rowid LIMIT 50') as $row) {
        $bytes = base64_decode($row['payload']);
        $json = openssl_decrypt(substr($bytes,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,
            substr($bytes,0,12),substr($bytes,12,16),$row['id']);
        checkRequest($json!==false,500,'Cannot open queue');
        $items[] = ['id'=>$row['id']] + json_decode($json,true);
    }
    reply(200,['items'=>$items]);
}
checkRequest(!array_diff(array_keys($input),['action','source','amount','merchant','date','eventId','category']),422,'Send structured fields only');
$source = $input['source'] ?? '';
checkRequest(in_array($source,['Shinhan','SOL Global','KB','Hyundai Card','T-money','Wallet','KakaoTalk'],true),422,'Unknown source');
$amount = $input['amount'] ?? null;
checkRequest((is_int($amount)||is_string($amount)) && preg_match('/^\s*([1-9]\d{0,11}|[1-9]\d{0,2}(?:,\d{3}){1,3})\s*원?\s*$/uD',(string)$amount,$m),422,'Expected one positive KRW amount');
$amount = (int)str_replace(',','',$m[1]);
$merchant = $input['merchant'] ?? '';
checkRequest(is_string($merchant) && strlen($merchant)<=150 && !preg_match('/[\x00-\x1f]|인증번호|OTP|비밀번호|verification code|\d{7}/iu',$merchant),422,'Send merchant name only');
$merchant = trim($merchant);
$date = $input['date'] ?? (new DateTimeImmutable('now',new DateTimeZone('Asia/Seoul')))->format('Y-m-d');
checkRequest(is_string($date) && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D',$date,$m) && checkdate((int)$m[2],(int)$m[3],(int)$m[1]),422,'Invalid date');
$category = $input['category'] ?? (preg_match('/Netflix|Spotify|넷플릭스|전기요금/iu',$merchant) ? 'Bills':'Expenses');
checkRequest(in_array($category,['Expenses','Bills','Income','Savings','Debt'],true),422,'Invalid category');
$event = $input['eventId'] ?? bin2hex(random_bytes(16));
checkRequest(is_string($event) && preg_match('/^[A-Za-z0-9_-]{1,100}$/D',$event),422,'Invalid event ID');
$id = hash_hmac('sha256',$source.':'.$event,$key);
$json = json_encode(compact('source','merchant','amount','date','category'),JSON_UNESCAPED_UNICODE);
$iv = random_bytes(12);
$cipher = openssl_encrypt($json,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,$id);
checkRequest($cipher!==false,500,'Encryption unavailable');
$db->exec('BEGIN IMMEDIATE');
checkRequest((int)$db->query('SELECT COUNT(*) FROM inbox')->fetchColumn()<5000,429,'Queue full');
$stmt = $db->prepare('INSERT OR IGNORE INTO inbox VALUES (?,?,?)');
$stmt->execute([$id,time(),base64_encode($iv.$tag.$cipher)]);
$db->exec('COMMIT');
reply(200,['queued'=>true,'duplicate'=>$stmt->rowCount()===0]);
