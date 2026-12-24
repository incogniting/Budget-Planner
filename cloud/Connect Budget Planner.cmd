@echo off
setlocal
cd /d "%~dp0"
echo This will sign in to Cloudflare and deploy the Budget Planner inbox.
echo Use a Workers Free account. Never share the authorization code.
call npx.cmd --yes wrangler@4.176.2 login --device --use-keyring --scopes account:read user:read workers:write workers_scripts:write workers_routes:write
if errorlevel 1 goto failed
node setup.cjs deploy
if errorlevel 1 goto failed
echo Use the HTTPS workers.dev address printed above. Append /inbox.php in Shortcuts.
echo In a private terminal in this folder, use node setup.cjs write for your Shortcut.
echo Use node setup.cjs read only for the dashboard.
pause
exit /b 0
:failed
echo Deployment incomplete. Do not connect your bank shortcut yet.
pause
exit /b 1
