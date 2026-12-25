<?php
// Requires PHP 8 and a configured mail transport. Never accept a destination from the client.
header('Content-Type: application/json');
function rejectRequest(int $status): void {
    http_response_code($status);
    echo '{"accepted":false}';
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') rejectRequest(405);
if (explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') rejectRequest(415);
$input = json_decode(file_get_contents('php://input', false, null, 0, 16385), true);
if (!is_array($input)) rejectRequest(400);
foreach (['name'=>150, 'email'=>254, 'subject'=>500, 'topic'=>100, 'priority'=>50, 'message'=>8000] as $key=>$limit) {
    if (!is_string($input[$key] ?? null) || strlen($input[$key]) > $limit) rejectRequest(400);
}
$email = $input['email'];
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !trim($input['name']) ||
    strlen(trim($input['message'])) < 10) rejectRequest(400);
session_start();
if (time() - ($_SESSION['last_contact'] ?? 0) < 60) rejectRequest(429);
$body = implode("\n", [$input['name'], $email, $input['topic'], $input['priority'],
    $input['subject'], '', $input['message']]);
if (!function_exists('mail') || !@mail('nexus.labs.d@gmail.com', 'Budget Planner contact',
    wordwrap($body, 70), ['Reply-To'=>$email, 'Content-Type'=>'text/plain; charset=UTF-8'])) rejectRequest(503);
$_SESSION['last_contact'] = time();
echo '{"accepted":true}';
